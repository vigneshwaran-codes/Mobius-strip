import { ImageResponse } from 'next/og'

export const size = { width: 180, height: 180 }
export const contentType = 'image/png'

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'radial-gradient(circle at 50% 45%, #092538 0%, #03080e 70%, #000000 100%)',
        }}
      >
        <svg width="144" height="144" viewBox="0 0 64 64" fill="none">
          <path
            d="M 6 36 C 9 14, 26 8, 41 18 C 48 22, 52 31, 52 41 L 44 35 C 44 27, 38 21, 30 19 C 20 17, 12 25, 13 38 Z"
            fill="#145070"
            fillOpacity="0.68"
            stroke="#7ce6ff"
            strokeOpacity="0.4"
            strokeWidth="1"
          />
          <path
            d="M 8 54 C 19 38, 32 17, 45 14 C 53 12, 58 26, 54 42 C 52 50, 46 53, 41 49 C 47 44, 48 34, 44 26 C 37 19, 25 34, 16 53 Z"
            fill="#4ec5ea"
            fillOpacity="0.7"
            stroke="#a5f3fc"
            strokeOpacity="0.5"
            strokeWidth="1"
          />
          <g stroke="#e0f9ff" strokeOpacity="0.65" strokeWidth="0.95" strokeLinecap="round">
            <line x1="11" y1="51" x2="18" y2="43" />
            <line x1="18" y1="43" x2="25" y2="33" />
            <line x1="21" y1="39" x2="28" y2="29" />
            <line x1="28" y1="29" x2="36" y2="21" />
            <line x1="33" y1="25" x2="42" y2="17" />
            <line x1="46" y1="22" x2="53" y2="28" />
          </g>
          <path
            d="M 8 54 C 19 38, 32 17, 45 14 C 53 12, 58 26, 54 42"
            stroke="#bdf2ff"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <circle cx="52" cy="49" r="3.2" stroke="#9cecff" strokeWidth="1.1" />
          <circle cx="52" cy="49" r="1.2" fill="#e6fbff" />
        </svg>
      </div>
    ),
    size,
  )
}
