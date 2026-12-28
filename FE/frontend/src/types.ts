export type ModelId = 'resnet' | 'vit'
export type Selection = ModelId | 'compare'
export type QueueStatus = 'queued' | 'processing' | 'success' | 'error'

export interface ScoreItem {
  label: string
  score: number
}

export interface ApiErrorInfo {
  code: string
  message: string
}

export interface PredictionSuccess {
  filename: string
  model_id: ModelId
  predicted_label: string
  top_score: number
  confidence_score: number
  scores: ScoreItem[]
  inference_ms: number
  status: 'success'
  score_note: string
}

export interface PredictionError {
  filename: string
  model_id: string
  status: 'error'
  error: ApiErrorInfo
}

export type Prediction = PredictionSuccess | PredictionError

export interface CompareResult {
  filename: string
  status: 'success' | 'partial' | 'error'
  results: Partial<Record<ModelId, Prediction>>
  disagreement: boolean | null
  disagreement_note: string | null
  error?: ApiErrorInfo
}

export interface ModelStatus {
  available: boolean
  loaded: boolean
  missing: string[]
  error?: string | null
}

export interface HealthResponse {
  status: string
  ready: boolean
  backend: string
  runtime: string
  models: Record<ModelId, ModelStatus>
  limits: {
    max_files: number
    max_file_bytes: number
    max_total_bytes: number
    allowed_extensions: string[]
  }
  note: string
}

export interface ModelDescriptor {
  id: ModelId
  name: string
  family: string
  identifier: string
  description: string
  labels: string[]
  input: { name: string; dtype: string; shape: number[]; order: string }
  output: { name: string; shape: number[] }
  normalization: { mean: number[]; std: number[] }
  dataset: string | null
  status: ModelStatus
}

export interface MetricsSummary {
  model: string
  best_val_f1?: number
  train_minutes?: number
  warna: { accuracy: number; macro_f1: number; acc_male: number; acc_female: number }
  grayscale: { accuracy: number; macro_f1: number; acc_male: number; acc_female: number }
  onnx_mb: number
  latency_cpu_ms: number
  params: number
}

export interface ReportRow {
  label?: string
  precision: number
  recall: number
  f1_score: number
  support: number
}

export interface ClassificationReport {
  per_class: ReportRow[]
  totals: Record<string, ReportRow>
}

export interface HistoryRow {
  phase: number
  epoch: number
  train_loss: number
  val_f1: number
}

export interface MetricsResponse {
  model_id: ModelId
  name: string
  family: string
  identifier: string
  summary: MetricsSummary
  report_warna: ClassificationReport
  report_grayscale: ClassificationReport
  history: HistoryRow[]
  assets: {
    confusion: string | null
    training_curves: string | null
    gradcam: string[]
  }
  source_note: string
  latency_note: string
}

export interface QueueItem {
  id: string
  file: File
  previewUrl: string
  status: QueueStatus
  error?: string
}

export interface ResultEntry {
  itemId: string
  filename: string
  previewUrl: string
  mode: Selection
  prediction?: Prediction
  compare?: CompareResult
}
