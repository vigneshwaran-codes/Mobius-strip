import { ImageResponse } from 'next/og'

export const alt = 'Möbius Strip · Interactive 3D WebGL Hologram by Vigneshwaran K'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '56px 64px',
          background: 'radial-gradient(circle at 72% 48%, #0a2d44 0%, #030b12 52%, #000000 100%)',
          color: '#dff8ff',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 20, letterSpacing: '0.24em', color: '#8fb8d8', textTransform: 'uppercase' }}>
            MÖBIUS TOPOLOGY · NON-ORIENTABLE SURFACE
          </span>
          <span
            style={{
              fontSize: 18,
              letterSpacing: '0.18em',
              color: '#4fd6ff',
              border: '1px solid rgba(79, 214, 255, 0.42)',
              background: 'rgba(79, 214, 255, 0.08)',
              padding: '8px 16px',
              borderRadius: 6,
            }}
          >
            THREE.JS · GLSL VFX
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 40 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 740 }}>
            <div style={{ fontSize: 68, fontWeight: 600, letterSpacing: '0.1em', color: '#4af6a8', lineHeight: 1.02 }}>
              MÖBIUS MANIFOLD
            </div>
            <div style={{ fontSize: 24, letterSpacing: '0.08em', color: '#4fd6ff', fontFamily: 'monospace' }}>
              r(u, v) = (R + v cos ½u) e^(iu)
            </div>
            <div style={{ fontSize: 27, color: '#9fc3da', lineHeight: 1.38 }}>
              Interactive 3D glass Möbius strip with scissor centerline cut VFX, spark physics, magnetic hover cells,
              and a static blueprint projection mat.
            </div>
          </div>

          <svg width="290" height="240" viewBox="0 0 290 240" fill="none">
            <path
              d="M42 152C20 120 34 72 74 56C116 40 148 76 176 112C204 148 232 162 254 134C272 110 264 68 234 52"
              stroke="#14587d"
              strokeWidth="26"
              strokeLinecap="round"
            />
            <path
              d="M112 72C136 96 154 124 182 146"
              stroke="#02080d"
              strokeWidth="34"
              strokeLinecap="round"
            />
            <path
              d="M244 82C264 114 250 162 210 178C168 194 136 158 108 122C80 86 52 72 30 100C14 122 20 162 48 180"
              stroke="#4fd6ff"
              strokeWidth="22"
              strokeLinecap="round"
            />
            <path
              d="M36 138C64 98 104 94 148 134C186 168 228 172 252 132"
              stroke="#ffd27a"
              strokeWidth="2.5"
              strokeDasharray="8 8"
              strokeLinecap="round"
            />
            <path
              d="M244 82C264 114 250 162 210 178C168 194 136 158 108 122"
              stroke="#4af6a8"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 18,
            letterSpacing: '0.16em',
            color: '#8fb8d8',
            borderTop: '1px solid rgba(79, 214, 255, 0.24)',
            paddingTop: 22,
          }}
        >
          <div style={{ display: 'flex', gap: 32, color: '#4fd6ff' }}>
            <span>TWIST: 180°</span>
            <span>EULER χ: 0</span>
            <span>1 BOUNDARY EDGE</span>
          </div>
          <span>BY VIGNESHWARAN K</span>
        </div>
      </div>
    ),
    size,
  )
}
