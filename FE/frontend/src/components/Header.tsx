import { Info, ShieldCheck } from 'lucide-react'

interface Props {
  status: 'loading' | 'connected' | 'offline'
  ready: boolean
  onAbout: () => void
}

const STATUS_LABEL = {
  loading: 'Loading',
  connected: 'Connected',
  offline: 'Offline',
}

export function Header({ status, ready, onAbout }: Props) {
  const detail = status === 'connected'
    ? (ready ? 'Kedua model siap' : 'Ada artefak model yang hilang')
    : status === 'loading'
      ? 'Memeriksa server'
      : 'Server sedang bangun; tunggu sekitar satu menit'

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="breadcrumb">
          <span>UAP / MACHINE LEARNING</span>
          <span className="breadcrumb-separator">/</span>
          <strong>FACE IMAGE INFERENCE</strong>
        </div>
        <div className="topbar-actions">
          <div className={`status-pill status-${status}`} role="status" aria-live="polite">
            <span className="status-dot" aria-hidden="true" />
            <div className="status-text">
              <strong>{STATUS_LABEL[status]}</strong>
              <span>{detail}</span>
            </div>
          </div>
          <span className="local-badge" title="Foto dikirim ke server backend untuk inferensi">
            <ShieldCheck size={15} /> SERVER INFERENCE
          </span>
          <button type="button" className="btn-ghost" onClick={onAbout}>
            <Info size={16} /> Tentang
          </button>
        </div>
      </div>
    </header>
  )
}
