import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type MutableRefObject,
  type PointerEvent,
} from 'react'
import {
  ENABLE_STATIC_HISS,
  STATIC_HISS_GAIN,
  clampFrequency,
  DEFAULT_FREQUENCY,
  getStationAt,
  normalizedFromFrequency,
  frequencyFromKnobNormalized,
  roundFrequency,
  STEP,
  type RadioStation,
} from './config/radioStations'
import { StickerRadioLogo } from './StickerRadioLogo'
import { GAME_TITLE } from './config/gameTitle'
import './App.css'

const LABEL_NO_SIGNAL = 'Žiadny signál'
const LABEL_AUDIO_UNAVAILABLE = 'Žiadny signál — zvuk nie je dostupný'
const LABEL_LOCKED_FALLBACK = 'Signál zachytený'

function formatFrequencyFm(freq: number): string {
  return `${roundFrequency(freq).toFixed(1)} FM`
}

async function safePlay(media: HTMLAudioElement): Promise<boolean> {
  try {
    await media.play()
    return true
  } catch {
    return false
  }
}

function stopNoiseNodes(
  ref: MutableRefObject<{
    source: AudioBufferSourceNode | null
    gain: GainNode | null
  }>
) {
  const { source, gain } = ref.current
  try {
    source?.stop()
  } catch {
    /* už zastavené */
  }
  source?.disconnect()
  gain?.disconnect()
  ref.current = { source: null, gain: null }
}

