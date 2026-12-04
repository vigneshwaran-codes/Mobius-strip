import * as THREE from 'three'

export const R = 2.68
export const SX = 1.0
export const R_CUT = 3.32

const TAU = Math.PI * 2

/**
 * Evaluates the canonical circular Möbius surface r(u, v) in R^3.
 * u wraps [0, 2π) around the centerline; v spans [-W, W] across band width.
 */
export function mobius(u: number, v: number, out: THREE.Vector3): THREE.Vector3 {
  const halfU = u * 0.5
  const c = Math.cos(halfU)
  const s = Math.sin(halfU)
  const r = R + v * c
  return out.set(r * Math.cos(u) * SX, v * s, r * Math.sin(u))
}

const _tu = new THREE.Vector3()
const _tv = new THREE.Vector3()

/**
 * Computes the analytical unit Darboux surface normal N = (∂r/∂u × ∂r/∂v) / ||...||.
 * Satisfies N(u + 2π, v) = -N(u, v), illustrating non-orientability across one loop.
 */
export function mobiusNormal(u: number, v: number, out: THREE.Vector3): THREE.Vector3 {
  const halfU = u * 0.5
  const c = Math.cos(halfU)
  const s = Math.sin(halfU)
  const cu = Math.cos(u)
  const su = Math.sin(u)
  const r = R + v * c
  const drdu = -0.5 * v * s

  _tu.set((drdu * cu - r * su) * SX, 0.5 * v * c, drdu * su + r * cu)
  _tv.set(c * cu * SX, s, c * su)
  return out.crossVectors(_tu, _tv).normalize()
}

const _cutT = new THREE.Vector3()
const _cutB = new THREE.Vector3()
const _cutN = new THREE.Vector3()
const _cutV = new THREE.Vector3()
const _cutN2 = new THREE.Vector3()
const _upY = new THREE.Vector3(0, 1, 0)

/**
 * Evaluates a point along the double-length (4π) larger loop formed after cutting
 * a Möbius strip down its center meridian v = 0.
 */
export function cutLoopPoint(
  s: number,
  wLocal: number,
  nLocal: number,
  cutW: number,
  out: THREE.Vector3,
): THREE.Vector3 {
  const th = s * 0.5
  const ct = Math.cos(th)
  const st = Math.sin(th)
  out.set(R_CUT * ct, 0.58 * Math.sin(2 * th) + 0.16, R_CUT * st)
  _cutT.set(-R_CUT * st, 1.16 * Math.cos(2 * th), R_CUT * ct).normalize()
  _cutB.crossVectors(_cutT, _upY).normalize()
  _cutN.crossVectors(_cutB, _cutT).normalize()
  _cutV.copy(_cutB).multiplyScalar(ct).addScaledVector(_cutN, st)
  _cutN2.copy(_cutB).multiplyScalar(-st).addScaledVector(_cutN, ct)
  return out.addScaledVector(_cutV, wLocal * cutW).addScaledVector(_cutN2, nLocal)
}

export type CenterlineSample = {
  u: number
  pos: THREE.Vector3
}

/**
 * Precomputes discrete centerline sample points along v = 0 for fast 3D knife snapping.
 */
export function buildCenterlineSamples(count = 128): CenterlineSample[] {
  return Array.from({ length: count }, (_, i) => {
    const u = (i / count) * TAU
    return { u, pos: mobius(u, 0, new THREE.Vector3()) }
  })
}

/**
 * Finds the closest longitudinal parameter u in [0, 2π) to a local 3D hit point.
 */
export function closestCenterU(
  pt: THREE.Vector3,
  samples: readonly CenterlineSample[],
): { u: number; distSq: number } {
  let bestIdx = 0
  let bestD2 = Infinity
  for (let i = 0; i < samples.length; i++) {
    const d2 = pt.distanceToSquared(samples[i].pos)
    if (d2 < bestD2) {
      bestD2 = d2
      bestIdx = i
    }
  }
  return { u: samples[bestIdx]?.u ?? 0, distSq: bestD2 }
}

export type CutArcState = {
  cutArcMin: number
  cutArcSpan: number
  cutTipU: number
  prevKnifeU: number | null
}

