import io
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.config import MODEL_BUNDLES, UAP_ROOT
from app.main import app
from app.registry import ArtifactError, ModelSession

client = TestClient(app)
SAMPLE = sorted((UAP_ROOT / "models" / "CNN" / "resnet_bundle" / "gradcam").glob("*.png"))[0]


def sample_bytes():
    return SAMPLE.read_bytes()


def test_health():
    r = client.get("/api/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "ok"
    assert body["ready"] is True
    assert set(body["models"]) == {"resnet", "vit"}
    assert all(m["available"] for m in body["models"].values())


def test_models():
    r = client.get("/api/models")
    assert r.status_code == 200
    models = {m["id"]: m for m in r.json()["models"]}
    assert set(models) == {"resnet", "vit"}
    assert models["resnet"]["labels"] == ["east_asian", "southeast_asian", "white", "black", "indian"]
    assert models["resnet"]["normalization"]["mean"] == [0.485, 0.456, 0.406]
    assert models["vit"]["normalization"]["mean"] == [0.5, 0.5, 0.5]
    assert models["resnet"]["input"]["shape"] == [1, 3, 224, 224]


def test_metrics_and_assets():
    for model_id in ("resnet", "vit"):
        r = client.get(f"/api/models/{model_id}/metrics")
        assert r.status_code == 200
        body = r.json()
        assert body["summary"]["warna"]["accuracy"] > 0
        assert len(body["report_warna"]["per_class"]) == 5
        assert len(body["history"]) >= 7
        assert body["assets"]["confusion"].startswith("/api/assets/")
        asset = client.get(body["assets"]["confusion"])
        assert asset.status_code == 200
        assert asset.headers["content-type"] == "image/png"
    assert client.get("/api/models/unknown/metrics").status_code == 404
    assert client.get("/api/assets/resnet/../vit/vit.onnx").status_code == 404


def test_predict_single():
    for model_id in ("resnet", "vit"):
        r = client.post(f"/api/predict/{model_id}",
                        files={"file": ("sample.png", sample_bytes(), "image/png")})
        assert r.status_code == 200
        body = r.json()
        assert body["status"] == "success"
        assert body["model_id"] == model_id
        assert body["predicted_label"] in ["east_asian", "southeast_asian", "white", "black", "indian"]
        assert len(body["scores"]) == 5
        assert abs(sum(s["score"] for s in body["scores"]) - 1.0) < 1e-3
        assert body["inference_ms"] >= 0
    assert client.post("/api/predict/unknown",
                       files={"file": ("sample.png", sample_bytes(), "image/png")}).status_code == 404


def test_compare():
    r = client.post("/api/predict/compare",
                    files={"file": ("sample.png", sample_bytes(), "image/png")})
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "success"
    assert set(body["results"]) == {"resnet", "vit"}
    assert body["results"]["resnet"]["status"] == "success"
    assert body["results"]["vit"]["status"] == "success"
    assert isinstance(body["disagreement"], bool)


def test_batch_isolates_errors():
    files = [
        ("files", ("ok.png", sample_bytes(), "image/png")),
        ("files", ("bad.txt", b"not an image", "text/plain")),
        ("files", ("corrupt.jpg", b"broken-jpeg-bytes", "image/jpeg")),
        ("files", ("empty.png", b"", "image/png")),
    ]
    r = client.post("/api/predict/resnet/batch", files=files)
    assert r.status_code == 200
    items = {item["filename"]: item for item in r.json()["results"]}
    assert items["ok.png"]["status"] == "success"
    assert items["bad.txt"]["error"]["code"] == "unsupported_format"
    assert items["corrupt.jpg"]["error"]["code"] == "invalid_image"
    assert items["empty.png"]["error"]["code"] == "empty_file"


def test_batch_limits():
    r = client.post("/api/predict/resnet/batch",
                    files=[("files", ("big.png", b"x" * (10 * 1024 * 1024 + 1), "image/png"))])
    assert r.status_code == 200
    assert r.json()["results"][0]["error"]["code"] == "file_too_large"


def test_missing_model_artifacts_do_not_break_registry(monkeypatch, tmp_path):
    monkeypatch.setitem(MODEL_BUNDLES, "resnet", {
        "bundle": tmp_path,
        "onnx": "resnet.onnx",
    })
    session = ModelSession("resnet")

    status = session.status()
    assert status["available"] is False
    assert "labels.json" in status["missing"]
    assert "resnet.onnx" in status["missing"]
    with pytest.raises(ArtifactError, match="labels.json tidak ditemukan"):
        session.get_spec()