export default function App() {
  const displayId = useId()
  const statusId = useId()
  const gameTitleId = useId()

  const [frequency, setFrequency] = useState(() =>
    clampFrequency(DEFAULT_FREQUENCY)
  )
  const [hadUserGesture, setHadUserGesture] = useState(false)
  const [autoplayBlocked, setAutoplayBlocked] = useState(false)
  const [stationLine, setStationLine] = useState(LABEL_NO_SIGNAL)
  const [audioFailed, setAudioFailed] = useState(false)
  const [displayPulse, setDisplayPulse] = useState(false)
  const [isDraggingKnob, setIsDraggingKnob] = useState(false)

  const audioRef = useRef<HTMLAudioElement>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)

  const hissNodesRef = useRef<{
    source: AudioBufferSourceNode | null
    gain: GainNode | null
  }>({ source: null, gain: null })

  const draggingKnobPointerId = useRef<number | null>(null)
  const knobBoxRef = useRef<HTMLDivElement>(null)

  const station: RadioStation | undefined = getStationAt(frequency)
  const locked = Boolean(station)
  const isLockedOnClass = locked ? 'is-locked-on' : ''

  useEffect(() => {
    setDisplayPulse(true)
    const t = window.setTimeout(() => setDisplayPulse(false), 200)
    return () => window.clearTimeout(t)
  }, [frequency])

  useEffect(() => {
    let cancelled = false

    async function startStaticHiss() {
      if (!ENABLE_STATIC_HISS || cancelled) return
      stopNoiseNodes(hissNodesRef)

      const ctx =
        audioCtxRef.current ??
        new AudioContext({ latencyHint: 'interactive' })
      audioCtxRef.current = ctx
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {})
      }

      const seconds = 2
      const bufferSize = Math.floor(ctx.sampleRate * seconds)
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
      const data = noiseBuffer.getChannelData(0)
      for (let i = 0; i < bufferSize; i += 1) {
        data[i] = Math.random() * 2 - 1
      }

      const src = ctx.createBufferSource()
      src.buffer = noiseBuffer
      src.loop = true
      const gain = ctx.createGain()
      gain.gain.value = STATIC_HISS_GAIN
      src.connect(gain)
      gain.connect(ctx.destination)
      src.start()

      hissNodesRef.current = { source: src, gain }
    }

    async function syncAudioWithDial() {
      const el = audioRef.current
      if (!el) return

      stopNoiseNodes(hissNodesRef)
      el.onerror = null
      el.pause()
      el.currentTime = 0

      const st = getStationAt(frequency)

      if (!st) {
        try {
          el.removeAttribute('src')
        } catch {
          el.src = ''
        }
        el.load()
        if (!cancelled) {
          setStationLine(LABEL_NO_SIGNAL)
          setAudioFailed(false)
        }
        setAutoplayBlocked(false)

        if (hadUserGesture && ENABLE_STATIC_HISS) {
          await startStaticHiss()
        }
        return
      }

      const statusText =
        st.successMessage ??
        st.title ??
        LABEL_LOCKED_FALLBACK

      if (!cancelled) {
        setStationLine(statusText)
        setAudioFailed(false)
      }

      el.onerror = () => {
        if (!cancelled) {
          setAudioFailed(true)
          setStationLine(LABEL_AUDIO_UNAVAILABLE)
        }
      }

      try {
        el.src = st.audioSrc
      } catch {
        if (!cancelled) {
          setAudioFailed(true)
          setStationLine(LABEL_AUDIO_UNAVAILABLE)
        }
        return
      }
      el.load()

      if (!hadUserGesture) {
        setAutoplayBlocked(false)
        return
      }

      const played = await safePlay(el)
      if (cancelled) return

      if (!played || el.paused) {
        setAutoplayBlocked(true)
      } else {
        setAutoplayBlocked(false)
      }
    }

    syncAudioWithDial()

    return () => {
      cancelled = true
      stopNoiseNodes(hissNodesRef)
    }
  }, [frequency, hadUserGesture])

  useEffect(
    () => () => {
      stopNoiseNodes(hissNodesRef)
      audioCtxRef.current?.close().catch(() => {})
    },
    []
  )

  const markGesture = useCallback(() => {
    setHadUserGesture(true)
  }, [])

  const adjustFrequency = useCallback(
    (direction: number) => {
      markGesture()
      setFrequency((f) =>
        clampFrequency(roundFrequency(f + direction * STEP))
      )
    },
    [markGesture]
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        adjustFrequency(-1)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        adjustFrequency(1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [adjustFrequency])

  const knobPointerAngleToFrequency = (
    clientX: number,
    clientY: number,
    elem: HTMLElement
  ) => {
    const r = elem.getBoundingClientRect()
    const cx = r.left + r.width / 2
    const cy = r.top + r.height / 2
    const dx = clientX - cx
    const dy = clientY - cy
    let t = (Math.atan2(dy, dx) + Math.PI / 2) / (Math.PI * 2)
    t %= 1
    if (t < 0) t += 1
    return frequencyFromKnobNormalized(t)
  }

  const onKnobPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault()
    markGesture()
    draggingKnobPointerId.current = e.pointerId
    setIsDraggingKnob(true)
    e.currentTarget.setPointerCapture(e.pointerId)
    const box = knobBoxRef.current
    if (!box) return
    setFrequency(knobPointerAngleToFrequency(e.clientX, e.clientY, box))
  }

  const onKnobPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (draggingKnobPointerId.current !== e.pointerId) return
    const box = knobBoxRef.current
    if (!box) return
    setFrequency(knobPointerAngleToFrequency(e.clientX, e.clientY, box))
  }

  const onKnobPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (draggingKnobPointerId.current !== e.pointerId) return
    draggingKnobPointerId.current = null
    setIsDraggingKnob(false)
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {
      /* ignore */
    }
  }

  const onKnobClickStep = () => {
    markGesture()
    setFrequency((f) => clampFrequency(roundFrequency(f + STEP)))
  }

  const onRetryPlay = async () => {
    markGesture()
    const el = audioRef.current
    const st = getStationAt(frequency)
    if (!el || !st) return
    stopNoiseNodes(hissNodesRef)

    try {
      el.src = st.audioSrc
      el.load()
      const played = await safePlay(el)

      setAudioFailed(false)
      const line =
        st.successMessage ?? st.title ?? LABEL_LOCKED_FALLBACK
      setStationLine(line)

      if (!played || el.paused) {
        setAutoplayBlocked(true)
      } else {
        setAutoplayBlocked(false)
      }
    } catch {
      setAudioFailed(true)
      setStationLine(LABEL_AUDIO_UNAVAILABLE)
      setAutoplayBlocked(true)
    }
  }

  const knobDeg = -135 + normalizedFromFrequency(frequency) * 270

  const displayMods = [
    'frequency-display',
    displayPulse ? 'frequency-display--pulse' : '',
    isDraggingKnob ? 'frequency-display--tuning' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={`fake-radio-root ${isLockedOnClass}`}>
      <div className="noise-overlay" aria-hidden="true" />
      <main
        className="radio-shell"
        tabIndex={0}
        role="region"
        aria-labelledby={`${gameTitleId} ${displayId}`}
        aria-describedby={statusId}
      >
        <header className="radio-marque">
          <h1 id={gameTitleId} className="radio-game-title">
            {GAME_TITLE}
          </h1>
        </header>

        <section className="radio-face" aria-label={`${GAME_TITLE} · FM prijímač`}>
          <div id={displayId} className={displayMods}>
            <span className="frequency-display__value">
              {formatFrequencyFm(frequency)}
            </span>
          </div>

          <p id={statusId} className="status-line">
            {audioFailed && station ? LABEL_AUDIO_UNAVAILABLE : stationLine}
          </p>

          <div className="signal-row">
            <span
              className={`signal-dot ${locked ? 'signal-dot--live' : 'signal-dot--dead'}`}
            />
            <span className="signal-label">
              {locked ? LABEL_LOCKED_FALLBACK : LABEL_NO_SIGNAL}
            </span>
          </div>

          {!hadUserGesture ? (
            <p className="hint-inline hint-inline--subtle">
              Pre aktivovanie zvuku ťukni na ±, koliesko alebo „+ krok“
            </p>
          ) : null}

          {autoplayBlocked ? (
            <button
              type="button"
              className="tap-hint btn-ghost"
              onClick={() => void onRetryPlay()}
            >
              Ťukni na spustenie ladenia
            </button>
          ) : null}

          <div className="controls-row">
            <button
              type="button"
              className="tune-btn tune-btn--large"
              aria-label="Znížiť frekvenciu"
              onClick={() => adjustFrequency(-1)}
            >
              −
            </button>

            <div className="knob-wrap">
              <div className="knob-label">LADIŤ</div>
              <div
                ref={knobBoxRef}
                role="presentation"
                className="knob-tap-area"
                onPointerDown={onKnobPointerDown}
                onPointerMove={onKnobPointerMove}
                onPointerUp={onKnobPointerUp}
                onPointerCancel={onKnobPointerUp}
              >
                <div
                  className="radio-knob"
                  style={{ transform: `rotate(${knobDeg}deg)` }}
                  aria-hidden="true"
                >
                  <span className="radio-knob__marker" />
                </div>
              </div>
              <button
                type="button"
                className="btn-ghost knob-nudge-up"
                aria-label="Jeden krok frekvenciou nahor"
                onClick={onKnobClickStep}
              >
                + krok
              </button>
            </div>

            <button
              type="button"
              className="tune-btn tune-btn--large"
              aria-label="Zvýšiť frekvenciu"
              onClick={() => adjustFrequency(1)}
            >
              +
            </button>
          </div>

          <button
            type="button"
            className="btn-ghost btn-reset"
            aria-label={`Vrátiť ladenie na ${roundFrequency(DEFAULT_FREQUENCY).toFixed(
              1
            )} FM`}
            onClick={() => {
              markGesture()
              setFrequency(clampFrequency(DEFAULT_FREQUENCY))
            }}
          >
            Predvolená frekvencia
          </button>

          <div className="speaker-grille" aria-hidden="true">
            {Array.from({ length: 9 }).map((_, i) => (
              <span key={`h-${String(i)}`} className="speaker-grille__hole" />
            ))}
          </div>
        </section>

        <audio ref={audioRef} preload="metadata" playsInline />
      </main>
      <footer className="footnote">
        <div className="footnote__layout">
          <div className="footnote-sticker-wrap" title={`${GAME_TITLE} · logo nálepky`}>
            <StickerRadioLogo />
          </div>
          <p className="footnote__copy">
            Šípky <kbd>←</kbd> <kbd>→</kbd> menia frekvenciu · lokálne súbory, bez servera
          </p>
        </div>
      </footer>
    </div>
  )
}