/**
 * Advances the sliced centerline arc continuously across clockwise or counter-clockwise
 * pointer gestures, wrapping seamlessly across the 0 / 2π seam.
 */
export function advanceCutArc(
  state: CutArcState,
  u: number,
): { state: CutArcState; deltaSpan: number } {
  let { cutArcMin, cutArcSpan, cutTipU, prevKnifeU } = state
  let deltaSpan = 0

  if (prevKnifeU === null) {
    prevKnifeU = u
    if (cutArcSpan <= 0.001) {
      cutArcMin = u
      cutTipU = u
    }
    return { state: { cutArcMin, cutArcSpan, cutTipU, prevKnifeU }, deltaSpan }
  }

  const du = Math.atan2(Math.sin(u - prevKnifeU), Math.cos(u - prevKnifeU))
  const absDu = Math.abs(du)

  if (absDu > 0.003 && absDu < 1.1 && cutArcSpan < Math.PI * 1.92) {
    const endU = cutArcMin + cutArcSpan
    const relFromMin = (((u - cutArcMin) % TAU) + TAU) % TAU
    const prevSpan = cutArcSpan

    if (relFromMin > cutArcSpan && relFromMin - cutArcSpan < 0.85) {
      cutArcSpan = Math.min(TAU, relFromMin)
      cutTipU = u
    } else {
      const relBack = (((cutArcMin - u) % TAU) + TAU) % TAU
      if (relBack > 0.004 && relBack < 0.85 && cutArcSpan + relBack <= TAU) {
        cutArcMin = u
        cutArcSpan = Math.min(TAU, cutArcSpan + relBack)
        cutTipU = u
      } else if (du > 0 && absDu < 0.55) {
        cutArcSpan = Math.min(TAU, cutArcSpan + absDu)
        cutTipU = endU + absDu
      }
    }
    deltaSpan = Math.max(0, cutArcSpan - prevSpan)
  }

  return {
    state: { cutArcMin, cutArcSpan, cutTipU, prevKnifeU: u },
    deltaSpan,
  }
}

export type CutStage = 0 | 1 | 2 | 3

/**
 * Converts arc cut span (0..2π) and topological unfold progress (0..1) into
 * UI progress percentage (0..100) and discrete stage (0=intact, 1=slice, 2=unfold, 3=loop).
 */
export function computeCutProgress(
  cutArcSpan: number,
  unfoldT: number,
): { pct: number; stage: CutStage } {
  const sliceRatio = Math.min(1, Math.max(0, cutArcSpan / TAU))
  const clampedUnfold = Math.min(1, Math.max(0, unfoldT))
  const pct = Math.min(100, Math.round((sliceRatio < 1 ? sliceRatio * 0.55 : 0.55 + clampedUnfold * 0.45) * 100))
  const stage: CutStage =
    cutArcSpan <= 0.002 && clampedUnfold <= 0.002
      ? 0
      : clampedUnfold <= 0.002
        ? 1
        : clampedUnfold < 0.96
          ? 2
          : 3
  return { pct, stage }
}

/**
 * Computes responsive camera distance multiplier from viewport aspect ratio & cut expansion.
 */
export function computeResponsiveCameraScale(aspect: number, cutMorph: number): number {
  const safeAspect = Math.max(aspect, 0.45)
  const aspectScale = safeAspect < 0.95 ? Math.min(1.54, Math.max(1.0, 1.04 / safeAspect)) : 1.0
  const cutScale = 1 + Math.min(1, Math.max(0, cutMorph)) * 0.24
  return aspectScale * cutScale
}

/**
 * Computes a zero-allocation double-beat motion-graphic flicker envelope every 3.0s.
 * Returns 0 outside the [0, 0.44s) burst window or when inactive.
 */
export function computeHologramFlicker(motionTime: number, active: boolean): number {
  if (!active || motionTime < 0) return 0
  const cycle = motionTime % 3.0
  if (cycle >= 0.44) return 0
  const b1 = Math.exp(-Math.pow((cycle - 0.07) / 0.045, 2))
  const b2 = Math.exp(-Math.pow((cycle - 0.23) / 0.07, 2)) * 0.85
  return Math.min(1, b1 + b2)
}
