import { useState } from 'react'
import { BarChart3, BookOpen, Cpu, Gauge, Info, Layers3, Scale, Timer, TrendingUp } from 'lucide-react'
import type { MetricsResponse, ModelId } from '../types'
import { mb, ms, pct } from '../format'
import { MetricsVisualization, type MetricBarRow } from './MetricsVisualization'

type Criterion = 'accuracy' | 'macro-f1' | 'grayscale' | 'latency' | 'size'
type DiscussionTab = 'comparison' | 'tradeoffs' | 'method'

const CRITERIA: { id: Criterion; label: string }[] = [
  { id: 'accuracy', label: 'Accuracy warna' },
  { id: 'macro-f1', label: 'Macro F1' },
  { id: 'grayscale', label: 'Accuracy grayscale' },
  { id: 'latency', label: 'Latensi CPU' },
  { id: 'size', label: 'Ukuran file' },
]

const TABS: { id: DiscussionTab; label: string }[] = [
  { id: 'comparison', label: 'Bandingkan metrik' },
  { id: 'tradeoffs', label: 'Plus & minus' },
  { id: 'method', label: 'Cara membaca' },
]

function valueFor(summary: MetricsResponse['summary'] | undefined, criterion: Criterion) {
  if (!summary) return undefined
  if (criterion === 'accuracy') return summary.warna.accuracy
  if (criterion === 'macro-f1') return summary.warna.macro_f1
  if (criterion === 'grayscale') return summary.grayscale.accuracy
  if (criterion === 'latency') return summary.latency_cpu_ms
  return summary.onnx_mb
}

function formatCriterion(value: number, criterion: Criterion) {
  if (criterion === 'accuracy' || criterion === 'macro-f1' || criterion === 'grayscale') return pct(value)
  if (criterion === 'latency') return ms(value)
  return mb(value)
}

function ComparisonCards({ resnet, vit }: {
  resnet?: MetricsResponse['summary']
  vit?: MetricsResponse['summary']
}) {
  const resnetFast = resnet && vit && resnet.latency_cpu_ms < vit.latency_cpu_ms
  const resnetBars = resnet
    ? [
        `Latensi benchmark ${ms(resnet.latency_cpu_ms)} pada environment notebook.`,
        `Akurasi warna ${pct(resnet.warna.accuracy)} dan macro F1 ${pct(resnet.warna.macro_f1)} pada test set.`,
        `Ukuran ONNX ${mb(resnet.onnx_mb)} dengan ${resnet.params.toLocaleString('id-ID')} parameter.`,
      ]
    : ['Metrik belum tersedia dari artefak lokal.']
  const vitBars = vit
    ? [
        `Akurasi warna ${pct(vit.warna.accuracy)} dan macro F1 ${pct(vit.warna.macro_f1)} pada test set.`,
        `Akurasi grayscale ${pct(vit.grayscale.accuracy)} pada test set.`,
        `Ukuran ONNX ${mb(vit.onnx_mb)} dengan ${vit.params.toLocaleString('id-ID')} parameter.`,
      ]
    : ['Metrik belum tersedia dari artefak lokal.']

  return (
    <div className="model-tradeoff-grid">
      <article className="tradeoff-card">
        <div className="tradeoff-card-head">
          <span className="model-icon"><Layers3 size={19} /></span>
          <div><span className="eyebrow">CONVOLUTIONAL NETWORK</span><h3>CNN · ResNet-50</h3></div>
        </div>
        <div className="tradeoff-section">
          <h4><TrendingUp size={15} /> Kelebihan yang terukur</h4>
          <ul>
            <li>{resnetFast ? 'Latensi benchmark CPU lebih rendah dibanding ViT pada run notebook.' : 'Menjadi pembanding arsitektur CNN pada eksperimen yang sama.'}</li>
            <li>{resnetBars[1]}</li>
          </ul>
        </div>
        <div className="tradeoff-section tradeoff-caution">
          <h4><Info size={15} /> Kompromi</h4>
          <ul>
            <li>{resnet && vit && resnet.warna.accuracy < vit.warna.accuracy
              ? `Pada test set ini, accuracy warna lebih rendah daripada ViT (${pct(resnet.warna.accuracy)} vs ${pct(vit.warna.accuracy)}).`
              : 'Performa dapat berbeda pada foto di luar distribusi test set.'}</li>
            <li>{resnetBars[2]}</li>
          </ul>
        </div>
      </article>

      <article className="tradeoff-card tradeoff-vit">
        <div className="tradeoff-card-head">
          <span className="model-icon"><Cpu size={19} /></span>
          <div><span className="eyebrow">VISION TRANSFORMER</span><h3>ViT-Small/16</h3></div>
        </div>
        <div className="tradeoff-section">
          <h4><TrendingUp size={15} /> Kelebihan yang terukur</h4>
          <ul>
            <li>{vit && resnet && vit.warna.accuracy > resnet.warna.accuracy
              ? `Accuracy warna dan macro F1 lebih tinggi pada test set ini (${pct(vit.warna.accuracy)} dan ${pct(vit.warna.macro_f1)}).`
              : vitBars[0]}</li>
            <li>{vitBars[1]}</li>
            <li>{vitBars[2]}</li>
          </ul>
        </div>
        <div className="tradeoff-section tradeoff-caution">
          <h4><Info size={15} /> Kompromi</h4>
          <ul>
            <li>{vit && resnet && vit.latency_cpu_ms > resnet.latency_cpu_ms
              ? `Latensi benchmark CPU lebih tinggi daripada ResNet (${ms(vit.latency_cpu_ms)} vs ${ms(resnet.latency_cpu_ms)}).`
              : 'Latensi benchmark notebook belum tersedia untuk dibandingkan.'}</li>
            <li>Keunggulan pada test set terbatas tidak menjamin hasil yang sama pada semua populasi atau kondisi foto.</li>
          </ul>
        </div>
      </article>
    </div>
  )
}

