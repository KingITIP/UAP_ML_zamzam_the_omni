import json
import time
from pathlib import Path

import numpy as np
import onnxruntime as ort
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
MODELS = {
    "resnet": ROOT / "models" / "CNN" / "resnet_bundle",
    "vit": ROOT / "models" / "VIT" / "vit_bundle",
}

for model_id, bundle in MODELS.items():
    spec = json.loads((bundle / "labels.json").read_text(encoding="utf-8"))
    summary = json.loads((bundle / "summary.json").read_text(encoding="utf-8"))
    session = ort.InferenceSession(str(bundle / (model_id + ".onnx")),
                                   providers=["CPUExecutionProvider"])
    inp, out = session.get_inputs()[0], session.get_outputs()[0]
    assert [inp.name, out.name] == [spec["input"]["name"], spec["output"]["name"]]
    assert list(inp.shape) == spec["input"]["shape"]

    sample = sorted((bundle / "gradcam").glob("*.png"))[0]
    image = Image.open(sample).convert("RGB").resize((spec["input"]["shape"][2],
                                                      spec["input"]["shape"][3]))
    arr = np.asarray(image, dtype=np.float32) / 255.0
    mean = np.array(spec["normalization"]["mean"], dtype=np.float32).reshape(1, 3, 1, 1)
    std = np.array(spec["normalization"]["std"], dtype=np.float32).reshape(1, 3, 1, 1)
    x = ((np.transpose(arr, (2, 0, 1))[None] - mean) / std).astype(np.float32)

    t0 = time.perf_counter()
    logits = session.run([out.name], {inp.name: x})[0]
    ms = (time.perf_counter() - t0) * 1000
    assert logits.shape == tuple(spec["output"]["shape"])
    assert np.isfinite(logits).all()
    exp = np.exp(logits - logits.max(axis=1, keepdims=True))
    scores = (exp / exp.sum(axis=1, keepdims=True))[0]
    top = int(scores.argmax())
    print(model_id, "|", sample.name, "| input", list(inp.shape),
          "| output", out.name, "| latency %.1f ms" % ms, "| notebook %.1f ms" % summary["latency_cpu_ms"],
          "| top1", spec["labels"][top], "%.3f" % scores[top])
    print("   scores:", {l: round(float(s), 3) for l, s in zip(spec["labels"], scores)})
