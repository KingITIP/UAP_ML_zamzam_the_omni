import { BarChart3, Cpu, Layers3 } from 'lucide-react'
import type { MetricsResponse, ModelDescriptor } from '../types'
import { mb, ms, pct } from '../format'
import { MetricsVisualization } from './MetricsVisualization'

interface Props {
  models: ModelDescriptor[]
  metrics: Partial<Record<'resnet' | 'vit', MetricsResponse>>
}

export function OverviewStats({ models, metrics }: Props) {
  const resnet = metrics.resnet?.summary
  const vit = metrics.vit?.summary
  const gap = resnet && vit ? (vit.warna.accuracy - resnet.warna.accuracy) * 100 : null

  return (
    <section className="overview" aria-labelledby="overview-title">
      <div className="section-head">
        <div>
          <h2 id="overview-title">Ringkasan dua model</h2>
          <p className="muted">Evaluasi pada test set 750 gambar berlabel · mode warna · angka statis dari notebook training</p>
        </div>
        <span className="tag tag-info"><BarChart3 size={14} /> Metrik dataset, bukan skor foto baru</span>
      </div>
      <div className="overview-grid">
        {(['resnet', 'vit'] as const).map((id) => {
          const model = models.find((m) => m.id === id)
          const summary = metrics[id]?.summary
          return (
            <article key={id} className="model-card">
              <div className="model-card-head">
                <div className="model-icon" aria-hidden="true">
                  {id === 'resnet' ? <Layers3 size={20} /> : <Cpu size={20} />}
                </div>
                <div>
                  <h3>{model?.name || (id === 'resnet' ? 'CNN / ResNet-50' : 'ViT-Small/16')}</h3>
                  <span className="mono small">{model?.identifier || '—'}</span>
                </div>
              </div>
              <div className="model-metrics">
                <div>
                  <span className="metric-label">Test accuracy</span>
                  <strong className="metric-value">{pct(summary?.warna.accuracy)}</strong>
                </div>
                <div>
                  <span className="metric-label">Macro F1</span>
                  <strong className="metric-value">{pct(summary?.warna.macro_f1)}</strong>
                </div>
                <div>
                  <span className="metric-label">Ukuran ONNX</span>
                  <strong className="metric-value small-value">{mb(summary?.onnx_mb)}</strong>
                </div>
                <div>
                  <span className="metric-label">Latensi Colab</span>
                  <strong className="metric-value small-value">{ms(summary?.latency_cpu_ms)}</strong>
                </div>
              </div>
              <div className="model-card-foot">
                <span>{model?.family || '—'} · {model?.labels.length || 5} kelas</span>
                <span className="muted small">baseline acak 20%</span>
              </div>
            </article>
          )
        })}
      </div>
      <p className="overview-note">
        {gap !== null
          ? `Pada test set ini, ViT unggul ${Math.abs(gap).toFixed(1)} poin persentase atas ResNet dalam accuracy warna (${pct(vit!.warna.accuracy)} vs ${pct(resnet!.warna.accuracy)}). Kedua model memakai split, seed, dan 5 kelas yang sama; selisih pada 750 gambar perlu dibaca dengan kehati-hatian.`
          : 'Memuat ringkasan metrik dari artefak lokal…'}
      </p>
      <MetricsVisualization
        rows={[
          { label: 'Accuracy · warna', resnet: resnet?.warna.accuracy, vit: vit?.warna.accuracy },
          { label: 'Macro F1 · warna', resnet: resnet?.warna.macro_f1, vit: vit?.warna.macro_f1 },
          { label: 'Accuracy · grayscale', resnet: resnet?.grayscale.accuracy, vit: vit?.grayscale.accuracy },
          { label: 'Macro F1 · grayscale', resnet: resnet?.grayscale.macro_f1, vit: vit?.grayscale.macro_f1 },
        ]}
        formatValue={(value) => pct(value)}
        caption="Hasil test set statis · tiap metrik dibandingkan pada skala 0–100%."
      />
    </section>
  )
}
