import type * as THREE from 'three'
import type { CutStage } from '@/lib/mobius-math'

export type ViewName = 'hero' | 'perspective' | 'detail' | 'top' | 'tour'
export type CutMode = 'idle' | 'knife' | 'auto' | 'cut'

export type TrackFn = <T extends { dispose: () => void }>(item: T) => T

export const MAX_IMPULSES = 8
export const IMPULSE_DURATION = 1.65

export type MobiusSceneProps = {
  autoRotate: boolean
  flowSpeed: number
  flowDirection: 'forward' | 'reverse'
  bloom: number
  particleCount: number
  boxCount: number
  stripWidth: number
  boxDepth: number
  hoverSplit: number
  explodePreview: number
  showGlass: boolean
  showLattice: boolean
  showEdge: boolean
  showParticles: boolean
  showProjection: boolean
  cutMode: CutMode
  view: ViewName
  viewNonce: number
  introNonce: number
  onReady?: () => void
  onCutProgress?: (pct: number, stage: CutStage) => void
  onCutComplete?: () => void
}

export type StripRuntime = {
  boxesGlassMesh: THREE.Mesh
  cutHitMesh: THREE.Mesh
  boxesLines: THREE.LineSegments
  boxesEdgeMesh: THREE.Mesh
  draftLines: THREE.LineSegments
  draftMat: THREE.ShaderMaterial
  loadingCoreMesh: THREE.Mesh
  edgeHaloMesh: THREE.Mesh
  edgeHaloMat: THREE.MeshBasicMaterial
  cutHaloMesh: THREE.Mesh
  cutHaloMat: THREE.MeshBasicMaterial
  spineMesh: THREE.Mesh
  spineMat: THREE.MeshBasicMaterial
  cutSpineMesh: THREE.Mesh
  cutSpineMat: THREE.MeshBasicMaterial
  particles: THREE.Points
  particleMat: THREE.ShaderMaterial
  impulsePositions: THREE.Vector4[]
  impulseNormals: THREE.Vector4[]
  hoverPosUniform: THREE.Vector3
  clickPulseUniform: THREE.Vector4
  boxHoverUniforms: {
    uImpulses: { value: THREE.Vector4[] }
    uImpulseNormals: { value: THREE.Vector4[] }
    uImpulseDur: { value: number }
    uHoverPos: { value: THREE.Vector3 }
    uHoverStrength: { value: number }
    uClickPulse: { value: THREE.Vector4 }
    uMotionScale: { value: number }
    uManualSplit: { value: number }
    uLoadPhase: { value: number }
    uTime: { value: number }
    uFlicker: { value: number }
    uIntro: { value: number }
    uCut: { value: number }
    uCutRaw: { value: number }
    uCutArc: { value: THREE.Vector2 }
    uCutW: { value: number }
  }
  dispose: () => void
}
