import React from 'react'

import MobiusHologram from '@/components/MobiusHologram'

export default function HomePage() {
  return (
    <>
      <section className="sr-only" aria-label="Möbius Strip 3D Hologram Overview">
        <h2>Interactive 3D Mathematical Möbius Strip WebGL Experiment</h2>
        <p>
          Explore an interactive WebGL 3D Möbius strip built with Three.js and custom GLSL shaders, featuring exact
          parametric Darboux surface geometry, magnetic hover flexing, a 3D scissor cut-seam tool with spark VFX, and
          a static frosted schematic projection mat in black space.
        </p>
      </section>
      <MobiusHologram />
    </>
  )
}
