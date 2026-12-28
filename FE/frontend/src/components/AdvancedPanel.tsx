import { useState } from 'react'
import { ChevronDown, FlaskConical, Image as ImageIcon, Info, Scale, SlidersHorizontal } from 'lucide-react'
import { assetUrl } from '../api'
import type { ClassificationReport, MetricsResponse, ModelDescriptor, ModelId } from '../types'
import { labelName, mb, ms, pct } from '../format'

interface Props {
  metrics: Partial<Record<ModelId, MetricsResponse>>
  models: ModelDescriptor[]
}

type InnerTab = 'evaluasi' | 'report' | 'visual' | 'teknis' | 'batasan'

const TABS: { id: InnerTab; label: string }[] = [
  { id: 'evaluasi', label: 'Evaluasi test set' },
  { id: 'report', label: 'Classification report' },
  { id: 'visual', label: 'Visualisasi statis' },
  { id: 'teknis', label: 'Detail model' },
  { id: 'batasan', label: 'Batasan & etika' },
]

function ReportTable({ report }: { report: ClassificationReport }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr><th>Kelas</th><th>Precision</th><th>Recall</th><th>F1</th><th>Support</th></tr>
        </thead>
        <tbody>
          {report.per_class.map((row) => (
            <tr key={row.label}>
              <td>{labelName(row.label || '')}</td>
              <td className="mono">{pct(row.precision)}</td>
              <td className="mono">{pct(row.recall)}</td>
              <td className="mono">{pct(row.f1_score)}</td>
              <td className="mono">{row.support}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          {['accuracy', 'macro avg', 'weighted avg'].map((key) => {
            const row = report.totals[key]
            if (!row) return null
            return (
              <tr key={key}>
                <td><strong>{key}</strong></td>
                <td className="mono">{pct(row.precision)}</td>
                <td className="mono">{pct(row.recall)}</td>
                <td className="mono">{pct(row.f1_score)}</td>
                <td className="mono">{key === 'accuracy' ? '' : row.support}</td>
              </tr>
            )
          })}
        </tfoot>
      </table>
    </div>
  )
}

export function AdvancedPanel({ metrics, models }: Props) {
  const [tab, setTab] = useState<InnerTab>('evaluasi')
  const [modelId, setModelId] = useState<ModelId>('vit')
  const [mode, setMode] = useState<'warna' | 'grayscale'>('warna')
  const active = metrics[modelId]
  const summary = active?.summary

  return (
    <details className="panel advanced-panel">
      <summary className="advanced-summary">
        <div className="advanced-title">
          <FlaskConical size={20} aria-hidden="true" />
          <div>
            <h2>Advanced: evaluasi &amp; artefak notebook</h2>
            <p className="muted">Metrik warna/grayscale, classification report, kurva, confusion matrix, dan Grad-CAM statis</p>
          </div>
        </div>
        <ChevronDown size={18} className="chevron" aria-hidden="true" />
      </summary>

      <div className="advanced-body">
        <div className="advanced-toolbar">
          <div className="tabs" role="tablist" aria-label="Bagian Advanced">
            {TABS.map((item) => (
              <button key={item.id} type="button" role="tab" aria-selected={tab === item.id}
                className={tab === item.id ? 'tab active' : 'tab'}
                onClick={() => setTab(item.id)}>
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {tab === 'evaluasi' && (
          <div>
            <p className="small muted">Semua angka berasal dari evaluasi test set 750 gambar di notebook training (statis).</p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Model</th><th>Mode</th><th>Accuracy</th><th>Macro F1</th>
                    <th>Acc pria</th><th>Acc wanita</th>
                  </tr>
                </thead>
                <tbody>
                  {(['resnet', 'vit'] as const).flatMap((id) => {
                    const s = metrics[id]?.summary
                    if (!s) return []
                    return (['warna', 'grayscale'] as const).map((key) => (
                      <tr key={id + '-' + key}>
                        <td><strong>{id === 'resnet' ? 'CNN / ResNet-50' : 'ViT-Small/16'}</strong></td>
                        <td>{key === 'warna' ? 'Warna (RGB)' : 'Grayscale'}</td>
                        <td className="mono">{pct(s[key].accuracy)}</td>
                        <td className="mono">{pct(s[key].macro_f1)}</td>
                        <td className="mono">{pct(s[key].acc_male)}</td>
                        <td className="mono">{pct(s[key].acc_female)}</td>
                      </tr>
                    ))
                  })}
                </tbody>
              </table>
            </div>
            <div className="callout">
              <Info size={16} />
              <p>
                Penurunan akurasi pada grayscale menguji ketergantungan model terhadap informasi warna.
                Perbedaan akurasi antara subgroup pria/wanita juga merupakan indikator bias yang perlu diperhatikan.
              </p>
            </div>
          </div>
        )}

        {tab === 'report' && (
          <div>
            <div className="inline-controls">
              <label>Model
                <select value={modelId} onChange={(e) => setModelId(e.target.value as ModelId)}>
                  <option value="resnet">CNN / ResNet-50</option>
                  <option value="vit">ViT-Small/16</option>
                </select>
              </label>
              <label>Mode evaluasi
                <select value={mode} onChange={(e) => setMode(e.target.value as 'warna' | 'grayscale')}>
                  <option value="warna">Warna (RGB)</option>
                  <option value="grayscale">Grayscale</option>
                </select>
              </label>
            </div>
            {active ? (
              <ReportTable report={mode === 'warna' ? active.report_warna : active.report_grayscale} />
            ) : <p className="muted">Metrik belum dimuat.</p>}
          </div>
        )}

        {tab === 'visual' && (
          <div>
            <div className="inline-controls">
              <label>Model
                <select value={modelId} onChange={(e) => setModelId(e.target.value as ModelId)}>
                  <option value="resnet">CNN / ResNet-50</option>
                  <option value="vit">ViT-Small/16</option>
                </select>
              </label>
            </div>
            <p className="callout-note">
              <ImageIcon size={15} /> Seluruh visual di bawah adalah artefak statis dari notebook training pada test set,
              <strong> bukan</strong> visualisasi foto yang Anda unggah.
            </p>
            {active && (
              <div className="visual-grid">
                {active.assets.confusion && (
                  <figure>
                    <img src={assetUrl(active.assets.confusion) || ''} alt="Confusion matrix hasil evaluasi test set" loading="lazy" />
                    <figcaption>Confusion matrix · {active.name}</figcaption>
                  </figure>
                )}
                {active.assets.training_curves && (
                  <figure>
                    <img src={assetUrl(active.assets.training_curves) || ''} alt="Kurva training dan validasi" loading="lazy" />
                    <figcaption>Kurva training / validasi · {active.name}</figcaption>
                  </figure>
                )}
              </div>
            )}
            {active && active.assets.gradcam.length > 0 && (
              <div className="gradcam-block">
                <h3>Contoh Grad-CAM statis ({active.name})</h3>
                <div className="gradcam-grid">
                  {active.assets.gradcam.map((path) => (
                    <figure key={path}>
                      <img src={assetUrl(path) || ''} alt={path.split('/').pop() || 'Grad-CAM'} loading="lazy" />
                      <figcaption>{decodeURIComponent(path.split('/').pop() || '')}</figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'teknis' && (
          <div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Atribut</th><th>CNN / ResNet-50</th><th>ViT-Small/16</th></tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Identifier</td>
                    <td className="mono small">{models.find((m) => m.id === 'resnet')?.identifier || '—'}</td>
                    <td className="mono small">{models.find((m) => m.id === 'vit')?.identifier || '—'}</td>
                  </tr>
                  <tr>
                    <td>Input ONNX</td>
                    <td className="mono small">image float32 [1,3,224,224] RGB</td>
                    <td className="mono small">image float32 [1,3,224,224] RGB</td>
                  </tr>
                  <tr>
                    <td>Normalisasi (mean / std)</td>
                    <td className="mono small">[0.485,0.456,0.406] / [0.229,0.224,0.225]</td>
                    <td className="mono small">[0.5,0.5,0.5] / [0.5,0.5,0.5]</td>
                  </tr>
                  <tr>
                    <td>Parameter</td>
                    <td className="mono">{metrics.resnet?.summary?.params?.toLocaleString('id-ID') || '—'}</td>
                    <td className="mono">{metrics.vit?.summary?.params?.toLocaleString('id-ID') || '—'}</td>
                  </tr>
                  <tr>
                    <td>Ukuran ONNX</td>
                    <td className="mono">{mb(metrics.resnet?.summary?.onnx_mb)}</td>
                    <td className="mono">{mb(metrics.vit?.summary?.onnx_mb)}</td>
                  </tr>
                  <tr>
                    <td>Best val F1 / waktu latih</td>
                    <td className="mono small">{pct(metrics.resnet?.summary?.best_val_f1)} · {metrics.resnet?.summary?.train_minutes ?? '—'} mnt</td>
                    <td className="mono small">{pct(metrics.vit?.summary?.best_val_f1)} · {metrics.vit?.summary?.train_minutes ?? '—'} mnt</td>
                  </tr>
                  <tr>
                    <td>Latensi benchmark Colab</td>
                    <td className="mono">{ms(metrics.resnet?.summary?.latency_cpu_ms)}</td>
                    <td className="mono">{ms(metrics.vit?.summary?.latency_cpu_ms)}</td>
                  </tr>
                  <tr>
                    <td>Label (urutan logits)</td>
                    <td className="small" colSpan={2}>east_asian, southeast_asian, white, black, indian</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="callout">
              <SlidersHorizontal size={16} />
              <p>
                Preprocessing backend memakai bilinear resize 224×224 (matching torchvision `Resize`), RGB /255,
                lalu normalisasi mean/std per model. Resize dibilinear agar konsisten dengan pipeline training
                (bukan antialias/nearest/lanczos).
              </p>
            </div>
            {summary && <p className="small muted">{active?.latency_note}</p>}
          </div>
        )}

        {tab === 'batasan' && (
          <div className="limits-list">
            <div className="limit-item">
              <Scale size={18} />
              <div>
                <h3>Bukan penetapan identitas atau asal-usul</h3>
                <p>Kelas adalah label visual dari FairFace, bukan ras/genetika/kebangsaan. Skor tidak boleh dipakai untuk mengklaim siapa seseorang.</p>
              </div>
            </div>
            <div className="limit-item">
              <Info size={18} />
              <div>
                <h3>Data dan bias</h3>
                <p>Split berisi 8.500 train (3.500 asli + 5.000 augmentasi), 750 validation, dan 750 test. Pengambilan sampel diseimbangkan per kelas dan gender; metrik subgroup tetap dapat berbeda. Hasil pada foto individu tidak mewakili akurasi population-level.</p>
              </div>
            </div>
            <div className="limit-item">
              <Info size={18} />
              <div>
                <h3>Konteks dan domain</h3>
                <p>Model dilatih pada wajah terpotong dari dataset publik dengan resolusi 224×224; performa dapat turun pada pencahayaan, pose, usia, atau gaya foto di luar distribusi dataset.</p>
              </div>
            </div>
            <div className="limit-item">
              <Info size={18} />
              <div>
                <h3>Privasi</h3>
                <p>Foto dikirim ke server backend melalui internet untuk diproses di memori dan dikirim kembali ke frontend untuk pratinjau. Tidak ada penyimpanan permanen atau pencocokan identitas oleh aplikasi.</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </details>
  )
}
