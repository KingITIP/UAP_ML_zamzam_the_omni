# Face Image Model Lab (UAP)

Dashboard edukasi lokal untuk menjalankan dan membandingkan dua model klasifikasi citra wajah hasil training UAP:
**CNN / ResNet-50** (`UAP\models\CNN\resnet_bundle\resnet.onnx`) dan **ViT-Small/16** (`UAP\models\VIT\vit_bundle\vit.onnx`) dengan ONNX Runtime CPU.

> Seluruh inferensi berjalan lokal di komputer Anda. Aplikasi tidak menyimpan gambar secara permanen atau mengirimkannya ke layanan eksternal; parser upload dapat menggunakan file temporer sistem. Skor adalah keluaran model untuk satu foto, **bukan** akurasi, identitas, ras, genetika, atau asal-usul seseorang. Lihat `UAP\plan\plan_dashboard.md` dan `UAP\plan\plan.md`.

## Struktur

```
UAP\FE\
├── backend\           FastAPI + ONNX Runtime CPU (Python 3.11 venv)
│   ├── app\           config, registry, metrics, main
│   ├── scripts\       verify_artifacts.py
│   ├── tests\         test_api.py (7 tes)
│   └── requirements.txt
├── frontend\          Vite + React + TypeScript
│   └── src\           App, api, components, styles
└── README.md
```

## Menjalankan

1. Backend (PowerShell, dari folder `UAP\FE\backend`):

```powershell
& ".\.venv\Scripts\python.exe" -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Cek: `http://127.0.0.1:8000/api/health` → `"ready": true`.

2. Frontend (PowerShell, dari folder `UAP\FE\frontend`):

```powershell
npm run dev
```

Buka `http://127.0.0.1:5173`. API base dapat diubah lewat `VITE_API_BASE` (lihat `.env.example`).

## Verifikasi

```powershell
# Backend
& ".\.venv\Scripts\python.exe" -m pytest -q
& ".\.venv\Scripts\python.exe" "scripts\verify_artifacts.py"

# Frontend
npm run build
npm run typecheck
```

## Ringkasan API

| Method | Path | Fungsi |
|---|---|---|
| GET | `/api/health` | Status backend & ketersediaan tiap model |
| GET | `/api/models` | Deskripsi model, label, normalisasi |
| GET | `/api/models/{model_id}/metrics` | Metrik statis + report + path artefak |
| GET | `/api/assets/{model_id}/{asset_path}` | Artefak statis allowlist (PNG) |
| POST | `/api/predict/{model_id}` | Prediksi satu gambar |
| POST | `/api/predict/{model_id}/batch` | Prediksi banyak gambar, isolasi error per file |
| POST | `/api/predict/compare` | Bandingkan ResNet & ViT pada satu gambar |

Batas: maks. 20 file/permintaan, 10 MiB/file, 100 MiB total; JPG/JPEG/PNG/WEBP/BMP.

## Catatan metrik

Metrik di dashboard (mis. accuracy warna ResNet `49.1%`, ViT `73.7%`; grayscale `37.9%` vs `64.5%`) berasal dari evaluasi **test set statis 750 gambar** di notebook training, bukan dari foto yang diunggah. `latency_cpu_ms` adalah benchmark Colab; latensi pada hasil prediksi live (`inference_ms`) diukur di mesin lokal Anda.
