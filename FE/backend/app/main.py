from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from .config import (ALLOWED_EXTENSIONS, CORS_ORIGINS, MAX_FILE_BYTES,
                     MAX_FILES, MAX_TOTAL_BYTES, MODEL_BUNDLES)
from .metrics import build_metrics, resolve_asset
from .registry import ArtifactError, registry

app = FastAPI(
    title="UAP Face Image Model Lab API",
    version="1.0.0",
    description="Backend inferensi online untuk membandingkan ResNet-50 dan ViT-Small dengan ONNX Runtime CPU.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


def check_upload(file: UploadFile):
    name = file.filename or "tanpa_nama"
    suffix = ("." + name.rsplit(".", 1)[-1].lower()) if "." in name else ""
    if suffix not in ALLOWED_EXTENSIONS:
        return None, {
            "code": "unsupported_format",
            "message": "Format tidak didukung (%s). Gunakan JPG, PNG, WEBP, atau BMP." % (suffix or "tanpa ekstensi"),
        }
    return suffix, None


def error_item(filename: str, model_id: str, code: str, message: str):
    return {
        "filename": filename,
        "model_id": model_id,
        "status": "error",
        "error": {"code": code, "message": message},
    }


def run_single(file: UploadFile, model_id: str):
    filename = file.filename or "tanpa_nama"
    _, format_error = check_upload(file)
    if format_error:
        return error_item(filename, model_id, format_error["code"], format_error["message"])
    raw = file.file.read(MAX_FILE_BYTES + 1)
    if not raw:
        return error_item(filename, model_id, "empty_file", "Berkas kosong.")
    if len(raw) > MAX_FILE_BYTES:
        return error_item(filename, model_id, "file_too_large",
                          "Ukuran melebihi batas 10 MiB per gambar.")
    try:
        result = registry.get(model_id).predict(raw)
        result["filename"] = filename
        return result
    except ValueError as exc:
        return error_item(filename, model_id, "invalid_image", str(exc))
    except ArtifactError as exc:
        return error_item(filename, model_id, "artifact_error", str(exc))
    except Exception as exc:
        return error_item(filename, model_id, "inference_error", "Inferensi gagal: " + str(exc))


@app.get("/api/health")
def health():
    state = registry.health()
    ready = all(item["available"] for item in state["models"].values())
    return {
        "status": "ok",
        "ready": ready,
        "backend": "online",
        "runtime": "onnxruntime CPU",
        "models": state["models"],
        "limits": {
            "max_files": MAX_FILES,
            "max_file_bytes": MAX_FILE_BYTES,
            "max_total_bytes": MAX_TOTAL_BYTES,
            "allowed_extensions": sorted(ALLOWED_EXTENSIONS),
        },
        "note": "HTTP 200 menandakan backend hidup; pengecekan ketersediaan tiap model ada pada field models.",
    }


@app.get("/api/models")
def list_models():
    items = []
    for model_id, info in MODEL_BUNDLES.items():
        session = registry.get(model_id)
        try:
            spec = session.get_spec()
        except ArtifactError:
            spec = {}
        items.append({
            "id": model_id,
            "name": info["name"],
            "family": info["family"],
            "identifier": info["identifier"],
            "description": info["description"],
            "labels": spec.get("labels", []),
            "input": spec.get("input", {"name": "", "dtype": "", "shape": [], "order": ""}),
            "output": spec.get("output", {"name": "", "shape": []}),
            "normalization": spec.get("normalization", {"mean": [], "std": []}),
            "dataset": spec.get("dataset"),
            "status": session.status(),
        })
    return {"models": items}


@app.get("/api/models/{model_id}/metrics")
def model_metrics(model_id: str):
    if model_id not in MODEL_BUNDLES:
        raise HTTPException(status_code=404, detail="Model tidak dikenal: " + model_id)
    return build_metrics(model_id)


@app.get("/api/assets/{model_id}/{asset_path:path}")
def model_asset(model_id: str, asset_path: str):
    target = resolve_asset(model_id, asset_path)
    if target is None:
        raise HTTPException(status_code=404, detail="Aset tidak ditemukan atau tidak diizinkan.")
    return FileResponse(str(target), headers={"Cache-Control": "public, max-age=3600"})


@app.post("/api/predict/compare")
def predict_compare(file: UploadFile = File(...)):
    filename = file.filename or "tanpa_nama"
    _, format_error = check_upload(file)
    if format_error:
        err = error_item(filename, "compare", format_error["code"], format_error["message"])
        return {"filename": filename, "status": "error", "results": {},
                "disagreement": None, "error": err["error"]}

    raw = file.file.read(MAX_FILE_BYTES + 1)
    if not raw:
        err = error_item(filename, "compare", "empty_file", "Berkas kosong.")
        return {"filename": filename, "status": "error", "results": {},
                "disagreement": None, "error": err["error"]}
    if len(raw) > MAX_FILE_BYTES:
        err = error_item(filename, "compare", "file_too_large", "Ukuran melebihi batas 10 MiB per gambar.")
        return {"filename": filename, "status": "error", "results": {},
                "disagreement": None, "error": err["error"]}

    results = {}
    for model_id in MODEL_BUNDLES:
        try:
            result = registry.get(model_id).predict(raw)
            result["filename"] = filename
            results[model_id] = result
        except ValueError as exc:
            results[model_id] = error_item(filename, model_id, "invalid_image", str(exc))
        except ArtifactError as exc:
            results[model_id] = error_item(filename, model_id, "artifact_error", str(exc))
        except Exception as exc:
            results[model_id] = error_item(filename, model_id, "inference_error", "Inferensi gagal: " + str(exc))

    ok = [item for item in results.values() if item["status"] == "success"]
    disagreement = len({item["predicted_label"] for item in ok}) > 1 if len(ok) == len(results) else None
    status = "success" if len(ok) == len(results) else ("partial" if ok else "error")
    return {
        "filename": filename,
        "status": status,
        "results": results,
        "disagreement": disagreement,
        "disagreement_note": "Label top-1 kedua model berbeda. Tampilkan kedua distribusi; bukan bukti salah satu model benar."
        if disagreement else None,
    }


@app.post("/api/predict/{model_id}/batch")
def predict_batch(model_id: str, files: list[UploadFile] = File(...)):
    if model_id not in MODEL_BUNDLES:
        raise HTTPException(status_code=404, detail="Model tidak dikenal: " + model_id)
    if len(files) > MAX_FILES:
        raise HTTPException(status_code=400, detail="Maksimal %d gambar per antrean." % MAX_FILES)
    results = []
    total = 0
    for file in files:
        size = getattr(file, "size", None)
        if isinstance(size, int):
            total += size
    if total > MAX_TOTAL_BYTES:
        raise HTTPException(status_code=413, detail="Total ukuran antrean melebihi 100 MiB.")
    for file in files:
        results.append(run_single(file, model_id))
    return {"model_id": model_id, "count": len(results), "results": results}


@app.post("/api/predict/{model_id}")
def predict_one(model_id: str, file: UploadFile = File(...)):
    if model_id not in MODEL_BUNDLES:
        raise HTTPException(status_code=404, detail="Model tidak dikenal: " + model_id)
    return run_single(file, model_id)
