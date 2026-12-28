import { AlertTriangle, GitCompareArrows, Info, Sparkles, XCircle } from 'lucide-react'
import type { Prediction, PredictionError, PredictionSuccess, ResultEntry } from '../types'
import { describeScore, labelName, ms, pct, scoreBand } from '../format'

interface Props {
  entries: ResultEntry[]
  busy: boolean
  onClearResults: () => void
}

function isSuccess(p: Prediction | undefined): p is PredictionSuccess {
  return !!p && p.status === 'success'
}

function ScoreBars({ prediction }: { prediction: PredictionSuccess }) {
  const sorted = [...prediction.scores].sort((a, b) => b.score - a.score)
  const band = scoreBand(prediction.top_score)
  return (
    <div className="prediction-body">
      <div className="prediction-headline">
        <div>
          <span className="tiny muted">Label skor tertinggi</span>
          <strong className="predicted-label">{labelName(prediction.predicted_label)}</strong>
        </div>
        <div className={'score-chip tone-' + band.tone}>
          <span>{pct(prediction.top_score)}</span>
          <small>{band.label}</small>
        </div>
      </div>
      <div className="score-bars" role="list" aria-label="Distribusi skor lima kelas">
        {sorted.map((item) => (
          <div key={item.label} className="score-row" role="listitem">
            <span className="score-label">{labelName(item.label)}</span>
            <div className="bar-track">
              <div className={'bar-fill' + (item.label === prediction.predicted_label ? ' top' : '')}
                style={{ width: Math.max(1, item.score * 100) + '%' }} />
            </div>
            <span className="score-value mono">{pct(item.score)}</span>
          </div>
        ))}
      </div>
      <p className="interpretation">{describeScore(prediction.top_score, prediction.predicted_label)}</p>
      <div className="prediction-foot">
        <span className="mono small">model: {prediction.model_id}</span>
        <span className="small muted">inferensi: {ms(prediction.inference_ms)}</span>
      </div>
    </div>
  )
}

function ErrorBox({ error }: { error: PredictionError['error'] }) {
  return (
    <div className="alert alert-error" role="alert">
      <XCircle size={16} />
      <div>
        <strong>{error.code}</strong>
        <p>{error.message}</p>
      </div>
    </div>
  )
}

export function ResultsPanel({ entries, busy, onClearResults }: Props) {
  return (
    <section className="panel results-panel" aria-labelledby="results-title">
      <div className="section-head">
        <div>
          <h2 id="results-title">Hasil analisis</h2>
          <p className="muted">Skor probabilitas relatif antar 5 label pada foto yang diproses</p>
        </div>
        {entries.length > 0 && (
          <button type="button" className="btn-link" onClick={onClearResults} disabled={busy}>
            <XCircle size={14} /> Hapus hasil
          </button>
        )}
      </div>

      <div className="disclaimer" role="note">
        <Info size={18} aria-hidden="true" />
        <div>
          <strong>Cara membaca hasil</strong>
          <p>
            Angka di bawah adalah keluaran model berupa skor untuk satu foto, <em>bukan</em> akurasi model,
            bukan probabilitas kebenaran identitas, dan bukan penetapan ras, etnis, kebangsaan, genetika,
            atau asal-usul seseorang. Anotasi kelas berasal dari dataset pelatihan yang berbatas dan dapat
            mencerminkan bias; gunakan hanya untuk eksplorasi edukatif.
          </p>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="empty-state">
          <Sparkles size={28} aria-hidden="true" />
          <h3>Belum ada hasil</h3>
          <p>Tambahkan gambar pada panel Uji gambar, pilih model, lalu klik “Analisis gambar”.</p>
        </div>
      ) : (
        <div className="results-list">
          {entries.map((entry) => {
            const single = entry.prediction
            const compare = entry.compare
            return (
              <article key={entry.itemId} className="result-card">
                <div className="result-card-head">
                  <span className="result-filename" title={entry.filename}>{entry.filename}</span>
                  <span className="tag tag-neutral">
                    {entry.mode === 'compare' ? 'Perbandingan' : entry.mode === 'resnet' ? 'CNN / ResNet-50' : 'ViT-Small/16'}
                  </span>
                </div>
                <div className="result-card-layout">
                  <img className="result-preview" src={entry.previewUrl} alt={'Pratinjau ' + entry.filename} loading="lazy" />
                  <div className="result-card-content">
                    {entry.mode === 'compare' && compare ? (
                      <div className="compare-wrap">
                        {compare.disagreement && (
                          <div className="alert alert-warn" role="status">
                            <GitCompareArrows size={16} /> {compare.disagreement_note || 'Kedua model memilih label teratas yang berbeda.'}
                          </div>
                        )}
                        <div className="compare-grid">
                          {(['resnet', 'vit'] as const).map((modelId) => {
                            const pred = compare.results[modelId]
                            return (
                              <div key={modelId} className="compare-card">
                                <h4>{modelId === 'resnet' ? 'CNN / ResNet-50' : 'ViT-Small/16'}</h4>
                                {isSuccess(pred) ? <ScoreBars prediction={pred} />
                                  : pred && pred.status === 'error' ? <ErrorBox error={pred.error} />
                                    : <span className="muted small">Tidak tersedia</span>}
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    ) : single ? (
                      isSuccess(single) ? <ScoreBars prediction={single} />
                        : <ErrorBox error={single.error} />
                    ) : (
                      <div className="alert alert-warn" role="status">
                        <AlertTriangle size={16} /> Hasil belum tersedia untuk gambar ini.
                      </div>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
