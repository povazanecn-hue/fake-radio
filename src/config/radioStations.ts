/**
 * Fake Radio — jediný miesto na zmenu frekvencií a mapovania MP3.
 * Nahraj súbory do public/audio/ a uprav položky v STATIONS.
 */

export const MIN_FREQUENCY = 87.5
export const MAX_FREQUENCY = 108.0
export const STEP = 0.1
export const DEFAULT_FREQUENCY = 91.7

/** Jemný biely šum cez Web Audio pri „No signal“ — vypni na false pre úplné ticho. */
export const ENABLE_STATIC_HISS = true

/** Hlasitosť šumu (keď ENABLE_STATIC_HISS). */
export const STATIC_HISS_GAIN = 0.04

export type RadioStation = {
  frequency: number
  title: string
  audioSrc: string
  description?: string
  /** Ak je nastavené, zobrazí sa namiesto titulku ako stav pri zachytení (napr. „Signál zachytený“). */
  successMessage?: string
}

export const STATIONS: readonly RadioStation[] = [
  {
    frequency: 88.3,
    title: 'Frekvencia echa',
    audioSrc: '/audio/station-883.mp3',
    description: 'Tichý šepot zo starého kanálu.',
    successMessage: 'Signál zachytený',
  },
  {
    frequency: 91.7,
    title: 'Tajná správa',
    audioSrc: '/audio/station-917.mp3',
    description: 'Kódovaná správa pre tím.',
    successMessage: 'Signál zachytený',
  },
  {
    frequency: 96.4,
    title: 'Nočný signál',
    audioSrc: '/audio/station-964.mp3',
    description: '',
    successMessage: 'Signál zachytený',
  },
  {
    frequency: 102.8,
    title: 'Posledný vysielací bod',
    audioSrc: '/audio/station-1028.mp3',
    description: 'Statické škrípanie odspodu.',
    successMessage: 'Signál zachytený',
  },
] as const

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value))

/** Bezpečné FM zaokrúhlenie na 1 desatinné miesto. */
export function roundFrequency(value: number): number {
  const y = Math.round(value * 10) / 10
  return clamp(y, MIN_FREQUENCY, MAX_FREQUENCY)
}

/** Stabilná frekvencia v rámci rozsahu 87.5–108.0 po krokoch STEP. */
export function clampFrequency(value: number): number {
  const stepsFromMin = Math.round((value - MIN_FREQUENCY) / STEP)
  const fromSteps = MIN_FREQUENCY + stepsFromMin * STEP
  return clamp(roundFrequency(fromSteps), MIN_FREQUENCY, MAX_FREQUENCY)
}

export function frequencyFromKnobNormalized(t: number): number {
  const x = clamp(t, 0, 1)
  const raw = MIN_FREQUENCY + x * (MAX_FREQUENCY - MIN_FREQUENCY)
  return clampFrequency(raw)
}

export function normalizedFromFrequency(freq: number): number {
  return (clampFrequency(freq) - MIN_FREQUENCY) / (MAX_FREQUENCY - MIN_FREQUENCY)
}

export function getStationAt(freq: number): RadioStation | undefined {
  const r = roundFrequency(freq)
  return STATIONS.find((s) => roundFrequency(s.frequency) === r)
}
