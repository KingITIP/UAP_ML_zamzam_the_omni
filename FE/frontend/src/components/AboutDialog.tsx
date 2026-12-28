import { useEffect } from 'react'
import { ShieldCheck, X } from 'lucide-react'

interface Props {
  open: boolean
  onClose: () => void
}

export function AboutDialog({ open, onClose }: Props) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="about-title"
        onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2 id="about-title">Tentang dashboard &amp; batasan etis</h2>
          <button type="button" className="icon-btn" aria-label="Tutup" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">
          <p>
            Dashboard ini dibuat untuk tugas UAP Machine Learning sebagai media eksplorasi perbandingan
            dua arsitektur (CNN ResNet-50 dan Vision Transformer) yang dilatih pada dataset publik
            <strong> FairFace</strong> (Kärkkäinen &amp; Joo, 2021, CC BY 4.0) untuk klasifikasi 5 label visual.
          </p>
          <div className="callout success">
            <ShieldCheck size={17} />
            <p>
              Foto yang dipilih dikirim melalui jaringan ke server FastAPI dan diproses di server
              dengan ONNX Runtime CPU. Gambar diproses di memori untuk prediksi dan tidak disimpan
              permanen oleh aplikasi atau dikirim ke layanan pihak ketiga.
            </p>
          </div>
          <h3>Batasan penting</h3>
          <ul>
            <li>Label berasal dari anotasi dataset, bukan kategori biologis; jangan menafsirkan skor sebagai ras, etnis, genetika, kebangsaan, atau identitas seseorang.</li>
            <li>Skor per foto bukan akurasi model; akurasi dan macro F1 dilaporkan terpisah pada evaluasi test set 750 gambar di panel Advanced.</li>
            <li>Performa dapat berbeda pada foto di luar distribusi dataset; terdapat perbedaan akurasi antar subgroup dan penurunan pada grayscale.</li>
            <li>Gunakan hanya untuk pembelajaran dan diskusi metodologis, bukan keputusan otomatis tentang individu.</li>
          </ul>
          <h3>Sumber artefak</h3>
          <p className="small muted">
            Rencana implementasi: <code>UAP\plan\plan_dashboard.md</code> · Notebook training:
            <code> UAP\models\CNN.ipynb</code> dan <code>UAP\models\VIT.ipynb</code> ·
            Bundle hasil: <code>UAP\models\CNN\resnet_bundle</code> dan <code>UAP\models\VIT\vit_bundle</code>.
          </p>
        </div>
      </div>
    </div>
  )
}
