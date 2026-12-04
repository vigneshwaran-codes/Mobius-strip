import * as THREE from 'three'

import { R, R_CUT, SX, cutLoopPoint, mobius, mobiusNormal } from '@/lib/mobius-math'
import { createBoxHoverGlsl } from './shaders'
import { IMPULSE_DURATION, MAX_IMPULSES, type StripRuntime, type TrackFn } from './types'
import { buildXGlassTextures } from './vfx-rigs'

const BOX_HOVER_GLSL = createBoxHoverGlsl(R_CUT)

function buildParticles(count: number, W: number) {
  const SHORT = 7
  const COMETS = 16
  const COMET_PTS = 70
  const total = count * SHORT + COMETS * COMET_PTS
  const aU0 = new Float32Array(total)
  const aV = new Float32Array(total)
  const aSpeed = new Float32Array(total)
  const aSize = new Float32Array(total)
  const aTrail = new Float32Array(total)
  const aTrailLen = new Float32Array(total)
  const aLift = new Float32Array(total)
  const pos = new Float32Array(total * 3)

  const stripTracks = [-0.94, -0.82, -0.58, -0.32, 0.0, 0.32, 0.58, 0.82, 0.94]

  let k = 0
  for (let i = 0; i < count; i++) {
    const u0 = Math.random() * Math.PI * 4
    const onRail = Math.random() < 0.7
    const trackVal = stripTracks[Math.floor(Math.random() * stripTracks.length)]
    const v = onRail ? trackVal * W + (Math.random() - 0.5) * 0.04 : (Math.random() * 2 - 1) * W * 0.9
    const nearEdge = Math.abs(v) > W * 0.8
    const speed = 0.3 + Math.random() * 0.36
    const size = nearEdge ? 1.6 + Math.random() * 2.2 : 1.05 + Math.random() * 1.65
    const lift = nearEdge ? (Math.random() - 0.5) * 0.05 : (Math.random() - 0.5) * 0.14
    for (let j = 0; j < SHORT; j++, k++) {
      aU0[k] = u0
      aV[k] = v
      aSpeed[k] = speed
      aSize[k] = size
      aTrail[k] = j / SHORT
      aTrailLen[k] = 0.1
      aLift[k] = lift
    }
  }
  for (let i = 0; i < COMETS; i++) {
    const u0 = Math.random() * Math.PI * 4
    const v = (Math.random() < 0.5 ? -1 : 1) * W * (0.91 + Math.random() * 0.1)
    const speed = 0.55 + Math.random() * 0.3
    const lift = (Math.random() - 0.5) * 0.1
    for (let j = 0; j < COMET_PTS; j++, k++) {
      aU0[k] = u0
      aV[k] = v
      aSpeed[k] = speed
      aSize[k] = 2.8
      aTrail[k] = j / COMET_PTS
      aTrailLen[k] = 1.5
      aLift[k] = lift
    }
  }

  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('aU0', new THREE.BufferAttribute(aU0, 1))
  g.setAttribute('aV', new THREE.BufferAttribute(aV, 1))
  g.setAttribute('aSpeed', new THREE.BufferAttribute(aSpeed, 1))
  g.setAttribute('aSize', new THREE.BufferAttribute(aSize, 1))
  g.setAttribute('aTrail', new THREE.BufferAttribute(aTrail, 1))
  g.setAttribute('aTrailLen', new THREE.BufferAttribute(aTrailLen, 1))
  g.setAttribute('aLift', new THREE.BufferAttribute(aLift, 1))
  return g
}

/**
 * Builds the 3D Möbius strip meshes, glass physical material, shadow depth override,
 * geodesic rulings, dashed v = 0 draft cut guide, boundary rails, and particle streams.
 */
