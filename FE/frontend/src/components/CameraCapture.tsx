import { useEffect, useRef, useState } from 'react'
import { Camera, CameraOff, RefreshCw, X } from 'lucide-react'

interface Props {
  onCapture: (blob: Blob, filename: string) => void
  disabled: boolean
}

export function CameraCapture({ onCapture, disabled }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const capturedUrlRef = useRef<string | null>(null)
  const [active, setActive] = useState(false)
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [captured, setCaptured] = useState<string | null>(null)

  function stopStream() {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setActive(false)
    setStarting(false)
  }

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    if (capturedUrlRef.current) URL.revokeObjectURL(capturedUrlRef.current)
  }, [])

  async function startCamera() {
    setError(null)
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Kamera tidak tersedia pada browser ini atau halaman bukan secure context (gunakan localhost/127.0.0.1).')
      return
    }
    setStarting(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } },
        audio: false,
      })
      streamRef.current = stream
      setActive(true)
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          void videoRef.current.play()
        }
      })
    } catch (err) {
      const name = err instanceof DOMException ? err.name : ''
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setError('Izin kamera ditolak. Anda tetap dapat memakai tab Unggah gambar.')
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setError('Tidak ada kamera yang ditemukan pada perangkat ini.')
      } else {
        setError('Kamera gagal diaktifkan: ' + (err instanceof Error ? err.message : 'kesalahan tidak diketahui'))
      }
      stopStream()
    }
  }

  function takePhoto() {
    const video = videoRef.current
    if (!video || !video.videoWidth || !video.videoHeight) {
      setError('Video belum siap. Coba beberapa saat lagi.')
      return
    }
    const size = Math.min(video.videoWidth, video.videoHeight)
    const sx = (video.videoWidth - size) / 2
    const sy = (video.videoHeight - size) / 2
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(video, sx, sy, size, size, 0, 0, size, size)
    canvas.toBlob((blob) => {
      if (!blob) {
        setError('Gagal membuat foto dari kamera.')
        return
      }
      const name = 'kamera_' + new Date().toISOString().replace(/[:.]/g, '-') + '.jpg'
      if (capturedUrlRef.current) URL.revokeObjectURL(capturedUrlRef.current)
      const previewUrl = URL.createObjectURL(blob)
      capturedUrlRef.current = previewUrl
      setCaptured(previewUrl)
      setError(null)
      onCapture(blob, name)
    }, 'image/jpeg', 0.92)
  }

  function clearCaptured() {
    if (capturedUrlRef.current) URL.revokeObjectURL(capturedUrlRef.current)
    capturedUrlRef.current = null
    setCaptured(null)
  }

  function closeCamera() {
    clearCaptured()
    stopStream()
    setError(null)
  }

  return (
    <div className="camera-panel">
      {!active ? (
        <div className="camera-idle">
          <Camera size={32} aria-hidden="true" />
          <h3>Aktifkan kamera saat siap</h3>
          <p>Kamera hanya menyala setelah Anda menekan tombol di bawah. Tidak ada auto-capture atau penyimpanan otomatis.</p>
          <button type="button" className="btn-primary" onClick={startCamera} disabled={starting || disabled}>
            <Camera size={16} /> {starting ? 'Meminta izin…' : 'Aktifkan kamera'}
          </button>
        </div>
      ) : (
        <div className="camera-live">
          <video ref={videoRef} playsInline muted autoPlay className="camera-video" aria-label="Pratinjau kamera langsung" />
          <div className="camera-controls">
            <button type="button" className="btn-primary" onClick={takePhoto} disabled={disabled}>
              <Camera size={16} /> Ambil foto
            </button>
            <button type="button" className="btn-ghost" onClick={closeCamera}>
              <CameraOff size={16} /> Matikan kamera
            </button>
          </div>
          <p className="small muted">Kamera aktif. Klik “Ambil foto” untuk meninjau hasil sebelum dianalisis.</p>
        </div>
      )}
      {captured && (
        <div className="captured-preview">
          <img src={captured} alt="Pratinjau foto hasil tangkapan" />
          <div>
            <strong>Foto ditambahkan ke antrean</strong>
            <p className="small muted">Tinjau di gallery antrean, lalu pilih model dan jalankan analisis.</p>
            <button type="button" className="btn-link" onClick={clearCaptured}>
              <X size={14} /> Sembunyikan pratinjau
            </button>
          </div>
        </div>
      )}
      {error && (
        <div className="alert alert-warn" role="alert">
          <RefreshCw size={16} /> {error}
        </div>
      )}
    </div>
  )
}
