import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertCircle, BarChart3, BookOpen, LayoutDashboard, ScanLine, X } from 'lucide-react'
import { fetchHealth, fetchMetrics, fetchModels, predictCompare, predictOne } from './api'
import type {
  HealthResponse,
  MetricsResponse,
  ModelDescriptor,
  ModelId,
  CompareResult,
  QueueItem,
  ResultEntry,
  Selection,
} from './types'
import { Header } from './components/Header'
import { Guide } from './components/Guide'
import { OverviewStats } from './components/OverviewStats'
import { InputPanel } from './components/InputPanel'
import { ResultsPanel } from './components/ResultsPanel'
import { AdvancedPanel } from './components/AdvancedPanel'
import { AboutDialog } from './components/AboutDialog'
import { PlanetaryVisual } from './components/PlanetaryVisual'
import { ModelDiscussion } from './components/ModelDiscussion'

type ConnStatus = 'loading' | 'connected' | 'offline'
type SectionId = 'overview' | 'inference' | 'advanced' | 'discussion'

const navigation: { id: SectionId; label: string; short: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Ringkasan', short: 'OV', icon: LayoutDashboard },
  { id: 'inference', label: 'Ruang inferensi', short: '01', icon: ScanLine },
  { id: 'advanced', label: 'Analisis model', short: '02', icon: BarChart3 },
  { id: 'discussion', label: 'Pembahasan', short: '03', icon: BookOpen },
]

