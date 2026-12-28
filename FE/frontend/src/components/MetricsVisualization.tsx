import type { ModelId } from '../types'

export interface MetricBarRow {
  label: string
  resnet?: number
  vit?: number
}

interface Props {
  rows: MetricBarRow[]
  maxValue?: number
  formatValue: (value: number) => string
  lowerIsBetter?: boolean
  caption?: string
}

export function MetricsVisualization({
  rows,
  maxValue = 1,
  formatValue,
  lowerIsBetter = false,
  caption,
}: Props) {
  const modelNames: Record<ModelId, string> = { resnet: 'ResNet', vit: 'ViT' }

  return (
    <figure className="metric-visualization">
      <figcaption className="metric-visualization-head">
        <div>
          <strong>Perbandingan visual</strong>
          {caption && <p>{caption}</p>}
        </div>
        <div className="metric-legend" aria-label="Legenda model">
          <span><i className="legend-dot legend-resnet" /> ResNet</span>
          <span><i className="legend-dot legend-vit" /> ViT</span>
        </div>
      </figcaption>
      <div className="metric-visualization-rows">
        {rows.map((row) => (
          <div className="metric-visualization-row" key={row.label}>
            <strong className="metric-visualization-label">{row.label}</strong>
            <div className="metric-visualization-bars">
              {(['resnet', 'vit'] as const).map((modelId) => {
                const value = row[modelId]
                const width = value === undefined || maxValue <= 0
                  ? 0
                  : Math.max(0, Math.min(100, (value / maxValue) * 100))
                return (
                  <div className="metric-bar-line" key={modelId}>
                    <span className="metric-bar-model">{modelNames[modelId]}</span>
                    <div className="metric-bar-track" role="img"
                      aria-label={`${modelNames[modelId]} ${row.label}: ${value === undefined ? 'data tidak tersedia' : formatValue(value)}`}>
                      <span className={`metric-bar-fill fill-${modelId}`}
                        style={{ width: `${width}%` }} />
                    </div>
                    <strong className="metric-bar-value">
                      {value === undefined ? '—' : formatValue(value)}
                    </strong>
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="metric-chart-scale">
        <span>0</span>
        <span>{formatValue(maxValue)}</span>
      </div>
      <p className="metric-chart-direction">
        {lowerIsBetter ? 'Nilai lebih rendah berarti lebih kecil/cepat untuk metrik ini.' : 'Panjang batang menunjukkan nilai relatif pada skala yang sama.'}
      </p>
    </figure>
  )
}
