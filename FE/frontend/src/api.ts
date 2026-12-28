import type {
  CompareResult,
  HealthResponse,
  MetricsResponse,
  ModelDescriptor,
  ModelId,
  Prediction,
} from './types'

const API_BASE = (import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000').replace(/\/$/, '')

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(API_BASE + path, init)
  } catch {
    throw new Error(
      'Server sedang bangun atau belum terhubung. Tunggu sekitar satu menit; aplikasi akan mencoba kembali.',
    )
  }
  if (!response.ok) {
    let detail = 'HTTP ' + response.status
    try {
      const body = await response.json()
      if (typeof body.detail === 'string') detail = body.detail
      else if (Array.isArray(body.detail) && body.detail.length > 0) {
        detail = body.detail.map((d: { msg?: string }) => d.msg || 'validasi gagal').join('; ')
      }
    } catch {
      const text = await response.text()
      if (text) detail = text.slice(0, 200)
    }
    throw new Error(detail)
  }
  return (await response.json()) as T
}

export function fetchHealth(signal?: AbortSignal): Promise<HealthResponse> {
  return request<HealthResponse>('/api/health', { signal })
}

export function fetchModels(): Promise<{ models: ModelDescriptor[] }> {
  return request<{ models: ModelDescriptor[] }>('/api/models')
}

export function fetchMetrics(modelId: ModelId): Promise<MetricsResponse> {
  return request<MetricsResponse>('/api/models/' + modelId + '/metrics')
}

export function predictBatch(
  modelId: ModelId,
  files: File[],
  signal?: AbortSignal,
): Promise<{ model_id: ModelId; count: number; results: Prediction[] }> {
  const body = new FormData()
  files.forEach((file) => body.append('files', file))
  return request('/api/predict/' + modelId + '/batch', {
    method: 'POST',
    body,
    signal,
  })
}

export function predictOne(
  modelId: ModelId,
  file: File,
  signal?: AbortSignal,
): Promise<Prediction> {
  const body = new FormData()
  body.append('file', file)
  return request('/api/predict/' + modelId, {
    method: 'POST',
    body,
    signal,
  })
}

export function predictCompare(file: File, signal?: AbortSignal): Promise<CompareResult> {
  const body = new FormData()
  body.append('file', file)
  return request('/api/predict/compare', {
    method: 'POST',
    body,
    signal,
  })
}

export function assetUrl(path: string | null): string | null {
  if (!path) return null
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  return API_BASE + path
}