export default function App() {
  const [connStatus, setConnStatus] = useState<ConnStatus>('loading')
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [models, setModels] = useState<ModelDescriptor[]>([])
  const [metrics, setMetrics] = useState<Partial<Record<ModelId, MetricsResponse>>>({})
  const [queue, setQueue] = useState<QueueItem[]>([])
  const [selection, setSelection] = useState<Selection>('compare')
  const [results, setResults] = useState<ResultEntry[]>([])
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [runError, setRunError] = useState<string | null>(null)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [activeSection, setActiveSection] = useState<SectionId>('overview')
  const abortRef = useRef<AbortController | null>(null)
  const previewUrls = useRef(new Set<string>())

  const loadBackend = useCallback(async (quiet = false) => {
    try {
      const h = await fetchHealth()
      setHealth(h)
      setConnStatus('connected')
      if (!quiet) {
        const [m, resnet, vit] = await Promise.all([
          fetchModels().catch(() => ({ models: [] })),
          fetchMetrics('resnet').catch(() => null),
          fetchMetrics('vit').catch(() => null),
        ])
        setModels(m.models)
        setMetrics({ resnet: resnet || undefined, vit: vit || undefined })
      }
    } catch {
      setConnStatus('offline')
      setHealth(null)
    }
  }, [])

  useEffect(() => {
    void loadBackend()
    const timer = window.setInterval(() => void loadBackend(true), 10000)
    return () => window.clearInterval(timer)
  }, [loadBackend])

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      const current = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
      if (current && navigation.some((item) => item.id === current.target.id)) {
        setActiveSection(current.target.id as SectionId)
      }
    }, { rootMargin: '-18% 0px -64% 0px' })
    navigation.forEach((item) => {
      const section = document.getElementById(item.id)
      if (section) observer.observe(section)
    })
    return () => observer.disconnect()
  }, [])

  useEffect(() => () => {
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url))
    previewUrls.current.clear()
  }, [])

  function addFiles(files: File[]) {
    const items: QueueItem[] = files.map((file) => {
      const previewUrl = URL.createObjectURL(file)
      previewUrls.current.add(previewUrl)
      return { id: crypto.randomUUID(), file, previewUrl, status: 'queued' }
    })
    setQueue((prev) => [...prev, ...items])
    setRunError(null)
  }

  function removeItem(id: string) {
    setQueue((prev) => {
      const target = prev.find((item) => item.id === id)
      if (target) {
        URL.revokeObjectURL(target.previewUrl)
        previewUrls.current.delete(target.previewUrl)
      }
      return prev.filter((item) => item.id !== id)
    })
    setResults((prev) => prev.filter((entry) => entry.itemId !== id))
  }

  function clearQueue() {
    queue.forEach((item) => {
      URL.revokeObjectURL(item.previewUrl)
      previewUrls.current.delete(item.previewUrl)
    })
    setQueue([])
    setResults([])
    setRunError(null)
  }

  function clearResults() {
    setResults([])
    setRunError(null)
  }

  function cancelRun() {
    abortRef.current?.abort()
  }

  async function runAnalysis() {
    if (busy || queue.length === 0) return
    const snapshot = queue
    const controller = new AbortController()
    abortRef.current = controller
    setBusy(true)
    setRunError(null)
    setResults([])
    setProgress({ done: 0, total: snapshot.length })

    function setStatus(ids: string[], status: QueueItem['status'], error?: string) {
      const map = new Set(ids)
      setQueue((prev) => prev.map((item) =>
        map.has(item.id) ? { ...item, status, error } : item))
    }

    try {
      if (selection === 'compare') {
        const collected: ResultEntry[] = []
        for (let i = 0; i < snapshot.length; i++) {
          if (controller.signal.aborted) throw new DOMException('Aborted', 'AbortError')
          const item = snapshot[i]
          setStatus([item.id], 'processing')
          let compare: CompareResult
          try {
            compare = await predictCompare(item.file, controller.signal)
          } catch (err) {
            if (controller.signal.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
              throw err
            }
            compare = {
              filename: item.file.name,
              status: 'error',
              results: {},
              disagreement: null,
              disagreement_note: null,
              error: {
                code: 'request_error',
                message: err instanceof Error ? err.message : 'Kesalahan tidak diketahui',
              },
            }
          }
          collected.push({
            itemId: item.id,
            filename: item.file.name,
            previewUrl: item.previewUrl,
            mode: 'compare',
            compare,
          })
          setResults([...collected])
          setStatus([item.id], compare.status === 'success' ? 'success' : 'error',
            compare.status === 'success' ? undefined : compare.error?.message || 'Satu atau lebih model gagal.')
          setProgress({ done: i + 1, total: snapshot.length })
        }
      } else {
        const collected: ResultEntry[] = []
        for (let i = 0; i < snapshot.length; i++) {
          if (controller.signal.aborted) throw new DOMException('Aborted', 'AbortError')
          const item = snapshot[i]
          setStatus([item.id], 'processing')
          try {
            const prediction = await predictOne(selection, item.file, controller.signal)
            collected.push({
              itemId: item.id,
              filename: prediction.filename || item.file.name,
              previewUrl: item.previewUrl,
              mode: selection,
              prediction,
            })
            setStatus(
              [item.id],
              prediction.status === 'success' ? 'success' : 'error',
              prediction.status === 'error' ? prediction.error.message : undefined,
            )
          } catch (err) {
            if (controller.signal.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
              throw err
            }
            const message = err instanceof Error ? err.message : 'Kesalahan tidak diketahui'
            collected.push({
              itemId: item.id,
              filename: item.file.name,
              previewUrl: item.previewUrl,
              mode: selection,
              prediction: {
                filename: item.file.name,
                model_id: selection,
                status: 'error',
                error: { code: 'request_error', message },
              },
            })
            setStatus([item.id], 'error', message)
          }
          setResults([...collected])
          setProgress({ done: i + 1, total: snapshot.length })
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setRunError('Analisis dibatalkan. Gambar masih ada di antrean.')
        setQueue((prev) => prev.map((item) => item.status === 'processing'
          ? { ...item, status: 'queued', error: undefined }
          : item))
      } else {
        const message = err instanceof Error ? err.message : 'Kesalahan tidak diketahui'
        setRunError(message)
        setStatus(snapshot.map((item) => item.id), 'error', message)
      }
    } finally {
      abortRef.current = null
      setBusy(false)
      setProgress(null)
      void loadBackend(true)
    }
  }

  const ready = !!health?.ready
  function navigateToSection(id: SectionId) {
    setActiveSection(id)
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    document.getElementById(id)?.scrollIntoView({ behavior, block: 'start' })
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button className="brand-lockup" type="button" onClick={() => navigateToSection('overview')}
          aria-label="Kembali ke ringkasan">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 40 40" fill="none">
              <circle cx="20" cy="20" r="7" className="brand-planet" />
              <ellipse cx="20" cy="20" rx="17" ry="7" className="brand-orbit" />
              <circle cx="33" cy="15" r="2" className="brand-moon" />
            </svg>
          </span>
          <span><strong>ORBIT / UAP</strong><small>FACE MODEL LAB</small></span>
        </button>
        <div className="sidebar-caption">WORKSPACE</div>
        <nav className="side-nav" aria-label="Navigasi dashboard">
          {navigation.map((item) => {
            const Icon = item.icon
            return (
              <button key={item.id} className={'nav-item' + (activeSection === item.id ? ' is-active' : '')}
                type="button" onClick={() => navigateToSection(item.id)}
                aria-current={activeSection === item.id ? 'page' : undefined}>
                <span className="nav-index">{item.short}</span>
                <Icon size={16} aria-hidden="true" />
                <span>{item.label}</span>
                {activeSection === item.id && <span className="nav-indicator" />}
              </button>
            )
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-caption">SERVER RUNTIME</div>
          <div className="runtime-card">
            <span className={'status-dot ' + (connStatus === 'connected' && ready ? 'is-online' : '')} />
            <div>
              <strong>{connStatus === 'connected' && ready ? 'Inference ready' : connStatus === 'offline' ? 'Backend offline' : 'Checking models'}</strong>
              <small>FastAPI · ONNX Runtime CPU</small>
            </div>
          </div>
          <p className="sidebar-footnote">UAP · MACHINE LEARNING</p>
        </div>
      </aside>
      <div className="app-main">
        <Header status={connStatus} ready={ready} onAbout={() => setAboutOpen(true)} />
        <main className="main-content">
          <section className="hero-panel" id="overview">
            <div className="hero-copy">
              <div className="eyebrow"><span className="eyebrow-line" /> UAP · ONLINE INFERENCE STATION</div>
              <h1>Jelajahi<br />ruang <span>inferensi.</span></h1>
              <p>
                Bandingkan CNN ResNet-50 dan Vision Transformer pada citra yang sama.
                Foto dikirim ke server untuk diproses; skor adalah keluaran edukatif, bukan penilaian identitas seseorang.
              </p>
              <button className="primary-button" type="button" onClick={() => navigateToSection('inference')}>
                Buka ruang uji <span aria-hidden="true">↗</span>
              </button>
              <div className="hero-footnote"><span>01 — 02</span><span>DUA MODEL · SATU WORKSPACE</span></div>
            </div>
            <PlanetaryVisual />
            <div className="hero-status">
              <span className={'status-dot ' + (connStatus === 'connected' && ready ? 'is-online' : '')} />
              <span>{connStatus === 'connected' && ready ? 'SERVER INFERENCE READY' : connStatus === 'offline' ? 'SERVER BANGUN · TUNGGU ±1 MENIT' : 'MEMERIKSA MODEL'}</span>
            </div>
          </section>

          {runError && (
            <div className="alert alert-error run-error" role="alert">
              <AlertCircle size={17} />
              <span>{runError}</span>
              <button type="button" className="icon-btn" aria-label="Tutup pesan" onClick={() => setRunError(null)}>
                <X size={15} />
              </button>
            </div>
          )}

          <Guide />
          <OverviewStats models={models} metrics={metrics} />

          <div className="workspace-grid" id="inference">
            <InputPanel
              limits={health?.limits || null}
              ready={ready}
              online={connStatus === 'connected'}
              queue={queue}
              selection={selection}
              busy={busy}
              progress={progress}
              onSelection={setSelection}
              onAddFiles={addFiles}
              onRemove={removeItem}
              onClear={clearQueue}
              onRun={runAnalysis}
              onCancel={cancelRun}
            />
            <ResultsPanel entries={results} busy={busy} onClearResults={clearResults} />
          </div>

          <div id="advanced" className="advanced-anchor">
            <AdvancedPanel metrics={metrics} models={models} />
          </div>
          <ModelDiscussion metrics={metrics} />
        </main>
        <footer className="footer">
          <span>ORBIT / UAP — ONLINE INFERENCE WORKSPACE</span>
          <span>FAIRFACE · RESNET-50 · VIT-SMALL/16</span>
        </footer>
      </div>
      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </div>
  )
}
