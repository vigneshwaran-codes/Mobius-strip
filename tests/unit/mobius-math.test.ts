import * as THREE from 'three'
import { describe, expect, it } from 'vitest'

import {
  R,
  R_CUT,
  advanceCutArc,
  buildCenterlineSamples,
  closestCenterU,
  computeCutProgress,
  computeHologramFlicker,
  computeResponsiveCameraScale,
  cutLoopPoint,
  mobius,
  mobiusNormal,
} from '@/lib/mobius-math'

describe('mobius-math parametric geometry', () => {
  it('traces an isometric circular centerline at radius R when v = 0', () => {
    const out = new THREE.Vector3()
    for (let i = 0; i < 16; i++) {
      const u = (i / 16) * Math.PI * 2
      mobius(u, 0, out)
      expect(out.y).toBeCloseTo(0, 6)
      expect(Math.hypot(out.x, out.z)).toBeCloseTo(R, 6)
    }
  })

  it('satisfies single-sided half-twist periodicity r(u + 2π, v) = r(u, -v) and 4π closure', () => {
    const a = new THREE.Vector3()
    const b = new THREE.Vector3()
    const c = new THREE.Vector3()
    const u = 0.73
    const v = 0.45

    mobius(u, v, a)
    mobius(u + Math.PI * 2, -v, b)
    mobius(u + Math.PI * 4, v, c)

    expect(a.distanceTo(b)).toBeLessThan(1e-5)
    expect(a.distanceTo(c)).toBeLessThan(1e-5)
  })

  it('inverts analytical Darboux surface normal across one full turn: N(2π) = -N(0)', () => {
    const n0 = new THREE.Vector3()
    const n2pi = new THREE.Vector3()
    mobiusNormal(0, 0, n0)
    mobiusNormal(Math.PI * 2, 0, n2pi)

    expect(n0.length()).toBeCloseTo(1, 6)
    expect(n0.y).toBeCloseTo(1, 6)
    expect(n2pi.y).toBeCloseTo(-1, 6)
    expect(n0.dot(n2pi)).toBeCloseTo(-1, 6)
  })

  it('produces an orthogonal unit normal across arbitrary (u, v) points', () => {
    const p = new THREE.Vector3()
    const pv = new THREE.Vector3()
    const n = new THREE.Vector3()
    const u = 1.85
    const v = 0.4

    mobius(u, v, p)
    mobius(u, v + 0.001, pv).sub(p).normalize()
    mobiusNormal(u, v, n)

    expect(n.length()).toBeCloseTo(1, 6)
    expect(Math.abs(n.dot(pv))).toBeLessThan(1e-4)
  })

  it('closes cutLoopPoint seamlessly over 4π at larger radius R_CUT', () => {
    const p0 = new THREE.Vector3()
    const p4 = new THREE.Vector3()
    cutLoopPoint(0, 0.25, 0.05, 0.7, p0)
    cutLoopPoint(Math.PI * 4, 0.25, 0.05, 0.7, p4)

    expect(p0.distanceTo(p4)).toBeLessThan(1e-5)
    const center = new THREE.Vector3()
    cutLoopPoint(0, 0, 0, 0.7, center)
    expect(Math.hypot(center.x, center.z)).toBeCloseTo(R_CUT, 5)
  })
})

describe('knife centerline projection and cut progress', () => {
  it('finds closest centerline parameter u across the 0 / 2π seam', () => {
    const samples = buildCenterlineSamples(128)
    const pt = mobius(Math.PI * 2 - 0.04, 0, new THREE.Vector3())
    const { u, distSq } = closestCenterU(pt, samples)

    expect(distSq).toBeLessThan(0.02)
    const diff = Math.abs(Math.atan2(Math.sin(u - (Math.PI * 2 - 0.04)), Math.cos(u - (Math.PI * 2 - 0.04))))
    expect(diff).toBeLessThan(0.06)
  })

  it('accumulates swept cut arcs cleanly both clockwise and counter-clockwise', () => {
    let state = { cutArcMin: 0, cutArcSpan: 0, cutTipU: 0, prevKnifeU: null as number | null }

    // Touch start at u = 0.5
    let res = advanceCutArc(state, 0.5)
    state = res.state
    expect(state.cutArcMin).toBeCloseTo(0.5, 5)

    // Sweep forward clockwise to u = 1.0 (+0.5 rad)
    res = advanceCutArc(state, 1.0)
    state = res.state
    expect(res.deltaSpan).toBeCloseTo(0.5, 4)
    expect(state.cutArcSpan).toBeCloseTo(0.5, 4)

    // Sweep back past start to u = 0.2 (counter-clockwise extension by 0.3 rad)
    res = advanceCutArc(state, 0.6)
    state = res.state
    res = advanceCutArc(state, 0.2)
    state = res.state
    expect(state.cutArcSpan).toBeCloseTo(0.8, 4)
    expect(state.cutArcMin).toBeCloseTo(0.2, 4)
  })

  it('maps cut span and unfold progression to staged percentages 0..100', () => {
    expect(computeCutProgress(0, 0)).toEqual({ pct: 0, stage: 0 })
    expect(computeCutProgress(Math.PI, 0)).toEqual({ pct: 28, stage: 1 })
    expect(computeCutProgress(Math.PI * 2, 0.5)).toEqual({ pct: 78, stage: 2 })
    expect(computeCutProgress(Math.PI * 2, 1)).toEqual({ pct: 100, stage: 3 })
  })

  it('scales camera distance cleanly for portrait viewports and unfolded cut loops', () => {
    expect(computeResponsiveCameraScale(16 / 9, 0)).toBe(1)
    expect(computeResponsiveCameraScale(16 / 9, 1)).toBeCloseTo(1.24, 5)
    expect(computeResponsiveCameraScale(0.5, 0)).toBeGreaterThan(1.4)
    expect(computeResponsiveCameraScale(0.2, 0)).toBeLessThanOrEqual(1.54)
  })

  it('produces a 3-second double-beat hologram flicker envelope when active', () => {
    expect(computeHologramFlicker(3.07, false)).toBe(0)
    expect(computeHologramFlicker(-0.1, true)).toBe(0)
    expect(computeHologramFlicker(0.07, true)).toBeGreaterThan(0.95)
    expect(computeHologramFlicker(3.23, true)).toBeGreaterThan(0.75)
    expect(computeHologramFlicker(1.5, true)).toBe(0)
    expect(computeHologramFlicker(5.99, true)).toBe(0)
  })
})