export function buildStripRuntime(opts: {
  root: THREE.Group
  pixelRatio: number
  reduceMotion: boolean
  particleCount: number
  boxCount: number
  stripWidth: number
  boxDepth: number
  hoverSplit: number
  explodePreview: number
  cutMobius: boolean
}): StripRuntime {
  const { root, pixelRatio, reduceMotion, particleCount, boxCount, stripWidth: W, boxDepth: H } = opts
  const W_CUT = W * 0.68
  const disposables: { dispose: () => void }[] = []
  const track: TrackFn = (x) => (disposables.push(x), x)

  const impulsePositions = Array.from({ length: MAX_IMPULSES }, () => new THREE.Vector4(0, 0, 0, -1))
  const impulseNormals = Array.from({ length: MAX_IMPULSES }, () => new THREE.Vector4(0, 1, 0, 0))
  const hoverPosUniform = new THREE.Vector3()
  const clickPulseUniform = new THREE.Vector4(0, 0, 0, -1)
  const boxHoverUniforms = {
    uImpulses: { value: impulsePositions },
    uImpulseNormals: { value: impulseNormals },
    uImpulseDur: { value: IMPULSE_DURATION },
    uHoverPos: { value: hoverPosUniform },
    uHoverStrength: { value: 0 },
    uClickPulse: { value: clickPulseUniform },
    uMotionScale: { value: (reduceMotion ? 0.35 : 1.0) * opts.hoverSplit },
    uManualSplit: { value: opts.explodePreview },
    uLoadPhase: { value: 0 },
    uTime: { value: 0 },
    uFlicker: { value: 0 },
    uIntro: { value: 0 },
    uCut: { value: opts.cutMobius ? 1 : 0 },
    uCutRaw: { value: opts.cutMobius ? 1 : 0 },
    uCutArc: { value: new THREE.Vector2(0, opts.cutMobius ? Math.PI * 2 : 0) },
    uCutW: { value: W_CUT },
  }

  const BOXES = Math.max(12, Math.round(boxCount))
  const TAU = Math.PI * 2
  const du = TAU / BOXES
  const gap = du * 0.032

  type BoxStream = {
    pos: number[]
    uv: number[]
    boxCenter: number[]
    pieceCenter: number[]
    normal: number[]
    tanU: number[]
    tanV: number[]
    seed: number[]
    pieceIndex: number[]
    boxU: number[]
    cutData: number[]
    cutBoxS: number[]
  }
  const makeStream = (): BoxStream => ({
    pos: [],
    uv: [],
    boxCenter: [],
    pieceCenter: [],
    normal: [],
    tanU: [],
    tanV: [],
    seed: [],
    pieceIndex: [],
    boxU: [],
    cutData: [],
    cutBoxS: [],
  })
  const glassS = makeStream()
  const lineS = makeStream()
  const edgeS = makeStream()
  const loadS = makeStream()

  const bCenter = new THREE.Vector3()
  const pCenter = new THREE.Vector3()
  const bNorm = new THREE.Vector3()
  const bTanU = new THREE.Vector3()
  const bTanV = new THREE.Vector3()
  const tmpN = new THREE.Vector3()
  const tmpP = new THREE.Vector3()
  let bSeed = 0
  let curPieceIdx = 0
  let curBoxU = 0
  let curCutHalf = 1
  let curSMid = 0
  let curPieceWLocal = 0

  const pushVert = (
    s: BoxStream,
    v: THREE.Vector3,
    uCoord = 0,
    vCoord = 0,
    sVal = curSMid,
    wLocal = curPieceWLocal,
    nLocal = 0,
  ) => {
    s.pos.push(v.x, v.y, v.z)
    s.uv.push(uCoord, vCoord)
    s.boxCenter.push(bCenter.x, bCenter.y, bCenter.z)
    s.pieceCenter.push(pCenter.x, pCenter.y, pCenter.z)
    s.normal.push(bNorm.x, bNorm.y, bNorm.z)
    s.tanU.push(bTanU.x, bTanU.y, bTanU.z)
    s.tanV.push(bTanV.x, bTanV.y, bTanV.z)
    s.seed.push(bSeed)
    s.pieceIndex.push(curPieceIdx)
    s.boxU.push(curBoxU)
    s.cutData.push(sVal, wLocal, nLocal, curCutHalf)
    s.cutBoxS.push(curSMid, curPieceWLocal)
  }

  type CutPt = { pos: THREE.Vector3; s: number; wLocal: number; nLocal: number }
  const makePt = (): CutPt => ({ pos: new THREE.Vector3(), s: 0, wLocal: 0, nLocal: 0 })

  const addTriP = (s: BoxStream, a: CutPt, b: CutPt, c: CutPt) => {
    pushVert(s, a.pos, 0, 0, a.s, a.wLocal, a.nLocal)
    pushVert(s, b.pos, 1, 0, b.s, b.wLocal, b.nLocal)
    pushVert(s, c.pos, 1, 1, c.s, c.wLocal, c.nLocal)
  }
  const addQuadP = (
    s: BoxStream,
    a: CutPt,
    b: CutPt,
    c: CutPt,
    d: CutPt,
    uStart = 0,
    uEnd = 1,
  ) => {
    pushVert(s, a.pos, uStart, 0, a.s, a.wLocal, a.nLocal)
    pushVert(s, b.pos, uEnd, 0, b.s, b.wLocal, b.nLocal)
    pushVert(s, c.pos, uEnd, 1, c.s, c.wLocal, c.nLocal)
    pushVert(s, a.pos, uStart, 0, a.s, a.wLocal, a.nLocal)
    pushVert(s, c.pos, uEnd, 1, c.s, c.wLocal, c.nLocal)
    pushVert(s, d.pos, uStart, 1, d.s, d.wLocal, d.nLocal)
  }
  const addSegP = (a: CutPt, b: CutPt) => {
    pushVert(lineS, a.pos, 0, 0, a.s, a.wLocal, a.nLocal)
    pushVert(lineS, b.pos, 0, 0, b.s, b.wLocal, b.nLocal)
  }
  const setBoxPt = (u: number, vFrac: number, nLift: number, halfSign: number, out: CutPt) => {
    mobius(u, vFrac * W, out.pos)
    mobiusNormal(u, vFrac * W, tmpN)
    out.pos.addScaledVector(tmpN, nLift)
    out.s = halfSign > 0 ? u : u + TAU
    out.wLocal = halfSign > 0 ? vFrac - 0.5 : -vFrac - 0.5
    out.nLocal = halfSign * nLift
    return out
  }

  const tubeDir = new THREE.Vector3()
  const tubeSideA = new THREE.Vector3()
  const tubeSideB = new THREE.Vector3()
  const ringA = Array.from({ length: 6 }, () => makePt())
  const ringB = Array.from({ length: 6 }, () => makePt())
  const addTubeP = (s: BoxStream, pA: CutPt, pB: CutPt, rad: number) => {
    tubeDir.subVectors(pB.pos, pA.pos).normalize()
    tubeSideA.crossVectors(tubeDir, bNorm)
    if (tubeSideA.lengthSq() < 1e-5) tubeSideA.crossVectors(tubeDir, bTanV)
    tubeSideA.normalize()
    tubeSideB.crossVectors(tubeDir, tubeSideA).normalize()
    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * TAU
      const ca = Math.cos(ang) * rad
      const sa = Math.sin(ang) * rad
      ringA[k].pos.copy(pA.pos).addScaledVector(tubeSideA, ca).addScaledVector(tubeSideB, sa)
      ringA[k].s = pA.s
      ringA[k].wLocal = pA.wLocal + (tubeSideA.dot(bTanV) * ca + tubeSideB.dot(bTanV) * sa) * (curCutHalf / W)
      ringA[k].nLocal = pA.nLocal + (tubeSideA.dot(bNorm) * ca + tubeSideB.dot(bNorm) * sa) * curCutHalf

      ringB[k].pos.copy(pB.pos).addScaledVector(tubeSideA, ca).addScaledVector(tubeSideB, sa)
      ringB[k].s = pB.s
      ringB[k].wLocal = pB.wLocal + (tubeSideA.dot(bTanV) * ca + tubeSideB.dot(bTanV) * sa) * (curCutHalf / W)
      ringB[k].nLocal = pB.nLocal + (tubeSideA.dot(bNorm) * ca + tubeSideB.dot(bNorm) * sa) * curCutHalf
    }
    for (let k = 0; k < 6; k++) {
      const kn = (k + 1) % 6
      addQuadP(s, ringA[k], ringB[k], ringB[kn], ringA[kn])
    }
  }

  const toGeometry = (s: BoxStream, computeNormals = false, includeUv = false) => {
    const g = track(new THREE.BufferGeometry())
    g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3))
    if (includeUv) g.setAttribute('uv', new THREE.Float32BufferAttribute(s.uv, 2))
    g.setAttribute('aBoxCenter', new THREE.Float32BufferAttribute(s.boxCenter, 3))
    g.setAttribute('aPieceCenter', new THREE.Float32BufferAttribute(s.pieceCenter, 3))
    g.setAttribute('aBoxNormal', new THREE.Float32BufferAttribute(s.normal, 3))
    g.setAttribute('aBoxTanU', new THREE.Float32BufferAttribute(s.tanU, 3))
    g.setAttribute('aBoxTanV', new THREE.Float32BufferAttribute(s.tanV, 3))
    g.setAttribute('aBoxSeed', new THREE.Float32BufferAttribute(s.seed, 1))
    g.setAttribute('aPieceIndex', new THREE.Float32BufferAttribute(s.pieceIndex, 1))
    g.setAttribute('aBoxU', new THREE.Float32BufferAttribute(s.boxU, 1))
    g.setAttribute('aCutData', new THREE.Float32BufferAttribute(s.cutData, 4))
    g.setAttribute('aCutBoxS', new THREE.Float32BufferAttribute(s.cutBoxS, 2))
    if (computeNormals) g.computeVertexNormals()
    return g
  }

  const leftOuterProfile: [number, number][] = [
    [-0.338, H],
    [-0.82, H],
    [-0.95, 0.46 * H],
    [-1.0, 0.0],
    [-0.95, -0.46 * H],
    [-0.82, -H],
    [-0.338, -H],
  ]
  const centerLeftProfile: [number, number][] = [
    [-0.324, H],
    [-0.008, H],
    [-0.008, -H],
    [-0.324, -H],
  ]
  const centerRightProfile: [number, number][] = [
    [0.008, H],
    [0.324, H],
    [0.324, -H],
    [0.008, -H],
  ]
  const rightOuterProfile: [number, number][] = [
    [0.338, -H],
    [0.82, -H],
    [0.95, -0.46 * H],
    [1.0, 0.0],
    [0.95, 0.46 * H],
    [0.82, H],
    [0.338, H],
  ]

  const pieceDefs: {
    index: number
    cutHalf: -1 | 1
    centerV: number
    cutCenterW: number
    profile: [number, number][]
    xPairs: [number, number][]
    baffle: [number, number, number, number]
    rimSide: -1 | 0 | 1
  }[] = [
    {
      index: -1,
      cutHalf: -1,
      centerV: -0.66,
      cutCenterW: 0.16,
      profile: leftOuterProfile,
      xPairs: [
        [0, 1],
        [5, 6],
        [2, 4],
      ],
      baffle: [0, 1, 5, 6],
      rimSide: -1,
    },
    {
      index: 0,
      cutHalf: -1,
      centerV: 0,
      cutCenterW: -0.33,
      profile: centerLeftProfile,
      xPairs: [
        [0, 1],
        [2, 3],
      ],
      baffle: [0, 1, 2, 3],
      rimSide: 0,
    },
    {
      index: 0,
      cutHalf: 1,
      centerV: 0,
      cutCenterW: -0.33,
      profile: centerRightProfile,
      xPairs: [
        [0, 1],
        [2, 3],
      ],
      baffle: [0, 1, 2, 3],
      rimSide: 0,
    },
    {
      index: 1,
      cutHalf: 1,
      centerV: 0.66,
      cutCenterW: 0.16,
      profile: rightOuterProfile,
      xPairs: [
        [0, 1],
        [5, 6],
        [2, 4],
      ],
      baffle: [0, 1, 5, 6],
      rimSide: 1,
    },
  ]

  const SUB_U = 2
  const SUB_RIM = 3
  const subRing = Array.from({ length: SUB_U + 1 }, () => Array.from({ length: 7 }, () => makePt()))
  const u0Pts = subRing[0]
  const u1Pts = subRing[SUB_U]
  const eA = makePt()
  const eB = makePt()
  const lA = makePt()
  const lB = makePt()

  for (let i = 0; i < BOXES; i++) {
    const u0 = i * du + gap * 0.5
    const u1 = (i + 1) * du - gap * 0.5
    const uMid = (u0 + u1) * 0.5
    curBoxU = i / BOXES

    mobius(uMid, 0, bCenter)
    mobiusNormal(uMid, 0, bNorm)
    mobius(uMid + 0.002, 0, tmpP)
    bTanU.subVectors(tmpP, bCenter).normalize()
    mobius(uMid, 0.002, tmpP)
    bTanV.subVectors(tmpP, bCenter).normalize()
    bSeed = ((i * 73 + 19) % 97) / 97

    for (const def of pieceDefs) {
      curPieceIdx = def.index
      curCutHalf = def.cutHalf
      curSMid = def.cutHalf > 0 ? uMid : uMid + TAU
      curPieceWLocal = def.cutCenterW
      mobius(uMid, def.centerV * W, pCenter)

      const len = def.profile.length
      for (let su = 0; su <= SUB_U; su++) {
        const uVal = THREE.MathUtils.lerp(u0, u1, su / SUB_U)
        for (let k = 0; k < len; k++) {
          const [vf, nl] = def.profile[k]
          setBoxPt(uVal, vf, nl, def.cutHalf, subRing[su][k])
        }
      }

      // Curve-subdivided glass faces follow the mathematical helix without polygonal flats along the outer rim
      for (let k = 0; k < len; k++) {
        const kn = (k + 1) % len
        for (let su = 0; su < SUB_U; su++) {
          addQuadP(
            glassS,
            subRing[su][k],
            subRing[su + 1][k],
            subRing[su + 1][kn],
            subRing[su][kn],
            su / SUB_U,
            (su + 1) / SUB_U,
          )
          // Avoid harsh straight chord lines right on the curved outer nose (rimSide !== 0 at bevel crest)
          const skipNoseChord = def.rimSide !== 0 && (k === 2 || k === 3 || k === 4)
          if (!skipNoseChord) {
            addSegP(subRing[su][k], subRing[su + 1][k])
          }
        }
        addSegP(u0Pts[k], u0Pts[kn])
        addSegP(u1Pts[k], u1Pts[kn])
      }

      for (const [aIdx, bIdx] of def.xPairs) {
        addSegP(u0Pts[aIdx], u1Pts[bIdx])
        addSegP(u0Pts[bIdx], u1Pts[aIdx])
      }

      const [t0, t1, b0, b1] = def.baffle
      addQuadP(glassS, u0Pts[b0], u1Pts[t1], u1Pts[t0], u0Pts[b1])
      addSegP(u0Pts[b0], u1Pts[t1])
      addSegP(u0Pts[b1], u1Pts[t0])

      if (def.index === 0) {
        const lu0 = THREE.MathUtils.lerp(u0, u1, 0.14)
        const lu1 = THREE.MathUtils.lerp(u0, u1, 0.86)
        const lv = def.cutHalf * 0.16
        setBoxPt(lu0, lv, 0, def.cutHalf, lA)
        setBoxPt(lu1, lv, 0, def.cutHalf, lB)
        addTubeP(loadS, lA, lB, 0.017)
      }

      if (def.rimSide === 0) {
        const triDir = def.cutHalf
        const tIdx = triDir * 0.55
        curPieceIdx = tIdx
        mobius(uMid, triDir * 0.16 * W, pCenter)
        setBoxPt(u0, triDir * 0.02, triDir * 0.72 * H, def.cutHalf, eA)
        setBoxPt(u1, triDir * 0.31, triDir * 0.72 * H, def.cutHalf, eB)
        setBoxPt(uMid, triDir * 0.16, -triDir * 0.68 * H, def.cutHalf, lA)
        addTriP(glassS, eA, eB, lA)
        addSegP(eA, eB)
        addSegP(eB, lA)
        addSegP(lA, eA)
        curPieceIdx = def.index
        mobius(uMid, def.centerV * W, pCenter)
      }

      if (def.rimSide !== 0) {
        const rimV = def.rimSide
        // Smooth curved rim tubes subdivided across SUB_RIM steps so the outer boundary has zero straight facets
        for (let su = 0; su < SUB_RIM; su++) {
          const ua = THREE.MathUtils.lerp(u0, u1, su / SUB_RIM)
          const ub = THREE.MathUtils.lerp(u0, u1, (su + 1) / SUB_RIM)
          setBoxPt(ua, rimV, 0, def.cutHalf, eA)
          setBoxPt(ub, rimV, 0, def.cutHalf, eB)
          addTubeP(edgeS, eA, eB, 0.0135)
        }
        for (let su = 0; su < SUB_U; su++) {
          addTubeP(edgeS, subRing[su][2], subRing[su + 1][2], 0.0055)
          addTubeP(edgeS, subRing[su][4], subRing[su + 1][4], 0.0055)
        }
        addSegP(u0Pts[3], u0Pts[2])
        addSegP(u0Pts[3], u0Pts[4])

        setBoxPt(uMid, 0.0, H * 1.02 * def.cutHalf, def.cutHalf, eA)
        setBoxPt(uMid, rimV, H * 1.02 * def.cutHalf, def.cutHalf, eB)
        addSegP(eA, eB)
      }
    }
  }

  const { map: xAlbedoTex, roughnessMap: xRoughTex, bumpMap: xBumpTex } = buildXGlassTextures(track)

  const bindSharedUniforms = (uniforms: Record<string, THREE.IUniform>, isRim = false) => {
    uniforms.uImpulses = boxHoverUniforms.uImpulses
    uniforms.uImpulseNormals = boxHoverUniforms.uImpulseNormals
    uniforms.uImpulseDur = { value: IMPULSE_DURATION }
    uniforms.uHoverPos = boxHoverUniforms.uHoverPos
    uniforms.uHoverStrength = boxHoverUniforms.uHoverStrength
    uniforms.uClickPulse = boxHoverUniforms.uClickPulse
    uniforms.uMotionScale = boxHoverUniforms.uMotionScale
    uniforms.uManualSplit = boxHoverUniforms.uManualSplit
    uniforms.uLoadPhase = boxHoverUniforms.uLoadPhase
    uniforms.uTime = boxHoverUniforms.uTime
    uniforms.uFlicker = boxHoverUniforms.uFlicker
    uniforms.uIntro = boxHoverUniforms.uIntro
    uniforms.uCut = boxHoverUniforms.uCut
    uniforms.uCutRaw = boxHoverUniforms.uCutRaw
    uniforms.uCutArc = boxHoverUniforms.uCutArc
    uniforms.uCutW = { value: W_CUT }
    uniforms.uIsRim = { value: isRim ? 1 : 0 }
  }

  const glassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0x8be4ff),
      map: xAlbedoTex,
      emissive: new THREE.Color(0x072638),
      emissiveIntensity: 0.24,
      metalness: 0.08,
      roughness: 0.1,
      roughnessMap: xRoughTex,
      bumpMap: xBumpTex,
      bumpScale: 0.026,
      ior: 1.48,
      reflectivity: 0.98,
      transparent: true,
      opacity: 0.88,
      depthWrite: true,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      iridescence: 0.72,
      iridescenceIOR: 1.36,
      iridescenceThicknessRange: [160, 480],
      envMapIntensity: 1.55,
      side: THREE.DoubleSide,
    }),
  )
  glassMat.customProgramCacheKey = () => 'mobius-physical-glass-v3'
  glassMat.onBeforeCompile = (shader) => {
    bindSharedUniforms(shader.uniforms)
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\n${BOX_HOVER_GLSL}\nvarying float vHover;\nvarying float vLoad;\nvarying float vFresnel;\nvarying vec2 vBoxUv;`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        `vec3 _boxPos; vec3 _boxNrm; float _boxHover; float _boxLoad;\ncomputeBoxTransform(position, normal, _boxPos, _boxNrm, _boxHover, _boxLoad);\nvec3 objectNormal = _boxNrm;`,
      )
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed = _boxPos;\nvHover = _boxHover;\nvLoad = _boxLoad;\nvBoxUv = uv;\nvec3 _vN = normalize(normalMatrix * _boxNrm);\nvec3 _vD = normalize(-(modelViewMatrix * vec4(_boxPos, 1.0)).xyz);\nvFresnel = pow(1.0 - abs(dot(_vN, _vD)), 2.8);`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nuniform float uFlicker;\nvarying float vHover;\nvarying float vLoad;\nvarying float vFresnel;\nvarying vec2 vBoxUv;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float _d1 = abs(vBoxUv.x - vBoxUv.y);
        float _d2 = abs(vBoxUv.x + vBoxUv.y - 1.0);
        float _xMask = 1.0 - smoothstep(0.012, 0.04, min(_d1, _d2));
        float _fMask = 1.0 - smoothstep(0.012, 0.045, min(min(vBoxUv.x, 1.0 - vBoxUv.x), min(vBoxUv.y, 1.0 - vBoxUv.y)));
        vec3 _iceCyan = vec3(0.52, 0.94, 1.0);
        vec3 _pearl = vec3(0.95, 0.99, 1.0);
        vec3 _warmGold = vec3(1.0, 0.78, 0.42);
        vec3 _rimTint = mix(_iceCyan, mix(_pearl, _warmGold, 0.48 * vHover), clamp(vHover * 0.9 + vLoad * 0.25, 0.0, 1.0));
        vec3 _etchTint = mix(vec3(0.24, 0.68, 0.88), _rimTint, clamp(vLoad * 0.55 + vHover * 0.9, 0.0, 1.0));
        totalEmissiveRadiance += _rimTint * (vFresnel * (0.24 + vHover * 0.55) + uFlicker * (0.14 + 0.16 * vFresnel));
        totalEmissiveRadiance += _etchTint * (_xMask * (0.14 + vLoad * 0.35 + vHover * 0.65) + _fMask * (0.11 + vHover * 0.45));`,
      )
  }

  const boxesGlassMesh = new THREE.Mesh(toGeometry(glassS, true, true), glassMat)
  boxesGlassMesh.frustumCulled = false
  boxesGlassMesh.castShadow = true

  const depthMat = track(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }))
  depthMat.customProgramCacheKey = () => 'mobius-depth-v1'
  depthMat.onBeforeCompile = (shader) => {
    bindSharedUniforms(shader.uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${BOX_HOVER_GLSL}`)
      .replace(
        '#include <begin_vertex>',
        `vec3 _dpPos; vec3 _dpNrm; float _dpHv; float _dpLd;\ncomputeBoxTransform(position, aBoxNormal, _dpPos, _dpNrm, _dpHv, _dpLd);\nvec3 transformed = _dpPos;`,
      )
  }
  boxesGlassMesh.customDepthMaterial = depthMat
  root.add(boxesGlassMesh)

  const lineMat = track(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        ...boxHoverUniforms,
        uColor: { value: new THREE.Color(0x7ae2ff) },
        uHot: { value: new THREE.Color(0xeefbff) },
      },
      vertexShader: /* glsl */ `
        ${BOX_HOVER_GLSL}
        varying float vHover;
        varying float vLoad;
        void main() {
          vec3 p; vec3 n; float hv; float ld;
          computeBoxTransform(position, aBoxNormal, p, n, hv, ld);
          vHover = hv;
          vLoad = ld;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform vec3 uHot;
        varying float vHover;
        varying float vLoad;
        void main() {
          vec3 col = mix(uColor, uHot, clamp(vHover * 0.65 + vLoad * 0.45, 0.0, 1.0));
          gl_FragColor = vec4(col * (0.18 + vLoad * 0.26 + vHover * 0.46), 1.0);
        }`,
    }),
  )
  const boxesLines = new THREE.LineSegments(toGeometry(lineS, false, false), lineMat)
  boxesLines.frustumCulled = false
  root.add(boxesLines)

  const edgeMat = track(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        ...boxHoverUniforms,
        uColor: { value: new THREE.Color(0x6cd8ff) },
        uHot: { value: new THREE.Color(0xf4fcff) },
      },
      vertexShader: /* glsl */ `
        ${BOX_HOVER_GLSL}
        varying float vHover;
        varying float vLoad;
        void main() {
          vec3 p; vec3 n; float hv; float ld;
          computeBoxTransform(position, aBoxNormal, p, n, hv, ld);
          vHover = hv;
          vLoad = ld;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform vec3 uHot;
        varying float vHover;
        varying float vLoad;
        void main() {
          vec3 col = mix(uColor, uHot, clamp(0.28 + vLoad * 0.45 + vHover * 0.6, 0.0, 1.0));
          gl_FragColor = vec4(col * (0.36 + vLoad * 0.34 + vHover * 0.55), 1.0);
        }`,
    }),
  )
  const boxesEdgeMesh = new THREE.Mesh(toGeometry(edgeS, false, false), edgeMat)
  boxesEdgeMesh.frustumCulled = false
  root.add(boxesEdgeMesh)

  const loadMat = track(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(0x0b3146),
      emissive: new THREE.Color(0x1f8bc4),
      emissiveIntensity: 1.0,
      roughness: 0.25,
      metalness: 0.4,
    }),
  )
  loadMat.customProgramCacheKey = () => 'mobius-load-core-v1'
  loadMat.onBeforeCompile = (shader) => {
    bindSharedUniforms(shader.uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${BOX_HOVER_GLSL}\nvarying float vLoad;\nvarying float vHover;`)
      .replace(
        '#include <begin_vertex>',
        `vec3 _lcPos; vec3 _lcNrm; float _lcHv; float _lcLd;\ncomputeBoxTransform(position, aBoxNormal, _lcPos, _lcNrm, _lcHv, _lcLd);\nvec3 transformed = _lcPos;\nvLoad = _lcLd;\nvHover = _lcHv;`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying float vLoad;\nvarying float vHover;`)
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>\nfloat _lk = clamp(vLoad * 0.95 + vHover * 0.85, 0.0, 1.0);\ntotalEmissiveRadiance = mix(vec3(0.05, 0.24, 0.38), vec3(0.55, 0.92, 1.0), _lk) * (0.16 + _lk * 0.78);`,
      )
  }
  const loadingCoreMesh = new THREE.Mesh(toGeometry(loadS, true, false), loadMat)
  loadingCoreMesh.frustumCulled = false
  root.add(loadingCoreMesh)

  bindSharedUniforms(lineMat.uniforms, false)
  bindSharedUniforms(edgeMat.uniforms, true)

  // Invisible hit-proxy ribbon for raycasting when cutMobius loop is active
  const cutHitSegU = 180
  const cutHitPos: number[] = []
  const cutHitIdx: number[] = []
  const _hp = new THREE.Vector3()
  for (let i = 0; i <= cutHitSegU; i++) {
    const s = (i / cutHitSegU) * Math.PI * 4
    cutLoopPoint(s, -0.5, 0, W_CUT, _hp)
    cutHitPos.push(_hp.x, _hp.y, _hp.z)
    cutLoopPoint(s, 0.5, 0, W_CUT, _hp)
    cutHitPos.push(_hp.x, _hp.y, _hp.z)
  }
  for (let i = 0; i < cutHitSegU; i++) {
    const a = i * 2
    cutHitIdx.push(a, a + 2, a + 1, a + 2, a + 3, a + 1)
  }
  const cutHitGeo = track(new THREE.BufferGeometry())
  cutHitGeo.setAttribute('position', new THREE.Float32BufferAttribute(cutHitPos, 3))
  cutHitGeo.setIndex(cutHitIdx)
  cutHitGeo.computeVertexNormals()
  const cutHitMat = track(new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }))
  const cutHitMesh = new THREE.Mesh(cutHitGeo, cutHitMat)
  root.add(cutHitMesh)

  const edgeHaloMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x1f95db,
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  )
  const haloPts: THREE.Vector3[] = []
  for (let i = 0; i < 900; i++) haloPts.push(mobius((i / 900) * Math.PI * 4, W, new THREE.Vector3()))
  const haloCurve = new THREE.CatmullRomCurve3(haloPts, true)
  const edgeHaloMesh = new THREE.Mesh(track(new THREE.TubeGeometry(haloCurve, 700, 0.036, 8, true)), edgeHaloMat)
  root.add(edgeHaloMesh)

  const cutHaloMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x1f95db,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  )
  const cutHaloPts: THREE.Vector3[] = []
  for (let i = 0; i < 900; i++) cutHaloPts.push(cutLoopPoint((i / 900) * Math.PI * 4, 0.5, 0, W_CUT, new THREE.Vector3()))
  const cutHaloCurve = new THREE.CatmullRomCurve3(cutHaloPts, true)
  const cutHaloMesh = new THREE.Mesh(track(new THREE.TubeGeometry(cutHaloCurve, 700, 0.036, 8, true)), cutHaloMat)
  cutHaloMesh.visible = false
  root.add(cutHaloMesh)

  const spinePts: THREE.Vector3[] = []
  for (let i = 0; i < 400; i++) spinePts.push(mobius((i / 400) * Math.PI * 2, 0, new THREE.Vector3()))
  const spineCurve = new THREE.CatmullRomCurve3(spinePts, true)
  const spineMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x58d4ff,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  )
  const spineMesh = new THREE.Mesh(track(new THREE.TubeGeometry(spineCurve, 600, 0.0085, 5, true)), spineMat)
  root.add(spineMesh)

  const cutSpinePts: THREE.Vector3[] = []
  for (let i = 0; i < 600; i++) cutSpinePts.push(cutLoopPoint((i / 600) * Math.PI * 4, 0.0, 0, W_CUT, new THREE.Vector3()))
  const cutSpineCurve = new THREE.CatmullRomCurve3(cutSpinePts, true)
  const cutSpineMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x58d4ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  )
  const cutSpineMesh = new THREE.Mesh(track(new THREE.TubeGeometry(cutSpineCurve, 700, 0.0085, 5, true)), cutSpineMat)
  cutSpineMesh.visible = false
  root.add(cutSpineMesh)

  const particleMat = track(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uPhase: { value: 0 },
        uDir: { value: 1 },
        uPR: { value: pixelRatio },
        uColor: { value: new THREE.Color(0x4cc3f0) },
        uHot: { value: new THREE.Color(0xecfbff) },
        uR: { value: R },
        uW: { value: W },
        uCutW: { value: W_CUT },
        uSX: { value: SX },
        uCut: { value: opts.cutMobius ? 1 : 0 },
      },
      vertexShader: /* glsl */ `
        #define R_CUT_LOOP ${R_CUT.toFixed(2)}
        uniform float uPhase; uniform float uDir; uniform float uPR;
        uniform float uR; uniform float uW; uniform float uCutW; uniform float uSX; uniform float uCut;
        attribute float aU0; attribute float aV; attribute float aSpeed; attribute float aSize;
        attribute float aTrail; attribute float aTrailLen; attribute float aLift;
        varying float vAlpha;
        vec3 mob(float u, float v) {
          float c = cos(u * 0.5); float s = sin(u * 0.5); float r = uR + v * c;
          return vec3(r * cos(u) * uSX, v * s, r * sin(u));
        }
        vec3 cutMob(float s, float wLocal, float nLocal) {
          float th = s * 0.5;
          float ct = cos(th); float st = sin(th);
          vec3 center = vec3(R_CUT_LOOP * ct, 0.58 * sin(2.0 * th) + 0.16, R_CUT_LOOP * st);
          vec3 tanU = normalize(vec3(-R_CUT_LOOP * st, 1.16 * cos(2.0 * th), R_CUT_LOOP * ct));
          vec3 bRef = normalize(cross(tanU, vec3(0.0, 1.0, 0.0)));
          vec3 nRef = normalize(cross(bRef, tanU));
          vec3 dirV = bRef * ct + nRef * st;
          vec3 dirN = -bRef * st + nRef * ct;
          return center + dirV * (wLocal * uCutW) + dirN * nLocal;
        }
        void main() {
          float u = aU0 + uPhase * aSpeed - uDir * aTrail * aTrailLen;
          u = mod(u, 12.566370614);
          vec3 p = mob(u, aV);
          vec3 n = normalize(cross(mob(u + 0.002, aV) - p, mob(u, aV + 0.002) - p));
          p += n * aLift;

          if (uCut > 0.0005) {
            float h = aV >= 0.0 ? 1.0 : -1.0;
            float wLocal = (abs(aV) / max(uW, 0.01)) - 0.5;
            vec3 pCut = cutMob(u, wLocal, aLift * h);
            p = mix(p, pCut, uCut);
          }

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float f = 1.0 - aTrail;
          vAlpha = f * f;
          gl_PointSize = aSize * uPR * (0.35 + 0.65 * f) * (5.0 / -mv.z);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor; uniform vec3 uHot;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d);
          a *= a;
          vec3 col = mix(uColor, uHot, smoothstep(0.35, 1.0, a * vAlpha));
          gl_FragColor = vec4(col * a * vAlpha * 0.38, 1.0);
        }`,
    }),
  )
  const particleGeo = track(buildParticles(particleCount, W))
  const particles = new THREE.Points(particleGeo, particleMat)
  particles.frustumCulled = false
  root.add(particles)

  // Dashed 3D drafting cut line along v = 0 on top & bottom surfaces
  const DASH_SEGS = 64
  const dashPos: number[] = []
  const dashU: number[] = []
  const dA = new THREE.Vector3()
  const dB = new THREE.Vector3()
  const dN = new THREE.Vector3()
  for (let i = 0; i < DASH_SEGS; i++) {
    const u0 = (i / DASH_SEGS) * TAU
    const u1 = ((i + 0.56) / DASH_SEGS) * TAU
    mobiusNormal(u0, 0, dN)
    for (const side of [-1, 1]) {
      mobius(u0, 0, dA).addScaledVector(dN, side * H * 1.15)
      mobius(u1, 0, dB).addScaledVector(dN, side * H * 1.15)
      dashPos.push(dA.x, dA.y, dA.z, dB.x, dB.y, dB.z)
      dashU.push(u0, u1)
    }
  }
  const draftGeo = track(new THREE.BufferGeometry())
  draftGeo.setAttribute('position', new THREE.Float32BufferAttribute(dashPos, 3))
  draftGeo.setAttribute('aDashU', new THREE.Float32BufferAttribute(dashU, 1))
  const draftMat = track(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uArmed: { value: 0 },
        uCutArc: { value: new THREE.Vector2(0, 0) },
      },
      vertexShader: /* glsl */ `
        attribute float aDashU;
        varying float vDashU;
        void main() {
          vDashU = aDashU;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uArmed;
        uniform vec2 uCutArc;
        varying float vDashU;
        void main() {
          float relU = mod(vDashU - uCutArc.x + 6.2831853, 6.2831853);
          float unsliced = 1.0 - step(0.002, uCutArc.y) * (1.0 - step(uCutArc.y, relU));
          float pulse = 0.55 + 0.45 * sin(uTime * 4.5 + vDashU * 6.0);
          vec3 col = mix(vec3(0.24, 0.72, 0.94), vec3(1.0, 0.78, 0.34), uArmed * 0.85);
          float alpha = unsliced * mix(0.16, 0.88 * pulse, uArmed);
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(col * alpha, 1.0);
        }`,
    }),
  )
  const draftLines = new THREE.LineSegments(draftGeo, draftMat)
  draftLines.frustumCulled = false
  root.add(draftLines)

  return {
    boxesGlassMesh,
    cutHitMesh,
    boxesLines,
    boxesEdgeMesh,
    draftLines,
    draftMat,
    loadingCoreMesh,
    edgeHaloMesh,
    edgeHaloMat,
    cutHaloMesh,
    cutHaloMat,
    spineMesh,
    spineMat,
    cutSpineMesh,
    cutSpineMat,
    particles,
    particleMat,
    impulsePositions,
    impulseNormals,
    hoverPosUniform,
    clickPulseUniform,
    boxHoverUniforms,
    dispose: () => {
      root.remove(
        boxesGlassMesh,
        cutHitMesh,
        boxesLines,
        boxesEdgeMesh,
        draftLines,
        loadingCoreMesh,
        edgeHaloMesh,
        cutHaloMesh,
        spineMesh,
        cutSpineMesh,
        particles,
      )
      disposables.forEach((d) => d.dispose())
    },
  }
}
