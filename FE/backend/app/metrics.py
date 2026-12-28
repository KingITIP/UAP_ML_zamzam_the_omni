import csv
import json
from pathlib import Path

from .config import MODEL_BUNDLES


def parse_classification_report(text: str):
    rows = []
    totals = {}
    for line in text.splitlines():
        parts = line.split()
        if len(parts) < 5:
            continue
        try:
            values = [float(v) for v in parts[1:4]]
            support = int(parts[4])
        except ValueError:
            continue
        entry = {"precision": values[0], "recall": values[1], "f1_score": values[2], "support": support}
        if parts[0] in ("accuracy", "macro avg", "weighted avg"):
            totals[parts[0]] = entry
        else:
            rows.append({"label": parts[0], **entry})
    return {"per_class": rows, "totals": totals}


def read_history(path: Path):
    if not path.is_file():
        return []
    with path.open(encoding="utf-8", newline="") as handle:
        return [
            {"phase": int(row["phase"]), "epoch": int(row["epoch"]),
             "train_loss": float(row["train_loss"]), "val_f1": float(row["val_f1"])}
            for row in csv.DictReader(handle)
        ]


def gradcam_images(bundle: Path):
    folder = bundle / "gradcam"
    if not folder.is_dir():
        return []
    return sorted(path.name for path in folder.glob("*.png"))


def build_metrics(model_id: str):
    info = MODEL_BUNDLES[model_id]
    bundle: Path = info["bundle"]
    summary = {}
    summary_path = bundle / "summary.json"
    if summary_path.is_file():
        summary = json.loads(summary_path.read_text(encoding="utf-8"))

    def read_report(name: str):
        path = bundle / name
        if not path.is_file():
            return {"per_class": [], "totals": {}}
        return parse_classification_report(path.read_text(encoding="utf-8"))

    assets = {
        "confusion": "/api/assets/%s/confusion.png" % model_id if (bundle / "confusion.png").is_file() else None,
        "training_curves": "/api/assets/%s/training_curves.png" % model_id if (bundle / "training_curves.png").is_file() else None,
        "gradcam": ["/api/assets/%s/gradcam/%s" % (model_id, name) for name in gradcam_images(bundle)],
    }
    return {
        "model_id": model_id,
        "name": info["name"],
        "family": info["family"],
        "identifier": info["identifier"],
        "summary": summary,
        "report_warna": read_report("report_warna.txt"),
        "report_grayscale": read_report("report_grayscale.txt"),
        "history": read_history(bundle / "history.csv"),
        "assets": assets,
        "source_note": "Metrik berasal dari evaluasi test set 750 gambar di notebook training (statis), bukan dari input pengguna dashboard.",
        "latency_note": "latency_cpu_ms adalah benchmark pada environment Colab notebook; ukur ulang pada komputer lokal untuk latency runtime.",
    }


def resolve_asset(model_id: str, asset_path: str):
    if model_id not in MODEL_BUNDLES:
        return None
    bundle = MODEL_BUNDLES[model_id]["bundle"].resolve()
    target = (bundle / asset_path).resolve()
    if not target.is_relative_to(bundle) or not target.is_file():
        return None
    if target.suffix.lower() not in (".png", ".jpg", ".jpeg"):
        return None
    if not (target.name in ("confusion.png", "training_curves.png")
            or (target.parent.name == "gradcam" and target.parent.parent == bundle)):
        return None
    return target
