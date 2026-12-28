# Face Image Model Lab (Frontend/Backend Lokal)

Instruksi teknis untuk menjalankan aplikasi secara lokal. Untuk overview project, dataset, hasil eksperimen, dan batasan etika, lihat [README utama](../README.md).

## Menjalankan

1. Backend (PowerShell, dari folder `FE\backend`):

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Cek: `http://127.0.0.1:8000/api/health` -> `ready: true`.

2. Frontend (PowerShell, dari folder `FE\frontend`):

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Buka `http://127.0.0.1:5173`. Ubah `VITE_API_BASE` di `.env.local` bila backend memakai port lain.

## Verifikasi

```powershell
# Backend
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe scripts\verify_artifacts.py

# Frontend
npm run build
npm run typecheck
```

## Catatan

- API base frontend: `VITE_API_BASE` (default `http://127.0.0.1:8000`).
- Batas upload: maks. 20 file/request, 10 MiB/file, 100 MiB total; JPG/JPEG/PNG/WEBP/BMP.
- Endpoint utama: `/api/health`, `/api/models`, `/api/models/{id}/metrics`, `/api/predict/{id}`, `/api/predict/{id}/batch`, `/api/predict/compare`.
- Status deployment publik: **belum tersedia**.
