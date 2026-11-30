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
        <svg width="132" height="132" viewBox="0 0 64 64" fill="none">
          <path
            d="M15 39c-4.5-4.8-4.2-12.8 1-17.2 5.4-4.5 12.8-2.4 17.8 4.4 5.2 7 11.4 10.6 16.4 6.6 4.4-3.5 4.6-10.4.4-14.4"
            stroke="#1b7ca8"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <path
            d="M49 25c4.5 4.8 4.2 12.8-1 17.2-5.4 4.5-12.8 2.4-17.8-4.4C25 30.8 18.8 27.2 13.8 31.2c-4.4 3.5-4.6 10.4-.4 14.4"
            stroke="#4fd6ff"
            strokeWidth="5.2"
            strokeLinecap="round"
          />
          <path
            d="M49 25c4.5 4.8 4.2 12.8-1 17.2-5.4 4.5-12.8 2.4-17.8-4.4"
            stroke="#4af6a8"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </div>
    ),
    size,
  )
}
