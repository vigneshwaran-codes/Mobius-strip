'use client'

import React, { useEffect, useState } from 'react'

type Props = {
  ready: boolean
}

const FRONT_RIBS: [number, number, number, number][] = [
  [36, 132, 62, 108],
  [54, 118, 80, 92],
  [74, 102, 100, 74],
  [96, 86, 122, 56],
  [120, 72, 144, 42],
  [146, 62, 168, 34],
  [172, 60, 190, 38],
  [192, 70, 204, 52],
  [202, 92, 206, 76],
  [196, 114, 194, 102],
]

const BACK_RIBS: [number, number, number, number][] = [
  [26, 86, 56, 74],
  [40, 66, 72, 58],
  [60, 50, 92, 46],
  [84, 38, 116, 40],
  [110, 32, 138, 42],
  [136, 34, 160, 52],
  [158, 44, 176, 68],
]

/**
 * Logo-only animated holographic Möbius lattice preloader matching the favicon
 * and reference truss ribbon, with 3D perspective float, sweeping ribs, and reticles.
 */
export function MobiusPreloader({ ready }: Props) {
  const [minElapsed, setMinElapsed] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    const minTimer = window.setTimeout(() => setMinElapsed(true), 1050)
    return () => window.clearTimeout(minTimer)
  }, [])

  const canHide = ready && minElapsed

  useEffect(() => {
    if (!canHide) return
    const hideTimer = window.setTimeout(() => setDismissed(true), 480)
    return () => window.clearTimeout(hideTimer)
  }, [canHide])

  if (dismissed) return null

  return (
    <div
      data-testid="mobius-preloader"
      role="status"
      aria-label="Loading 3D Möbius hologram"
      className={`pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-void/95 backdrop-blur-md transition-all duration-500 ${
        canHide ? 'scale-105 opacity-0' : 'scale-100 opacity-100'
      }`}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 240 160"
        fill="none"
        className="mobius-preloader-ring h-44 w-64 drop-shadow-[0_0_32px_rgba(124,230,255,0.38)] sm:h-52 sm:w-80"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="trussBackFill" x1="24" y1="32" x2="180" y2="96" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0b2e44" stopOpacity="0.65" />
            <stop offset="55%" stopColor="#1b678e" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#092436" stopOpacity="0.55" />
          </linearGradient>
          <linearGradient id="trussFrontFill" x1="36" y1="132" x2="206" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#124c6b" stopOpacity="0.5" />
            <stop offset="48%" stopColor="#5cd2f5" stopOpacity="0.44" />
            <stop offset="100%" stopColor="#bdf2ff" stopOpacity="0.34" />
          </linearGradient>
          <linearGradient id="glacierRim" x1="32" y1="138" x2="208" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="50%" stopColor="#9cecff" />
            <stop offset="100%" stopColor="#e6fbff" />
          </linearGradient>
        </defs>

        {/* Rear twisted Möbius ribbon band */}
        <path
          d="M 24 90 C 32 36, 98 20, 152 44 C 178 56, 194 78, 194 102 L 166 88 C 164 68, 144 52, 114 48 C 78 44, 46 62, 50 96 Z"
          fill="url(#trussBackFill)"
          stroke="rgba(124, 230, 255, 0.28)"
          strokeWidth="1"
        />

        {/* Rear traveling energy filament */}
        <path
          d="M 24 90 C 32 36, 98 20, 152 44 C 178 56, 194 78, 194 102"
          stroke="#7ce6ff"
          strokeWidth="1.6"
          strokeLinecap="round"
          pathLength={100}
          className="mobius-preloader-trace-rev"
        />

        {/* Rear diagonal crystal truss ribs with staggered wave */}
        <g stroke="rgba(124, 230, 255, 0.52)" strokeWidth="0.95">
          {BACK_RIBS.map(([x1, y1, x2, y2], idx) => (
            <g key={idx} className="mobius-preloader-rib" style={{ animationDelay: `${idx * 95}ms` }}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} />
              {idx < BACK_RIBS.length - 1 && (
                <line x1={x1} y1={y1} x2={BACK_RIBS[idx + 1][2]} y2={BACK_RIBS[idx + 1][3]} />
              )}
            </g>
          ))}
        </g>

        {/* Foreground sweeping Möbius glass truss arch */}
        <path
          d="M 32 136 C 72 96, 118 42, 168 34 C 198 30, 214 66, 202 104 C 194 126, 174 134, 156 124 C 176 112, 182 84, 164 66 C 138 48, 96 86, 60 132 Z"
          fill="url(#trussFrontFill)"
          stroke="rgba(165, 243, 252, 0.38)"
          strokeWidth="1"
        />

        {/* Foreground faceted X-lattice cross-bracing with sweeping staggered wave */}
        <g stroke="rgba(216, 248, 255, 0.85)" strokeWidth="1.05">
          {FRONT_RIBS.map(([x1, y1, x2, y2], idx) => (
            <g key={idx} className="mobius-preloader-rib" style={{ animationDelay: `${idx * 80}ms` }}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} />
              {idx < FRONT_RIBS.length - 1 && (
                <>
                  <line x1={x1} y1={y1} x2={FRONT_RIBS[idx + 1][2]} y2={FRONT_RIBS[idx + 1][3]} />
                  <line x1={x2} y1={y2} x2={FRONT_RIBS[idx + 1][0]} y2={FRONT_RIBS[idx + 1][1]} />
                </>
              )}
            </g>
          ))}
        </g>

        {/* Luminous Glacier border rim + animated traveling light pulse */}
        <path
          d="M 32 136 C 72 96, 118 42, 168 34 C 198 30, 214 66, 202 104"
          stroke="url(#glacierRim)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M 32 136 C 72 96, 118 42, 168 34 C 198 30, 214 66, 202 104"
          stroke="#ffffff"
          strokeWidth="2.8"
          strokeLinecap="round"
          pathLength={100}
          className="mobius-preloader-trace"
        />

        {/* Spinning floating holographic calibration reticles */}
        <g stroke="#9cecff" strokeOpacity="0.78" strokeWidth="1.15">
          <g className="mobius-preloader-reticle">
            <circle cx="88" cy="78" r="5" />
            <path d="M 83 70 A 9 9 0 0 1 93 70 M 83 86 A 9 9 0 0 0 93 86" />
          </g>
          <circle cx="88" cy="78" r="1.5" fill="#e6fbff" stroke="none" />
        </g>
        <g stroke="#9cecff" strokeOpacity="0.88" strokeWidth="1.2">
          <g className="mobius-preloader-reticle" style={{ animationDirection: 'reverse' }}>
            <circle cx="198" cy="122" r="5.5" />
            <path d="M 192 113 A 10 10 0 0 1 204 113 M 192 131 A 10 10 0 0 0 204 131" />
          </g>
          <circle cx="198" cy="122" r="1.7" fill="#ff9e7d" stroke="none" />
        </g>
      </svg>
    </div>
  )
}
