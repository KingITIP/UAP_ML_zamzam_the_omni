import { useRef, useState } from 'react'
import {
  Camera,
  FolderUp,
  ImagePlus,
  Loader2,
  Play,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import type { HealthResponse, QueueItem, Selection } from '../types'
import { formatBytes } from '../format'
import { CameraCapture } from './CameraCapture'

interface Props {
  limits: HealthResponse['limits'] | null
  ready: boolean
  online: boolean
  queue: QueueItem[]
  selection: Selection
  busy: boolean
  progress: { done: number; total: number } | null
  onSelection: (selection: Selection) => void
  onAddFiles: (files: File[]) => void
  onRemove: (id: string) => void
  onClear: () => void
  onRun: () => void
  onCancel: () => void
}

const MODELS: { id: Selection; title: string; subtitle: string }[] = [
  { id: 'resnet', title: 'CNN / ResNet-50', subtitle: 'Residual convolution network' },
  { id: 'vit', title: 'ViT-Small/16', subtitle: 'Vision Transformer' },
  { id: 'compare', title: 'Bandingkan keduanya', subtitle: 'ResNet + ViT pada foto yang sama' },
]

export function InputPanel({
  limits,
  ready,
  online,
  queue,
  selection,
  busy,
  progress,
  onSelection,
  onAddFiles,
  onRemove,
  onClear,
  onRun,
  onCancel,
}: Props) {
  const [tab, setTab] = useState<'upload' | 'camera'>('upload')
  const [dragging, setDragging] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const allowed = limits?.allowed_extensions || ['.jpg', '.jpeg', '.png', '.webp', '.bmp']
  const maxBytes = limits?.max_file_bytes || 10 * 1024 * 1024
  const maxFiles = limits?.max_files || 20
  const totalBytes = queue.reduce((sum, item) => sum + item.file.size, 0)
  const maxTotal = limits?.max_total_bytes || 100 * 1024 * 1024

  function validateAndAdd(files: File[]) {
    const accepted: File[] = []
    const rejected: string[] = []
    let count = queue.length
    let total = totalBytes
    for (const file of files) {
      const ext = '.' + (file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase() : '')
      if (!allowed.includes(ext)) {
        rejected.push(file.name + ' (format tidak didukung)')
      } else if (file.size === 0) {
        rejected.push(file.name + '(kosong)')
      } else if (file.size > maxBytes) {
        rejected.push(file.name + ' (' + formatBytes(file.size) + ' > 10 MiB)')
      } else if (count >= maxFiles) {
        rejected.push(file.name + ' (antrean penuh, maks. ' + maxFiles + ')')
      } else if (total + file.size > maxTotal) {
        rejected.push(file.name + ' (total antrean > 100 MiB)')
      } else {
        accepted.push(file)
        count += 1
        total += file.size
      }
    }
    if (accepted.length) onAddFiles(accepted)
    setNotice(rejected.length ? 'Ditolak: ' + rejected.join(', ') : null)
  }

  function handleCameraCapture(blob: Blob, filename: string) {
    validateAndAdd([new File([blob], filename, { type: blob.type || 'image/jpeg' })])
  }

  return (
    <section className="panel input-panel" aria-labelledby="input-title">
      <div className="section-head">
        <div>
          <h2 id="input-title">Uji gambar</h2>
          <p className="muted">Foto dikirim ke server untuk diproses dan tidak disimpan permanen oleh aplikasi.</p>
        </div>
        <div className="tabs" role="tablist" aria-label="Sumber gambar">
          <button type="button" role="tab" aria-selected={tab === 'upload'}
            className={tab === 'upload' ? 'tab active' : 'tab'}
            onClick={() => setTab('upload')} disabled={busy}>
            <FolderUp size={15} /> Upload gambar
          </button>
          <button type="button" role="tab" aria-selected={tab === 'camera'}
            className={tab === 'camera' ? 'tab active' : 'tab'}
            onClick={() => setTab('camera')} disabled={busy}>
            <Camera size={15} /> Kamera
          </button>
        </div>
      </div>

      {tab === 'upload' ? (
        <div
          className={'dropzone' + (dragging ? ' dragging' : '')}
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            if (!busy) validateAndAdd(Array.from(e.dataTransfer.files))
          }}
        >
          <div className="dropzone-icon"><Upload size={26} /></div>
          <h3>Tarik &amp; lepas gambar di sini</h3>
          <p>Atau pilih beberapa file sekaligus · JPG, PNG, WEBP, BMP · maks. 10 MiB/file · maks. {maxFiles} gambar</p>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={allowed.join(',')}
            className="sr-only"
            onChange={(e) => {
              if (e.target.files) validateAndAdd(Array.from(e.target.files))
              e.target.value = ''
            }}
          />
          <button type="button" className="btn-secondary" disabled={busy}
            onClick={() => inputRef.current?.click()}>
            <ImagePlus size={16} /> Pilih file
          </button>
        </div>
      ) : (
        <CameraCapture onCapture={handleCameraCapture} disabled={busy} />
      )}

      {notice && (
        <div className="alert alert-warn" role="alert"><X size={15} /> {notice}</div>
      )}

      {queue.length > 0 && (
        <div className="queue-block">
          <div className="queue-head">
            <strong>Antrean ({queue.length}/{maxFiles})</strong>
            <span className="muted small">{formatBytes(totalBytes)} / 100 MiB</span>
            <button type="button" className="btn-link danger" onClick={onClear} disabled={busy}>
              <Trash2 size={14} /> Kosongkan
            </button>
          </div>
          <ul className="queue-grid">
            {queue.map((item) => (
              <li key={item.id} className="queue-item">
                <img src={item.previewUrl} alt={item.file.name} />
                <div className="queue-meta">
                  <span className="queue-name" title={item.file.name}>{item.file.name}</span>
                  <span className="small muted">{formatBytes(item.file.size)}</span>
                </div>
                <button type="button" className="icon-btn" aria-label={'Hapus ' + item.file.name}
                  onClick={() => onRemove(item.id)} disabled={busy}>
                  <X size={14} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="run-block">
        <fieldset className="model-selector" disabled={busy}>
          <legend>Pilih model</legend>
          <div className="model-options">
            {MODELS.map((option) => (
              <label key={option.id}
                className={'model-option' + (selection === option.id ? ' selected' : '')}>
                <input type="radio" name="model" value={option.id}
                  checked={selection === option.id}
                  onChange={() => onSelection(option.id)} />
                <span><strong>{option.title}</strong><small>{option.subtitle}</small></span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="run-actions">
          {busy ? (
            <button type="button" className="btn-secondary" onClick={onCancel}>
              <Square size={15} /> Batalkan
            </button>
          ) : (
            <button type="button" className="btn-primary run-btn"
              disabled={!online || !ready || queue.length === 0}
              onClick={onRun}>
              <Play size={16} /> Analisis gambar ({queue.length})
            </button>
          )}
          {busy && progress && (
            <span className="progress-text"><Loader2 size={15} className="spin" /> Memproses {progress.done}/{progress.total}…</span>
          )}
          {!online && <span className="muted small">Server sedang bangun, tunggu sekitar satu menit. Coba ulang otomatis setiap 10 detik.</span>}
          {online && !ready && <span className="muted small">Sebagian artefak model belum tersedia; cek health backend.</span>}
        </div>
      </div>
    </section>
  )
}