export function ModelDiscussion({ metrics }: {
  metrics: Partial<Record<ModelId, MetricsResponse>>
}) {
  const [tab, setTab] = useState<DiscussionTab>('comparison')
  const [criterion, setCriterion] = useState<Criterion>('accuracy')
  const resnet = metrics.resnet?.summary
  const vit = metrics.vit?.summary
  const resnetValue = valueFor(resnet, criterion)
  const vitValue = valueFor(vit, criterion)
  const lowerIsBetter = criterion === 'latency' || criterion === 'size'
  const maxValue = criterion === 'latency' || criterion === 'size'
    ? Math.max(resnetValue || 0, vitValue || 0) * 1.12 || 1
    : 1
  const rows: MetricBarRow[] = [{
    label: CRITERIA.find((item) => item.id === criterion)?.label || '',
    resnet: resnetValue,
    vit: vitValue,
  }]
  const winner: ModelId | null = resnetValue === undefined || vitValue === undefined
    ? null
    : resnetValue === vitValue
      ? null
      : lowerIsBetter
        ? resnetValue < vitValue ? 'resnet' : 'vit'
        : resnetValue > vitValue ? 'resnet' : 'vit'
  const winnerName = winner === 'resnet' ? 'ResNet-50' : winner === 'vit' ? 'ViT-Small/16' : null
  const difference = resnetValue === undefined || vitValue === undefined
    ? null
    : Math.abs(resnetValue - vitValue)
  const differenceText = difference === null ? ''
    : criterion === 'accuracy' || criterion === 'macro-f1' || criterion === 'grayscale'
      ? `${(difference * 100).toFixed(1)} poin persentase`
      : formatCriterion(difference, criterion)

  return (
    <section className="discussion-page" id="discussion" aria-labelledby="discussion-title">
      <div className="discussion-hero">
        <div className="eyebrow"><span className="eyebrow-line" /> MODEL REVIEW · FAIRFACE TEST SET</div>
        <h1 id="discussion-title">Dua model.<br /><span>Dua kompromi.</span></h1>
        <p>
          Telusuri perbandingan ResNet-50 dan ViT-Small/16 berdasarkan metrik eksperimen,
          lalu pilih kriteria yang ingin diprioritaskan.
        </p>
        <div className="discussion-hero-mark" aria-hidden="true"><BarChart3 size={28} /><span>01 / 02</span></div>
      </div>

      <div className="discussion-meta">
        <div><strong>750</strong><span>gambar pada test set</span></div>
        <div><strong>5</strong><span>kelas FairFace</span></div>
        <div><strong>2</strong><span>arsitektur dibandingkan</span></div>
        <p>Metrik tetap berasal dari evaluasi notebook; bukan dihitung dari gambar yang diunggah pengguna.</p>
      </div>

      <div className="model-discussion-tabs" role="tablist" aria-label="Bagian pembahasan model">
        {TABS.map((item) => (
          <button key={item.id} type="button" role="tab" aria-selected={tab === item.id}
            className={tab === item.id ? 'discussion-tab is-active' : 'discussion-tab'}
            onClick={() => setTab(item.id)}>
            {item.id === 'comparison' ? <BarChart3 size={15} />
              : item.id === 'tradeoffs' ? <Scale size={15} />
                : <BookOpen size={15} />}
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'comparison' && (
        <div className="discussion-content">
          <section className="panel criterion-panel">
            <div className="section-head">
              <div><h2>Pilih prioritas perbandingan</h2><p className="muted">Pemenang hanya berlaku untuk kriteria yang dipilih.</p></div>
              <Gauge size={19} className="discussion-section-icon" />
            </div>
            <div className="criterion-options" role="group" aria-label="Kriteria perbandingan">
              {CRITERIA.map((item) => (
                <button key={item.id} type="button" className={criterion === item.id ? 'criterion-chip selected' : 'criterion-chip'}
                  aria-pressed={criterion === item.id} onClick={() => setCriterion(item.id)}>
                  {item.label}
                </button>
              ))}
            </div>
            <MetricsVisualization
              rows={rows}
              maxValue={maxValue}
              lowerIsBetter={lowerIsBetter}
              formatValue={(value) => formatCriterion(value, criterion)}
              caption="Nilai berasal dari summary.json model. Benchmark latensi dicatat pada environment notebook."
            />
            <div className="winner-callout" role="status">
              <span className="winner-orbit" aria-hidden="true"><span /></span>
              <div>
                <strong>{winnerName ? `${winnerName} unggul pada kriteria ini` : 'Perbandingan belum tersedia'}</strong>
                <p>{winnerName && differenceText
                  ? `Selisih terukur: ${differenceText}. Ini tidak menjadikan model tersebut terbaik untuk semua tujuan.`
                  : 'Periksa ketersediaan metrik dari artefak model.'}</p>
              </div>
            </div>
          </section>
          <div className="discussion-side-note">
            <Timer size={17} />
            <p><strong>Catatan efisiensi</strong> Latensi yang ditampilkan adalah benchmark CPU di notebook, bukan jaminan kecepatan pada komputer pengguna.</p>
          </div>
        </div>
      )}

      {tab === 'tradeoffs' && (
        <div className="discussion-content">
          <div className="section-head">
            <div><h2>Kelebihan dan kompromi</h2><p className="muted">Ringkasan ini mengikuti angka eksperimen yang tersedia.</p></div>
          </div>
          <ComparisonCards resnet={resnet} vit={vit} />
          <div className="discussion-side-note">
            <Info size={17} />
            <p>Perbandingan ini bersifat dataset-spesifik. Test set berisi 750 gambar; jangan menggeneralisasi hasilnya sebagai kebenaran untuk individu atau populasi lain.</p>
          </div>
        </div>
      )}

      {tab === 'method' && (
        <div className="discussion-content method-grid">
          <article className="method-card">
            <span className="method-number">01</span><h2>Accuracy</h2>
            <p>Proporsi prediksi yang tepat dari seluruh sampel berlabel pada test set. Accuracy warna ViT lebih tinggi pada eksperimen ini, tetapi satu test set tidak membuktikan generalisasi universal.</p>
          </article>
          <article className="method-card">
            <span className="method-number">02</span><h2>Macro F1</h2>
            <p>F1 dihitung per kelas lalu dirata-ratakan tanpa membobot kelas berdasarkan jumlah sampel. Ini membantu membaca performa lintas kelas, bukan hanya total prediksi benar.</p>
          </article>
          <article className="method-card">
            <span className="method-number">03</span><h2>Grayscale</h2>
            <p>Uji pada versi grayscale menunjukkan perubahan saat informasi warna dihapus. Itu bukan bukti bahwa model hanya menggunakan warna kulit; pencahayaan dan latar juga berubah.</p>
          </article>
          <article className="method-card">
            <span className="method-number">04</span><h2>Skor per foto</h2>
            <p>Softmax pada dashboard adalah distribusi skor model untuk satu input. Ia berbeda dari accuracy test set dan tidak dikalibrasi sebagai peluang kebenaran identitas.</p>
          </article>
        </div>
      )}

      <div className="discussion-ethics">
        <Info size={18} />
        <p><strong>Batas interpretasi:</strong> kelas FairFace adalah label anotasi visual, bukan kategori genetika atau asal-usul. Gunakan dashboard hanya untuk pembelajaran metodologis, bukan untuk mengidentifikasi atau mengambil keputusan tentang seseorang.</p>
      </div>
    </section>
  )
}
