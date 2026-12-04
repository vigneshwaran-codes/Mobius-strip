import { act, fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

const lastSceneProps: { current: Record<string, unknown> } = { current: {} }

vi.mock('next/dynamic', () => ({
  default: () => {
    return function MockMobiusScene(props: Record<string, unknown>) {
      lastSceneProps.current = props
      return <div data-testid="mock-mobius-scene" />
    }
  },
}))

import MobiusHologram from '@/components/MobiusHologram'

describe('MobiusHologram interactive HUD & controls', () => {
  it('renders relevant Möbius topology copy with Options collapsed by default', () => {
    render(<MobiusHologram />)

    expect(screen.getByTestId('mobius-preloader')).toBeInTheDocument()
    const onReady = lastSceneProps.current.onReady as () => void
    act(() => {
      onReady()
    })

    expect(screen.getByText('Möbius Topology')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Möbius Manifold' })).toBeInTheDocument()
    expect(screen.getByText('180°')).toBeInTheDocument()
    expect(screen.getByText('1 SIDE')).toBeInTheDocument()
    expect(screen.getByText('1 EDGE')).toBeInTheDocument()

    const optionsBtn = screen.getByRole('button', { name: /options/i })
    expect(optionsBtn).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByLabelText('More strip controls')).not.toBeInTheDocument()
  })

  it('toggles Play/Pause motion state cleanly and passes autoRotate to 3D scene', () => {
    render(<MobiusHologram />)

    expect(lastSceneProps.current.autoRotate).toBe(true)
    const pauseBtn = screen.getByRole('button', { name: /pause 3d motion render/i })
    fireEvent.click(pauseBtn)

    expect(lastSceneProps.current.autoRotate).toBe(false)
    expect(screen.getByRole('button', { name: /play 3d motion render/i })).toBeInTheDocument()
    expect(screen.getByText(/paused/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /play 3d motion render/i }))
    expect(lastSceneProps.current.autoRotate).toBe(true)
  })

  it('drives Cut Strip -> Knife Mode -> Auto Cut -> Cancel workflow cleanly', () => {
    render(<MobiusHologram />)

    expect(lastSceneProps.current.cutMode).toBe('idle')
    fireEvent.click(screen.getByRole('button', { name: /cut strip/i }))

    expect(lastSceneProps.current.cutMode).toBe('knife')
    expect(screen.getByRole('heading', { level: 1, name: 'Center Cut Active' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /auto cut/i })).toBeInTheDocument()

    // Cancel exits knife mode back to idle
    fireEvent.click(screen.getByRole('button', { name: /cancel cut mode/i }))
    expect(lastSceneProps.current.cutMode).toBe('idle')

    // Arm knife mode then launch slow Auto Cut
    fireEvent.click(screen.getByRole('button', { name: /cut strip/i }))
    fireEvent.click(screen.getByRole('button', { name: /auto cut/i }))
    expect(lastSceneProps.current.cutMode).toBe('auto')
  })

  it('switches camera views including Tour and replays Intro choreography', () => {
    render(<MobiusHologram />)

    fireEvent.click(screen.getByRole('button', { name: /pause 3d motion render/i }))
    expect(lastSceneProps.current.autoRotate).toBe(false)

    fireEvent.click(screen.getByRole('button', { name: 'Tour' }))
    expect(lastSceneProps.current.view).toBe('tour')
    expect(lastSceneProps.current.autoRotate).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: '3D' }))
    expect(lastSceneProps.current.view).toBe('perspective')
    expect(screen.getByText(/three\.js perspective view/i)).toBeInTheDocument()

    const prevIntro = Number(lastSceneProps.current.introNonce)
    fireEvent.click(screen.getByTitle('Replay 3D entrance motion render'))
    expect(lastSceneProps.current.view).toBe('hero')
    expect(Number(lastSceneProps.current.introNonce)).toBe(prevIntro + 1)
  })

  it('opens progressive-disclosure Options drawer, updates layers/sliders, and resets defaults', () => {
    render(<MobiusHologram />)

    fireEvent.click(screen.getByRole('button', { name: /options/i }))
    const panel = screen.getByLabelText('More strip controls')
    expect(panel).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Projection' }))
    expect(lastSceneProps.current.showProjection).toBe(false)

    const glowSlider = screen.getByLabelText(/glow/i)
    fireEvent.change(glowSlider, { target: { value: '0.65' } })
    expect(lastSceneProps.current.bloom).toBe(0.65)

    // Exercise remaining layer toggles, direction button & sliders
    fireEvent.click(screen.getByTitle('Reverse particle flow'))
    expect(lastSceneProps.current.flowDirection).toBe('reverse')
    fireEvent.click(screen.getByRole('button', { name: 'Glass' }))
    fireEvent.click(screen.getByRole('button', { name: 'Rulings' }))
    fireEvent.click(screen.getByRole('button', { name: 'Boundary' }))
    fireEvent.click(screen.getByRole('button', { name: 'Particles' }))
    expect(lastSceneProps.current.showGlass).toBe(false)
    expect(lastSceneProps.current.showLattice).toBe(false)
    expect(lastSceneProps.current.showEdge).toBe(false)
    expect(lastSceneProps.current.showParticles).toBe(false)

    fireEvent.change(screen.getByLabelText(/split view/i), { target: { value: '0.5' } })
    fireEvent.change(screen.getByLabelText(/strip width/i), { target: { value: '1.2' } })
    fireEvent.change(screen.getByLabelText(/density/i), { target: { value: '96' } })
    fireEvent.change(screen.getByLabelText(/flow speed/i), { target: { value: '2.0' } })
    expect(lastSceneProps.current.explodePreview).toBe(0.5)
    expect(lastSceneProps.current.stripWidth).toBe(1.2)
    expect(lastSceneProps.current.boxCount).toBe(96)
    expect(lastSceneProps.current.flowSpeed).toBe(2)

    fireEvent.click(screen.getByTitle('Reset parameters'))
    expect(lastSceneProps.current.showProjection).toBe(true)
    expect(lastSceneProps.current.showGlass).toBe(true)
    expect(lastSceneProps.current.bloom).toBe(0.18)

    fireEvent.click(screen.getByRole('button', { name: 'Layers' }))
    expect(screen.queryByRole('button', { name: 'Glass' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Layers' }))
    expect(screen.getByRole('button', { name: 'Glass' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Close panel' }))
    expect(screen.queryByLabelText('More strip controls')).not.toBeInTheDocument()
  })

  it('updates live cut stages 1 -> 2 -> 3 and restores back to intact strip', () => {
    render(<MobiusHologram />)

    fireEvent.click(screen.getByRole('button', { name: 'Detail' }))
    expect(screen.getByText(/180° half-twist/i)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Top' }))
    expect(screen.getByText(/4π boundary edge/i)).toBeInTheDocument()

    const onCutProgress = lastSceneProps.current.onCutProgress as (pct: number, stage: 0 | 1 | 2 | 3) => void
    const onCutComplete = lastSceneProps.current.onCutComplete as () => void

    fireEvent.click(screen.getByRole('button', { name: /cut strip/i }))
    fireEvent.click(screen.getByRole('button', { name: /auto cut/i }))

    act(() => {
      onCutProgress(30, 1)
    })
    expect(screen.getByText(/cutting along v = 0/i)).toBeInTheDocument()

    act(() => {
      onCutProgress(75, 2)
    })
    expect(screen.getByText(/unfolding 4π loop/i)).toBeInTheDocument()

    act(() => {
      onCutProgress(100, 3)
      onCutComplete()
    })
    expect(screen.getByRole('heading', { level: 1, name: 'Double Loop Revealed' })).toBeInTheDocument()
    expect(screen.getByText('200.0')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /restore/i }))
    expect(lastSceneProps.current.cutMode).toBe('idle')
  })
})
