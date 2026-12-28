export const LABEL_DISPLAY: Record<string, string> = {
  east_asian: 'East Asian',
  southeast_asian: 'Southeast Asian',
  white: 'White',
  black: 'Black',
  indian: 'Indian',
}

export function labelName(label: string): string {
  return LABEL_DISPLAY[label] || label
}

export function pct(value: number | undefined, digits = 1): string {
  if (value === undefined || !Number.isFinite(value)) return '—'
  return (value * 100).toFixed(digits) + '%'
}

export function ms(value: number | undefined): string {
  if (value === undefined || !Number.isFinite(value)) return '—'
  return value.toFixed(1) + ' ms'
}

export function mb(value: number | undefined): string {
  if (value === undefined || !Number.isFinite(value)) return '—'
  return value.toFixed(2) + ' MB'
}

export function scoreBand(score: number): {
  tone: 'low' | 'medium' | 'dominant'
  label: string
} {
  if (score < 0.35) return { tone: 'low', label: 'belum dominan · panduan' }
  if (score < 0.6) return { tone: 'medium', label: 'sedang · panduan' }
  return { tone: 'dominant', label: 'lebih dominan · panduan' }
}

export function describeScore(score: number, label: string): string {
  const band = scoreBand(score)
  if (band.tone === 'low') {
    return 'Model belum menunjukkan satu label yang dominan (' + pct(score) +
      '); periksa distribusi skor seluruh kelas. Tingkat ini hanya panduan UI, bukan confidence terkalibrasi.'
  }
  return 'Model memberi skor tertinggi pada ' + labelName(label) + ' (' + pct(score) +
    '). Kategori skor hanya panduan UI, bukan confidence terkalibrasi atau penetapan identitas/asal-usul.'
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MiB'
}
