import { useId } from 'react'
import { GAME_TITLE } from './config/gameTitle'

/**
 * Grafika nálepky — názov číta z `GAME_TITLE` v `src/config/gameTitle.ts`.
 * Jednoznačné ID v `<defs>` cez useId kvôli prípadnému viacnásobnému použitiu.
 */
export function StickerRadioLogo() {
  const idSuffix = useId().replace(/:/g, '')
  const gradBodyId = `stk-body-${idSuffix}`
  const filterShadowId = `stk-shadow-${idSuffix}`
  const bodyUrl = `url(#${gradBodyId})`

  return (
    <svg
      className="sticker-svg"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 120"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradBodyId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#2a2630" />
          <stop offset="100%" stopColor="#151218" />
        </linearGradient>
        <filter id={filterShadowId}>
          <feDropShadow dx="1" dy="2" stdDeviation="1.8" floodOpacity="0.45" />
        </filter>
      </defs>
      <path
        d="M108 62c10-38-13-62-54-61C36 3 21 38 39 71c23 43 71 51 71-9z"
        fill="#f9f7f5"
        filter={`url(#${filterShadowId})`}
        opacity="0.97"
      />
      <path
        d="M98 61c10-39-35-74-71-53-39 26-38 93 71 53z"
        fill="none"
        stroke="#2b2420"
        strokeWidth="1.35"
      />
      <g transform="translate(22 16) rotate(-11 52 54)">
        <rect
          x="12"
          y="22"
          rx="8"
          ry="8"
          width="73"
          height="56"
          fill={bodyUrl}
          stroke="#ffb34a"
          strokeWidth="1.2"
        />
        <rect
          x="56"
          y="30"
          rx="3"
          ry="3"
          width="26"
          height="16"
          fill="#081008"
          stroke="#ffa43a"
          strokeWidth="0.8"
          opacity="0.95"
        />
        <text
          x="68"
          y="42"
          fill="#ffa43a"
          fontSize="11"
          fontWeight="700"
          textAnchor="middle"
          fontFamily="system-ui,sans-serif"
        >
          FM
        </text>
        <circle cx="30" cy="48" r="15" fill="#231f27" stroke="#444" strokeWidth="0.8" />
        <line
          x1="30"
          y1="39"
          x2="30"
          y2="53"
          stroke="#ffb366"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <rect
          x="20"
          y="74"
          rx="4"
          ry="4"
          width="62"
          height="16"
          fill="#09080d"
          opacity="0.88"
          stroke="#333"
          strokeWidth="0.6"
        />
        <path d="M25 74h53" stroke="#222" strokeWidth="1.2" />
        <circle cx="32" cy="82" r="2.3" fill="#7f3636" opacity="0.75" />
        <circle cx="78" cy="82" r="2.8" fill="#3dffc1" opacity="0.55" />
        <path
          d="M12 94h73"
          stroke="#ffb366"
          strokeWidth="3"
          opacity="0.35"
          strokeLinecap="round"
        />
      </g>
      <text
        fill="#351e12"
        fontFamily="system-ui,sans-serif"
        fontSize="7.75"
        fontWeight="660"
        letterSpacing="2.2"
        opacity="0.88"
        x="60"
        y="114"
        textAnchor="middle"
      >
        {GAME_TITLE}
      </text>
    </svg>
  )
}
