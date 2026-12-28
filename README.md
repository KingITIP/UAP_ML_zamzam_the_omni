# Face Image Model Lab (UAP Machine Learning)

Aplikasi web edukasi untuk menjalankan dan membandingkan dua model klasifikasi citra wajah dari project UAP: **CNN / ResNet-50** dan **Vision Transformer (ViT-Small/16)**. Backend melakukan inferensi dengan **ONNX Runtime CPU**, sedangkan frontend menampilkan prediksi, perbandingan model, metrik evaluasi, confusion matrix, kurva training, dan contoh Grad-CAM.

> **Catatan penting:** kelas dataset adalah anotasi visual dari dataset FairFace, bukan identitas, ras, genetika, kebangsaan, atau asal-usul seseorang. Skor yang ditampilkan adalah keluaran model untuk satu foto, **bukan** akurasi atau kepastian identitas.

## Daftar Isi

- [Overview](#overview)
- [Demo](#demo)
- [Fitur Aplikasi](#fitur-aplikasi)
- [Dataset](#dataset)
- [Model](#model)
- [Hasil Eksperimen](#hasil-eksperimen)
- [Menjalankan Secara Lokal](#menjalankan-secara-lokal)
- [Pengujian dan Verifikasi](#pengujian-dan-verifikasi)
- [Struktur Repository](#struktur-repository)
- [Teknologi](#teknologi)
- [Batasan, Etika, dan Privasi](#batasan-etika-dan-privasi)
- [Referensi](#referensi)
- [Repository](#repository)

## Overview

Project ini dibuat untuk memenuhi kebutuhan UAP Machine Learning: membangun pipeline klasifikasi citra, membandingkan minimal dua model, lalu menyajikannya dalam aplikasi web yang dapat diuji.

**Latar belakang & tujuan**
- Mengimplementasikan klasifikasi citra wajah berbasis deep learning pada 5 kelas visual FairFace.
- Membandingkan pendekatan **CNN (ResNet-50)** dan **Transformer (ViT-Small/16)** pada data yang sama.
- Menyediakan dashboard web agar pengguna dapat mengunggah gambar, melihat hasil prediksi kedua model, dan memahami metrik evaluasinya secara transparan.

**Batas klaim**
- Model ini ditujukan untuk pembelajaran/metodologi, bukan untuk identifikasi atau pengambilan keputusan otomatis atas individu.
- Hasil pada satu gambar tidak boleh dipakai sebagai penentu ras, etnis, genetika, kebangsaan, atau identitas seseorang.

## Demo

- **Live demo:** belum tersedia (belum di-deploy). Link akan ditambahkan setelah deployment publik diuji dari browser/perangkat lain.
- **Repository:** https://github.com/KingITIP/UAP_ML_zamzam_the_omni

### Tampilan / Artefak Visual

Contoh artefak evaluasi dari project ini:

| ResNet-50 (Confusion Matrix) | ViT-Small (Confusion Matrix) |
|---|---|
| ![Confusion matrix ResNet-50](models/CNN/resnet_bundle/confusion.png) | ![Confusion matrix ViT-Small](models/VIT/vit_bundle/confusion.png) |

| ResNet-50 (Training Curves) | ViT-Small (Training Curves) |
|---|---|
| ![Kurva training ResNet-50](models/CNN/resnet_bundle/training_curves.png) | ![Kurva training ViT-Small](models/VIT/vit_bundle/training_curves.png) |

Contoh Grad-CAM (ResNet-50, sampel test):

![Contoh Grad-CAM ResNet-50](models/CNN/resnet_bundle/gradcam/white_test_931.png)

## Fitur Aplikasi

- Upload gambar tunggal atau banyak gambar (batch).
- Capture gambar dari kamera browser.
- Inferensi model **ResNet-50** dan **ViT-Small/16** via ONNX Runtime CPU.
- Perbandingan hasil dua model pada gambar yang sama (termasuk indikasi selisih/ketidaksepakatan).
- Tampilan probabilitas per kelas dan label prediksi.
- Visualisasi metrik evaluasi, laporan klasifikasi, confusion matrix, kurva training, dan contoh Grad-CAM.
- API health check dan metadata model.
- Batasan upload: maks. 20 file/request, 10 MiB/file, 100 MiB total; format JPG/JPEG/PNG/WEBP/BMP.

## Dataset

- **Sumber:** [FairFace - HuggingFaceM4/FairFace](https://huggingface.co/datasets/HuggingFaceM4/FairFace) (konfigurasi `0.25`).
- **Lisensi/atribusi:** CC BY 4.0 (sesuai atribusi dataset). Sitasi: Kärkkäinen & Joo, *FairFace: Face Attribute Dataset for Balanced Race, Gender, and Age for Bias Measurement and Mitigation*, WACV 2021.
- **Kelas (5 label visual):** White, Black, East Asian, Southeast Asian, Indian (sesuai label dataset yang digunakan pada notebook).
- **Penyiapan data (notebook):** 5.000 gambar asli dengan 5 label visual + 5.000 hasil augmentasi training = total 10.000 file.
- **Split:** augmentasi hanya diterapkan pada data train; validation dan test tidak diaugmentasi. Test set evaluasi statis: **750 gambar**.
- **Rasio original:augmented:** 1:1 (di bawah batas maksimum UAP 1:4).

Catatan: augmentasi menambah variasi turunan (transformasi) untuk membantu training, bukan menambah gambar independen baru.

## Model

| Model | Keluarga | Pretrained / Identifier | Runtime |
|---|---|---|---|
| CNN / ResNet-50 | CNN | `resnet50.a1_in1k` (ImageNet), fine-tune 5 kelas FairFace | ONNX Runtime (CPU) |
| ViT-Small/16 | Vision Transformer | `vit_small_patch16_224.augreg_in21k_ft_in1k` (ImageNet-21k/1k), fine-tune 5 kelas FairFace | ONNX Runtime (CPU) |

**Preprocessing ringkas (sesuai bundle/model):** input gambar RGB 224x224, normalisasi ImageNet (`mean=[0.485, 0.456, 0.406]`, `std=[0.229, 0.224, 0.225]`), tensor NCHW.

## Hasil Eksperimen

Metrik berikut bersumber dari `models/CNN/resnet_bundle/summary.json` dan `models/VIT/vit_bundle/summary.json` (hasil eksperimen pada **test set statis 750 gambar**).

| Model | Accuracy (warna) | Macro F1 (warna) | Accuracy (grayscale) | Macro F1 (grayscale) | Ukuran ONNX | Latensi benchmark |
|---|---:|---:|---:|---:|---:|---:|
| CNN / ResNet-50 | 49.07% | 48.56% | 37.87% | 33.97% | 93.991 MB | 77.054 ms |
| ViT-Small/16 | 73.73% | 73.71% | 64.53% | 64.25% | 86.769 MB | 91.409 ms |

**Analisis singkat**
- Pada test set ini, ViT-Small/16 menunjukkan akurasi dan macro-F1 lebih tinggi daripada ResNet-50, baik pada gambar warna maupun grayscale.
- Performa keduanya turun pada skenario grayscale; ini mengindikasikan sensitivitas terhadap informasi warna, namun grayscale juga mengubah fitur visual lain (bukan hanya warna kulit).
- ResNet-50 memiliki latensi benchmark lebih rendah, tetapi akurasi/F1 lebih rendah pada eksperimen ini.
- Latensi adalah benchmark notebook/Colab (CPU) dan **bukan** jaminan latensi pada perangkat lain; latensi live di aplikasi ditampilkan sebagai `inference_ms` dari mesin yang menjalankan backend.
- Hasil ini tidak menyatakan model terbaik secara universal; evaluasi dibatasi oleh ukuran/komposisi test set statis (750 gambar) dan pengaturan eksperimen.

## Menjalankan Secara Lokal

### Prasyarat
- Python 3.13
- Node.js + npm
- (Opsional) `uv`

### 1. Backend (FastAPI)

```powershell
cd "FE\backend"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Cek health: `http://127.0.0.1:8000/api/health` (harus `status: ok`, `ready: true`).

### 2. Frontend (Vite + React)

```powershell
cd "FE\frontend"
npm install
npm run dev
```

Buka `http://127.0.0.1:5173`.

Konfigurasi API frontend: salin `FE/frontend/.env.example` menjadi `.env.local` lalu set `VITE_API_BASE` jika backend tidak berjalan di `http://127.0.0.1:8000`.

> Jika port 8000 sudah dipakai proses lain di mesin Anda, jalankan backend di port lain (mis. 8001) dan sesuaikan `VITE_API_BASE`.

Instruksi teknis tambahan ada di [`FE/README.md`](FE/README.md).

## Pengujian dan Verifikasi

Backend:

```powershell
cd "FE\backend"
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe scripts\verify_artifacts.py
```

Frontend:

```powershell
cd "FE\frontend"
npm run build
npm run typecheck
```

Status verifikasi lokal yang sudah dilakukan: 8 tes backend lulus, `verify_artifacts.py` lulus (ResNet & ViT `ready`), build frontend berhasil.

## Struktur Repository

```text
.
├── FE/
│   ├── backend/                 # FastAPI + ONNX Runtime CPU
│   │   ├── app/                 # config, registry, metrics, main API
│   │   ├── scripts/             # verify_artifacts.py
│   │   ├── tests/               # pytest API tests
│   │   └── requirements.txt
│   ├── frontend/                # React + TypeScript + Vite
│   │   └── src/                 # UI, API client, components
│   └── README.md                # Instruksi teknis lokal
├── models/
│   ├── CNN/resnet_bundle/       # ONNX, summary, report, confusion, curves, gradcam
│   ├── VIT/vit_bundle/          # ONNX, summary, report, confusion, curves, gradcam
│   ├── CNN.ipynb
│   └── VIT.ipynb
├── .gitignore
└── README.md
```

Catatan: file rencana lokal (`plan/`, `judul.md`) dan file environment (`.env*`) tidak disertakan ke repository publik.

## Teknologi

- **Backend:** Python 3.13, FastAPI, Uvicorn, ONNX Runtime, NumPy, Pillow
- **Frontend:** React 18, TypeScript, Vite, Lucide React
- **Model/Artefak:** ResNet-50 (CNN), ViT-Small/16 (Vision Transformer), ONNX
- **Testing:** Pytest

## Batasan, Etika, dan Privasi

- Kelas adalah anotasi visual dataset, bukan data genetika atau bukti asal-usul.
- Output untuk satu gambar adalah skor relatif model, bukan akurasi atau kepastian identitas.
- Jangan menyatakan hasil sebagai penentu ras, etnis, genetika, kebangsaan, atau identitas seseorang.
- Model ditujukan untuk pembelajaran/metodologi, bukan identifikasi atau pengambilan keputusan otomatis atas individu.
- Saat berjalan lokal, gambar dikirim ke backend lokal untuk inferensi dan aplikasi tidak menyimpan gambar secara permanen. Jika nanti di-deploy ke layanan publik, README harus diperbarui agar transparan bahwa gambar dikirim ke server deployment.
- Evaluasi grayscale mengubah lebih dari sekadar warna kulit; interpretasi bias harus dilakukan hati-hati.

## Referensi

- Karkkainen, K., & Joo, J. (2021). *FairFace: Face Attribute Dataset for Balanced Race, Gender, and Age for Bias Measurement and Mitigation*. WACV. https://github.com/joojs/fairface
- Dataset: https://huggingface.co/datasets/HuggingFaceM4/FairFace
- Referensi struktur dokumentasi (gaya penulisan): https://github.com/Dimashery/Modul_6_ML-UAP_Haidar-Dimas-Heryanto

## Repository

- GitHub: https://github.com/KingITIP/UAP_ML_zamzam_the_omni
- Live demo: belum tersedia
