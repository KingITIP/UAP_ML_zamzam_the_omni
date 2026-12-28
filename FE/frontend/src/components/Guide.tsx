import { Camera, FolderUp, Gauge, Scale, ScrollText } from 'lucide-react'

const STEPS = [
  { icon: FolderUp, title: 'Pilih gambar', text: 'Unggah satu atau beberapa foto, atau buka tab kamera dan izinkan akses.' },
  { icon: Scale, title: 'Pilih model', text: 'ResNet-50, ViT, atau bandingkan keduanya pada input yang sama.' },
  { icon: Gauge, title: 'Jalankan analisis', text: 'Tunggu hasil untuk setiap gambar; kesalahan satu file tidak membatalkan yang lain.' },
  { icon: ScrollText, title: 'Baca skor dengan hati-hati', text: 'Skor adalah output model, bukan kepastian identitas atau asal-usul seseorang.' },
  { icon: Camera, title: 'Buka Advanced', text: 'Lihat metrik dataset, confusion matrix, hasil grayscale, dan detail model.' },
]

export function Guide() {
  return (
    <section className="guide" aria-labelledby="guide-title">
      <div className="section-head compact">
        <h2 id="guide-title">Panduan singkat</h2>
        <span className="muted">Lima langkah untuk memulai</span>
      </div>
      <ol className="guide-grid">
        {STEPS.map((step, index) => {
          const Icon = step.icon
          return (
            <li key={step.title} className="guide-step">
              <div className="step-top">
                <span className="step-num">{index + 1}</span>
                <Icon size={17} aria-hidden="true" />
              </div>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
