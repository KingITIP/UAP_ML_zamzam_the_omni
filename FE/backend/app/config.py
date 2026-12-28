import os
from pathlib import Path

UAP_ROOT = Path(__file__).resolve().parents[3]
MODELS_ROOT = UAP_ROOT / "models"

MODEL_BUNDLES = {
    "resnet": {
        "bundle": MODELS_ROOT / "CNN" / "resnet_bundle",
        "onnx": "resnet.onnx",
        "name": "CNN / ResNet-50",
        "family": "CNN",
        "identifier": "resnet50.a1_in1k",
        "description": "Residual CNN pretrained pada ImageNet, fine-tune 5 kelas FairFace.",
    },
    "vit": {
        "bundle": MODELS_ROOT / "VIT" / "vit_bundle",
        "onnx": "vit.onnx",
        "name": "Vision Transformer / ViT-Small",
        "family": "Transformer",
        "identifier": "vit_small_patch16_224.augreg_in21k_ft_in1k",
        "description": "ViT-Small/16 patch 16x16 pretrained ImageNet-21k/1k, fine-tune 5 kelas FairFace.",
    },
}

MAX_FILE_BYTES = 10 * 1024 * 1024
MAX_FILES = 20
MAX_TOTAL_BYTES = 100 * 1024 * 1024
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "UAP_CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173",
    ).split(",")
    if origin.strip()
]
