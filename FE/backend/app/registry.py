import json
import threading
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image

from .config import MODEL_BUNDLES


class ArtifactError(RuntimeError):
    pass


class ModelSession:
    def __init__(self, model_id: str):
        spec = MODEL_BUNDLES[model_id]
        self.model_id = model_id
        self.bundle: Path = spec["bundle"]
        self.onnx_path = self.bundle / spec["onnx"]
        self.labels_path = self.bundle / "labels.json"
        self.summary_path = self.bundle / "summary.json"
        self._lock = threading.Lock()
        self._session = None
        self.spec = None

    def _load_spec(self):
        if not self.labels_path.is_file():
            raise ArtifactError("labels.json tidak ditemukan di bundle " + self.model_id)
        if not self.onnx_path.is_file():
            raise ArtifactError("Berkas ONNX tidak ditemukan di bundle " + self.model_id)
        try:
            data = json.loads(self.labels_path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as exc:
            raise ArtifactError("labels.json tidak dapat dibaca: " + str(exc)) from exc
        for key in ("labels", "input", "output", "normalization"):
            if key not in data:
                raise ArtifactError("labels.json kehilangan field: " + key)
        if len(data["labels"]) < 2:
            raise ArtifactError("Jumlah label pada labels.json tidak valid")
        return data

    def get_spec(self):
        if self.spec is None:
            self.spec = self._load_spec()
        return self.spec

    def status(self):
        missing = []
        for path in (self.onnx_path, self.labels_path,
                     self.bundle / "summary.json", self.bundle / "report_warna.txt",
                     self.bundle / "report_grayscale.txt", self.bundle / "history.csv",
                     self.bundle / "confusion.png", self.bundle / "training_curves.png"):
            if not path.is_file():
                missing.append(path.name)
        error = None
        try:
            self.get_spec()
        except ArtifactError as exc:
            error = str(exc)
        return {
            "available": error is None,
            "loaded": self._session is not None,
            "missing": missing,
            "error": error,
        }

    def get_session(self):
        spec = self.get_spec()
        with self._lock:
            if self._session is None:
                try:
                    session = ort.InferenceSession(
                        str(self.onnx_path), providers=["CPUExecutionProvider"])
                except Exception as exc:
                    raise ArtifactError("Gagal memuat ONNX " + self.model_id + ": " + str(exc)) from exc
                inp = session.get_inputs()[0]
                out = session.get_outputs()[0]
                expected = spec["input"]["shape"]
                if list(inp.shape) != list(expected):
                    raise ArtifactError("Bentuk input ONNX tidak cocok dengan labels.json")
                if spec["output"]["name"] not in [o.name for o in session.get_outputs()]:
                    raise ArtifactError("Nama output ONNX tidak cocok dengan labels.json")
                out_dim = out.shape[-1] if out.shape else None
                if isinstance(out_dim, int) and out_dim != len(spec["labels"]):
                    raise ArtifactError("Jumlah kelas output ONNX tidak cocok dengan labels.json")
                self._session = session
            return self._session

    def preprocess(self, raw: bytes):
        from io import BytesIO

        spec = self.get_spec()
        try:
            with Image.open(BytesIO(raw)) as img:
                img = img.convert("RGB").resize(
                    (spec["input"]["shape"][3], spec["input"]["shape"][2]),
                    Image.Resampling.BILINEAR,
                )
                arr = np.asarray(img, dtype=np.float32) / 255.0
        except Exception as exc:
            raise ValueError("Gambar tidak dapat dibaca atau rusak: " + str(exc)) from exc
        x = np.transpose(arr, (2, 0, 1))[None]
        mean = np.array(spec["normalization"]["mean"], dtype=np.float32).reshape(1, 3, 1, 1)
        std = np.array(spec["normalization"]["std"], dtype=np.float32).reshape(1, 3, 1, 1)
        return ((x - mean) / std).astype(np.float32)

    def predict(self, raw: bytes):
        import time

        x = self.preprocess(raw)
        session = self.get_session()
        spec = self.get_spec()
        input_name = spec["input"]["name"]
        output_name = spec["output"]["name"]
        t0 = time.perf_counter()
        logits = session.run([output_name], {input_name: x})[0]
        ms = (time.perf_counter() - t0) * 1000
        logits = np.asarray(logits, dtype=np.float64).reshape(-1)
        if logits.shape[0] != len(spec["labels"]) or not np.isfinite(logits).all():
            raise ArtifactError("Output ONNX tidak valid untuk model " + self.model_id)
        shifted = logits - logits.max()
        exp = np.exp(shifted)
        scores = exp / exp.sum()
        top = int(scores.argmax())
        items = [
            {"label": label, "score": round(float(score), 6)}
            for label, score in zip(spec["labels"], scores)
        ]
        return {
            "model_id": self.model_id,
            "predicted_label": spec["labels"][top],
            "top_score": round(float(scores[top]), 6),
            "confidence_score": round(float(scores[top]), 6),
            "scores": items,
            "inference_ms": round(float(ms), 2),
            "status": "success",
            "score_note": "Skor softmax relatif dari satu foto, bukan akurasi terukur atau kepastian identitas.",
        }


class ModelRegistry:
    def __init__(self):
        self.sessions = {key: ModelSession(key) for key in MODEL_BUNDLES}

    def get(self, model_id: str):
        if model_id not in self.sessions:
            raise KeyError(model_id)
        return self.sessions[model_id]

    def health(self):
        return {
            "model_ids": list(self.sessions),
            "models": {key: session.status() for key, session in self.sessions.items()},
        }


registry = ModelRegistry()
