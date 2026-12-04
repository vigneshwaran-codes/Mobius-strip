'use client'

import React, { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'

import {
  R,
  advanceCutArc,
  buildCenterlineSamples,
  closestCenterU,
  computeCutProgress,
  computeHologramFlicker,
  computeResponsiveCameraScale,
  cutLoopPoint,
  mobius,
  mobiusNormal,
  type CutStage,
} from '@/lib/mobius-math'
import { buildHoloMat } from './mobius/holo-mat'
import { buildStripRuntime } from './mobius/strip-runtime'
import {
  IMPULSE_DURATION,
  MAX_IMPULSES,
  type CutMode,
  type MobiusSceneProps,
  type StripRuntime,
  type ViewName,
} from './mobius/types'
import {
  buildCutSparkRig,
  buildKnifeRig,
  buildShockwaveRig,
  buildSpaceField,
  buildStudioPMREM,
} from './mobius/vfx-rigs'

export type { CutMode, ViewName }

const O = new THREE.Vector3(0, 0.14, 0)
const VIEWS: Record<ViewName, { pos: THREE.Vector3; target: THREE.Vector3 }> = {
  hero: { pos: new THREE.Vector3(0, 2.05, 6.85), target: O },
  perspective: { pos: new THREE.Vector3(4.35, 2.85, 5.45), target: new THREE.Vector3(0, 0.25, 0) },
  detail: { pos: new THREE.Vector3(-1.45, 1.38, 2.85), target: new THREE.Vector3(-1.95, 0.6, 0.45) },
  top: { pos: new THREE.Vector3(0, 7.8, 0.01), target: new THREE.Vector3(0, 0.05, 0) },
  tour: { pos: new THREE.Vector3(2.8, 2.38, 5.95), target: O },
}

const _retCutTmp = new THREE.Vector3()

/**
 * Interactive WebGL Three.js canvas orchestrating the Möbius strip,
 * 3D scissor cut interaction, spark VFX, projection mat, and camera choreography.
 */
export function MobiusScene(props: MobiusSceneProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const live = useRef(props)
  live.current = props
  const viewRef = useRef<{ name: ViewName; nonce: number }>({ name: props.view, nonce: -1 })
  const introRef = useRef<number>(-1)

  const sceneCtxRef = useRef<{
    root: THREE.Group
    camera: THREE.PerspectiveCamera
    pixelRatio: number
    reduceMotion: boolean
    strip: StripRuntime | null
    impulseSlot: number
    lastImpulsePos: THREE.Vector3
    targetHoverPos: THREE.Vector3
    hoverTargetStrength: number
  } | null>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    const pixelRatio = Math.min(window.devicePixelRatio, 2)
    renderer.setPixelRatio(pixelRatio)
    renderer.setClearColor(0x000000, 1)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 0.98
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    host.appendChild(renderer.domElement)
    renderer.domElement.style.display = 'block'

    const scene = new THREE.Scene()
    scene.fog = new THREE.FogExp2(0x000000, 0.024)

    const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 200)
    camera.position.copy(VIEWS.hero.pos)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.06
    controls.minDistance = 2.2
    controls.maxDistance = 14
    controls.enableRotate = false
    controls.enablePan = false
    controls.target.copy(O)

    const root = new THREE.Group()
    root.position.y = 0.66
    root.rotation.set(0.24, 0, -0.22)
    scene.add(root)

    const envDisposables: { dispose: () => void }[] = []
    const trackEnv = <T extends { dispose: () => void }>(x: T) => (envDisposables.push(x), x)

    scene.environment = trackEnv(buildStudioPMREM(renderer))
    scene.environmentIntensity = 0.92

    const keySpot = new THREE.SpotLight(0xdff6ff, 24, 22, Math.PI * 0.36, 0.65, 1.15)
    keySpot.position.set(1.2, 6.4, 2.4)
    keySpot.target.position.set(0, -1.6, 0)
    keySpot.castShadow = true
    keySpot.shadow.mapSize.set(2048, 2048)
    keySpot.shadow.camera.near = 1.5
    keySpot.shadow.camera.far = 14
    keySpot.shadow.bias = -0.0005
    keySpot.shadow.normalBias = 0.025
    keySpot.shadow.radius = 4
    scene.add(keySpot, keySpot.target)
    trackEnv(keySpot)

    const rimCool = trackEnv(new THREE.DirectionalLight(0x52c8ff, 1.25))
    rimCool.position.set(-5.2, 3.2, -4.5)
    scene.add(rimCool)

    const fillWarm = trackEnv(new THREE.DirectionalLight(0xffcf9e, 0.38))
    fillWarm.position.set(5.4, 2.4, 4.2)
    scene.add(fillWarm)

    const coreLight = trackEnv(new THREE.PointLight(0x3ad8ff, 0.95, 9.5, 1.5))
    root.add(coreLight)

    const holoMatRig = buildHoloMat(pixelRatio, trackEnv)
    scene.add(holoMatRig.group)

    const knifeRig = buildKnifeRig(trackEnv)
    knifeRig.group.visible = false
    root.add(knifeRig.group)

    const sparkRig = buildCutSparkRig(pixelRatio, trackEnv)
    root.add(sparkRig.points)

    const shockRig = buildShockwaveRig(trackEnv)
    root.add(shockRig.mesh)

    const centerSamples = buildCenterlineSamples(128)
    const spaceField = buildSpaceField(pixelRatio, trackEnv)
    scene.add(spaceField.points)

    const reticle = new THREE.Group()
    {
      const mat = trackEnv(
        new THREE.MeshBasicMaterial({ color: 0x9ff2ff, transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
      )
      reticle.add(new THREE.Mesh(trackEnv(new THREE.RingGeometry(0.15, 0.172, 48)), mat))
      reticle.add(new THREE.Mesh(trackEnv(new THREE.RingGeometry(0.06, 0.075, 32)), mat))
      const tick = trackEnv(new THREE.PlaneGeometry(0.012, 0.07))
      for (let k = 0; k < 4; k++) {
        const t = new THREE.Mesh(tick, mat)
        const a = (k / 4) * Math.PI * 2
        t.position.set(Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0)
        t.rotation.z = a + Math.PI / 2
        reticle.add(t)
      }
      mobius(0.12, live.current.stripWidth * 0.15, reticle.position)
      root.add(reticle)
    }

    const composer = new EffectComposer(renderer)
    composer.addPass(new RenderPass(scene, camera))
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), live.current.bloom, 0.22, 0.88)
    composer.addPass(bloomPass)
    composer.addPass(new OutputPass())

    let viewportAspect = 16 / 9
    const resize = () => {
      const w = host.clientWidth || 1
      const h = host.clientHeight || 1
      viewportAspect = w / h
      renderer.setSize(w, h, false)
      renderer.domElement.style.width = '100%'
      renderer.domElement.style.height = '100%'
      composer.setSize(w, h)
      bloomPass.resolution.set(w, h)
      camera.aspect = viewportAspect
      camera.fov = THREE.MathUtils.clamp(40 + Math.max(0, 1 - viewportAspect) * 24, 40, 62)
      camera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(host)
    resize()

    const _posePos = new THREE.Vector3()
    const _poseTarget = new THREE.Vector3()
    const getResponsivePose = (vName: ViewName, cutMorph: number) => {
      const base = VIEWS[vName]
      const totalScale = computeResponsiveCameraScale(viewportAspect, cutMorph)
      _poseTarget.copy(base.target)
      if (viewportAspect < 0.85) _poseTarget.y -= 0.36
      _posePos.subVectors(base.pos, base.target).multiplyScalar(totalScale).add(_poseTarget)
      return { pos: _posePos, target: _poseTarget }
    }

    const ctx = {
      root,
      camera,
      pixelRatio,
      reduceMotion,
      strip: null as StripRuntime | null,
      impulseSlot: 0,
      lastImpulsePos: new THREE.Vector3(999, 999, 999),
      targetHoverPos: new THREE.Vector3(),
      hoverTargetStrength: 0,
    }
    sceneCtxRef.current = ctx

    const raycaster = new THREE.Raycaster()
    const pointerNDC = new THREE.Vector2()
    const hitLocalPos = new THREE.Vector3()
    const hitLocalNorm = new THREE.Vector3()
    const camLocalPos = new THREE.Vector3()
    const toCamLocal = new THREE.Vector3()
    let isPointerInside = false
    let isPointerDown = false
    let pointerDownOnStrip = false
    let isHoveringStrip = false
    let lastDragX = 0
    let lastDragY = 0
    let downX = 0
    let downY = 0
    let targetRotX = 0.24
    let targetRotY = 0
    let parallaxTargetX = 0
    let parallaxTargetY = 0
    let parallaxCurX = 0
    let parallaxCurY = 0
    const hoverNorm = new THREE.Vector3(0, 1, 0)
    const _retUp = new THREE.Vector3(0, 0, 1)
    const _retQuat = new THREE.Quaternion()

    let cutArcState = {
      cutArcMin: 0,
      cutArcSpan: live.current.cutMode === 'cut' ? Math.PI * 2 : 0,
      cutTipU: 0,
      prevKnifeU: null as number | null,
    }
    let knifeOnStrip = false
    let snipPhase = 0
    let unfoldT = live.current.cutMode === 'cut' ? 1 : 0
    let shockTriggered = live.current.cutMode === 'cut'
    let lastReportPct = -1
    let lastReportStage: CutStage = live.current.cutMode === 'cut' ? 3 : 0
    const _knifePos = new THREE.Vector3()
    const _knifeTanU = new THREE.Vector3()
    const _knifeTanV = new THREE.Vector3()
    const _knifeNorm = new THREE.Vector3()
    const _knifeMat4 = new THREE.Matrix4()

    const pushHoverImpulse = (localPos: THREE.Vector3, localNorm: THREE.Vector3) => {
      const s = ctx.strip
      if (!s) return
      s.impulsePositions[ctx.impulseSlot].set(localPos.x, localPos.y, localPos.z, 0)
      s.impulseNormals[ctx.impulseSlot].set(localNorm.x, localNorm.y, localNorm.z, 1)
      ctx.impulseSlot = (ctx.impulseSlot + 1) % MAX_IMPULSES
      ctx.lastImpulsePos.copy(localPos)
    }

    const _localRay = new THREE.Ray()
    const _rayMatInv = new THREE.Matrix4()
    const _closestPt = new THREE.Vector3()

    const findFallbackBandHit = (clientX: number, clientY: number) => {
      const s = ctx.strip
      if (!s || s.boxHoverUniforms.uCut.value >= 0.5) return false
      const rect = renderer.domElement.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return false
      pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1
      pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointerNDC, camera)

      root.updateMatrixWorld()
      _rayMatInv.copy(root.matrixWorld).invert()
      _localRay.copy(raycaster.ray).applyMatrix4(_rayMatInv)

      let bestDistSq = Infinity
      let bestU = 0
      for (let i = 0; i < centerSamples.length; i++) {
        const sp = centerSamples[i]
        const dSq = _localRay.distanceSqToPoint(sp.pos)
        if (dSq < bestDistSq) {
          bestDistSq = dSq
          bestU = sp.u
        }
      }

      const maxRadius = Math.max(1.05, live.current.stripWidth * 1.15)
      if (bestDistSq > maxRadius * maxRadius) return false

      mobius(bestU, 0, _closestPt)
      hitLocalPos.copy(_closestPt)
      mobiusNormal(bestU, 0, hitLocalNorm)
      camLocalPos.copy(camera.position)
      root.worldToLocal(camLocalPos)
      toCamLocal.subVectors(camLocalPos, hitLocalPos)
      if (hitLocalNorm.dot(toCamLocal) < 0) hitLocalNorm.negate()
      return true
    }

    const updatePointerHit = (
      clientX: number,
      clientY: number,
      triggerMoveImpulse: boolean,
      allowBandFallback = false,
    ) => {
      const s = ctx.strip
      if (!s) return false
      const rect = renderer.domElement.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return false
      pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1
      pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1

      raycaster.setFromCamera(pointerNDC, camera)
      const hitTarget = s.boxHoverUniforms.uCut.value >= 0.5 ? s.cutHitMesh : s.boxesGlassMesh
      const hits = raycaster.intersectObject(hitTarget, false)
      let hasHit = false

      if (hits.length > 0) {
        const hit = hits[0]
        root.updateMatrixWorld()
        hitLocalPos.copy(hit.point)
        root.worldToLocal(hitLocalPos)

        if (hit.face) {
          hitLocalNorm.copy(hit.face.normal).normalize()
          camLocalPos.copy(camera.position)
          root.worldToLocal(camLocalPos)
          toCamLocal.subVectors(camLocalPos, hitLocalPos)
          if (hitLocalNorm.dot(toCamLocal) < 0) hitLocalNorm.negate()
        } else {
          hitLocalNorm.set(0, 1, 0)
        }
        hasHit = true
      } else if (allowBandFallback) {
        hasHit = findFallbackBandHit(clientX, clientY)
      }

      if (hasHit) {
        ctx.targetHoverPos.copy(hitLocalPos)
        hoverNorm.lerp(hitLocalNorm, 0.45).normalize()
        ctx.hoverTargetStrength = 1

        if (live.current.cutMode === 'knife' && unfoldT <= 0.001) {
          const { u } = closestCenterU(hitLocalPos, centerSamples)
          knifeOnStrip = true
          renderer.domElement.style.cursor = 'crosshair'
          const next = advanceCutArc(cutArcState, u)
          cutArcState = next.state
          if (next.deltaSpan > 0) {
            snipPhase += next.deltaSpan * 18
            mobius(cutArcState.cutTipU, 0, _knifePos)
            mobius(cutArcState.cutTipU + 0.004, 0, _knifeTanU).sub(_knifePos).normalize()
            mobiusNormal(cutArcState.cutTipU, 0, _knifeNorm)
            sparkRig.emit(_knifePos, _knifeTanU, _knifeNorm, 6)
          }
        } else {
          knifeOnStrip = false
          renderer.domElement.style.cursor = 'pointer'
          if (!isHoveringStrip || (triggerMoveImpulse && hitLocalPos.distanceTo(ctx.lastImpulsePos) > 0.24)) {
            pushHoverImpulse(hitLocalPos, hitLocalNorm)
          }
        }
        isHoveringStrip = true
        return true
      }

      isHoveringStrip = false
      knifeOnStrip = false
      if (!isPointerDown) {
        cutArcState = { ...cutArcState, prevKnifeU: null }
      }
      ctx.hoverTargetStrength = 0
      renderer.domElement.style.cursor = ''
      return false
    }

    const onPointerMove = (e: PointerEvent) => {
      isPointerInside = true
      const rect = renderer.domElement.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        parallaxTargetX = THREE.MathUtils.clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1)
        parallaxTargetY = THREE.MathUtils.clamp(-(((e.clientY - rect.top) / rect.height) * 2 - 1), -1, 1)
      }
      const isTouchLike = e.pointerType !== 'mouse'
      const knifeManualSlice = live.current.cutMode === 'knife' && unfoldT <= 0.001

      if (isPointerDown) {
        if (knifeManualSlice && pointerDownOnStrip) {
          // When dragging directly on the strip in Knife mode (touch, pen, or mouse), manually slice along v = 0
          updatePointerHit(e.clientX, e.clientY, true, true)
          return
        }

        const dx = e.clientX - lastDragX
        const dy = e.clientY - lastDragY
        lastDragX = e.clientX
        lastDragY = e.clientY
        targetRotY += dx * 0.008
        targetRotX = THREE.MathUtils.clamp(targetRotX + dy * 0.006, -0.58, 0.72)
        renderer.domElement.style.cursor = 'grabbing'

        // Keep glass cells flexing under finger drag on touch/pen devices
        if (isTouchLike) {
          updatePointerHit(e.clientX, e.clientY, true, true)
        }
      } else {
        updatePointerHit(e.clientX, e.clientY, true, knifeManualSlice)
      }
    }
    const onPointerDown = (e: PointerEvent) => {
      isPointerInside = true
      isPointerDown = true
      lastDragX = e.clientX
      lastDragY = e.clientY
      downX = e.clientX
      downY = e.clientY
      const isTouchLike = e.pointerType !== 'mouse'
      const knifeManualSlice = live.current.cutMode === 'knife' && unfoldT <= 0.001
      pointerDownOnStrip = updatePointerHit(e.clientX, e.clientY, true, isTouchLike || knifeManualSlice)
      if (!(knifeManualSlice && pointerDownOnStrip)) {
        renderer.domElement.style.cursor = 'grabbing'
      }
    }
    const onPointerUp = (e: PointerEvent) => {
      const wasDownOnStrip = pointerDownOnStrip
      isPointerDown = false
      pointerDownOnStrip = false
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY)
      const tapThreshold = e.pointerType !== 'mouse' ? 12 : 6
      if (moved < tapThreshold && isPointerInside) {
        const hitOk = updatePointerHit(e.clientX, e.clientY, true) || wasDownOnStrip
        if (hitOk && ctx.strip) {
          ctx.strip.clickPulseUniform.set(hitLocalPos.x, hitLocalPos.y, hitLocalPos.z, 0.001)
        }
      } else if (e.pointerType === 'mouse' && isPointerInside) {
        updatePointerHit(e.clientX, e.clientY, false)
      } else {
        isHoveringStrip = false
        knifeOnStrip = false
        cutArcState = { ...cutArcState, prevKnifeU: null }
        ctx.hoverTargetStrength = 0
        renderer.domElement.style.cursor = ''
      }
    }
    const onPointerLeave = () => {
      isPointerInside = false
      isPointerDown = false
      pointerDownOnStrip = false
      isHoveringStrip = false
      knifeOnStrip = false
      parallaxTargetX = 0
      parallaxTargetY = 0
      cutArcState = { ...cutArcState, prevKnifeU: null }
      ctx.hoverTargetStrength = 0
      renderer.domElement.style.cursor = ''
    }

    renderer.domElement.addEventListener('pointermove', onPointerMove)
    renderer.domElement.addEventListener('pointerdown', onPointerDown)
    renderer.domElement.addEventListener('pointerup', onPointerUp)
    renderer.domElement.addEventListener('pointercancel', onPointerLeave)
    renderer.domElement.addEventListener('pointerleave', onPointerLeave)

    const clock = new THREE.Clock()
    let phase = 0
    let loadPhase = 0
    let motionTime = 0
    let introStart = -1
    let dir = 1
    let lastPlaying = live.current.autoRotate
    let prevCutZoom = 0
    let raf = 0
    const INTRO_START_POS = new THREE.Vector3(-2.4, 0.2, 8.1)
    const INTRO_START_TARGET = new THREE.Vector3(0, -0.75, 0)
    const _tourPos = new THREE.Vector3()
    const _tourTarget = new THREE.Vector3()
    let tween: {
      from: THREE.Vector3
      to: THREE.Vector3
      fromT: THREE.Vector3
      toT: THREE.Vector3
      t0: number
      dur: number
    } | null = null

    const loop = () => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(clock.getDelta(), 0.05)
      const t = clock.elapsedTime
      const p = live.current

      if (p.autoRotate && !lastPlaying && ctx.strip) {
        ctx.strip.clickPulseUniform.set(R, 0, 0, 0.001)
      }
      lastPlaying = p.autoRotate

      const TAU = Math.PI * 2
      if (p.cutMode === 'idle') {
        shockTriggered = false
        if (unfoldT > 0) unfoldT = Math.max(0, unfoldT - dt / 1.9)
        else if (cutArcState.cutArcSpan > 0) {
          cutArcState = { ...cutArcState, cutArcSpan: Math.max(0, cutArcState.cutArcSpan - dt * 4.5) }
        }
      } else if (p.cutMode === 'auto') {
        if (cutArcState.cutArcSpan < TAU) {
          const autoSpeed = reduceMotion ? TAU / 1.1 : TAU / 4.2
          const nextSpan = Math.min(TAU, cutArcState.cutArcSpan + dt * autoSpeed)
          const tipU = (cutArcState.cutArcMin + nextSpan) % TAU
          cutArcState = { ...cutArcState, cutArcSpan: nextSpan, cutTipU: tipU }
          snipPhase += dt * 16
          mobius(tipU, 0, _knifePos)
          mobius(tipU + 0.004, 0, _knifeTanU).sub(_knifePos).normalize()
          mobiusNormal(tipU, 0, _knifeNorm)
          if (Math.random() < 0.72) sparkRig.emit(_knifePos, _knifeTanU, _knifeNorm, 2)
        } else {
          if (!shockTriggered) {
            shockTriggered = true
            shockRig.trigger()
          }
          unfoldT = Math.min(1, unfoldT + dt / (reduceMotion ? 1.0 : 3.4))
          if (unfoldT >= 1) p.onCutComplete?.()
        }
      } else if (p.cutMode === 'knife') {
        if (cutArcState.cutArcSpan >= TAU * 0.94) {
          cutArcState = { ...cutArcState, cutArcSpan: TAU }
          if (!shockTriggered) {
            shockTriggered = true
            shockRig.trigger()
          }
          unfoldT = Math.min(1, unfoldT + dt / (reduceMotion ? 1.0 : 3.4))
          if (unfoldT >= 1) p.onCutComplete?.()
        }
      } else if (p.cutMode === 'cut') {
        cutArcState = { ...cutArcState, cutArcSpan: TAU }
        unfoldT = Math.min(1, unfoldT + dt / (reduceMotion ? 1.0 : 3.4))
      }

      const sliceRatio = cutArcState.cutArcSpan / TAU
      const cutRaw = sliceRatio * 0.32 + unfoldT * 0.68
      const cutMorph = THREE.MathUtils.smoothstep(unfoldT, 0.04, 0.96)
      const { pct, stage: nextStage } = computeCutProgress(cutArcState.cutArcSpan, unfoldT)
      if (pct !== lastReportPct || nextStage !== lastReportStage) {
        lastReportPct = pct
        lastReportStage = nextStage
        p.onCutProgress?.(pct, nextStage)
      }

      const showKnife =
        (p.cutMode === 'auto' && cutArcState.cutArcSpan < TAU) ||
        (p.cutMode === 'knife' && cutArcState.cutArcSpan < TAU * 0.94)
      knifeRig.group.visible = showKnife
      if (showKnife) {
        mobius(cutArcState.cutTipU, 0, _knifePos)
        mobius(cutArcState.cutTipU + 0.004, 0, _knifeTanU).sub(_knifePos).normalize()
        mobiusNormal(cutArcState.cutTipU, 0, _knifeNorm)
        _knifeTanV.crossVectors(_knifeNorm, _knifeTanU).normalize()
        _knifeMat4.makeBasis(_knifeTanU, _knifeNorm, _knifeTanV)
        knifeRig.group.position.copy(_knifePos)
        knifeRig.group.quaternion.setFromRotationMatrix(_knifeMat4)
        knifeRig.setSnip(0.08 + Math.abs(Math.sin(snipPhase)) * 0.28)
      }

      if (introRef.current !== p.introNonce) {
        introRef.current = p.introNonce
        introStart = t
        if (!reduceMotion) {
          camera.position.copy(INTRO_START_POS)
          controls.target.copy(INTRO_START_TARGET)
          const destView = p.view === 'tour' ? 'hero' : p.view
          const destPose = getResponsivePose(destView, cutMorph)
          tween = {
            from: INTRO_START_POS.clone(),
            to: destPose.pos.clone(),
            fromT: INTRO_START_TARGET.clone(),
            toT: destPose.target.clone(),
            t0: t,
            dur: 2.2,
          }
          targetRotX = 0.24
          targetRotY = -0.65
          root.rotation.y = targetRotY
        }
      }

      if (viewRef.current.nonce !== p.viewNonce) {
        viewRef.current = { name: p.view, nonce: p.viewNonce }
        if (p.viewNonce > 0) {
          const destPose = getResponsivePose(p.view, cutMorph)
          tween = {
            from: camera.position.clone(),
            to: destPose.pos.clone(),
            fromT: controls.target.clone(),
            toT: destPose.target.clone(),
            t0: t,
            dur: 0.72,
          }
        }
      }
      if (tween) {
        const k = Math.min((t - tween.t0) / tween.dur, 1)
        const e = 1 - Math.pow(1 - k, 3)
        camera.position.lerpVectors(tween.from, tween.to, e)
        controls.target.lerpVectors(tween.fromT, tween.toT, e)
        if (k >= 1) tween = null
      } else if (Math.abs(cutMorph - prevCutZoom) > 0.0005 && p.view !== 'tour') {
        const oldF = 1 + prevCutZoom * 0.24
        const newF = 1 + cutMorph * 0.24
        camera.position.sub(controls.target).multiplyScalar(newF / oldF).add(controls.target)
      }
      prevCutZoom = cutMorph

      const introDur = 2.3
      const introProgress =
        introStart < 0 || reduceMotion ? 1 : Math.min(Math.max((t - introStart) / introDur, 0), 1)
      const introEase = 1 - Math.pow(1 - introProgress, 3)
      const introAmount = Math.max(0, 1 - introEase)

      const holdForKnife = p.cutMode === 'knife' && isHoveringStrip
      if (p.autoRotate && !reduceMotion) {
        motionTime += dt
        if (!isPointerDown && !holdForKnife) targetRotY += dt * 0.62
      }

      if (p.view === 'tour' && !tween && !isPointerDown && p.autoRotate && !reduceMotion) {
        const tourScale = computeResponsiveCameraScale(viewportAspect, cutMorph)
        const theta = motionTime * 0.34
        const rad = (6.05 + Math.sin(motionTime * 0.48) * 1.1) * tourScale
        const camY = (1.95 + Math.sin(motionTime * 0.62) * 1.75) * (viewportAspect < 0.95 ? 1.15 : 1.0)
        _tourPos.set(Math.sin(theta) * rad, camY, Math.cos(theta) * rad)
        _tourTarget.set(Math.sin(motionTime * 0.32) * 0.35, -0.08 + Math.cos(motionTime * 0.45) * 0.18, 0)
        camera.position.lerp(_tourPos, Math.min(dt * 2.6, 1))
        controls.target.lerp(_tourTarget, Math.min(dt * 2.6, 1))
      }

      const floatY = p.autoRotate && !reduceMotion ? Math.sin(motionTime * 1.05) * 0.08 * introEase : 0
      const breathX = p.autoRotate && !reduceMotion ? Math.sin(motionTime * 0.62) * 0.14 * introEase : 0
      const breathZ = p.autoRotate && !reduceMotion ? Math.cos(motionTime * 0.48) * 0.07 * introEase : 0

      root.position.y = THREE.MathUtils.lerp(-1.35, 0.66, introEase) + floatY
      root.scale.setScalar(THREE.MathUtils.lerp(0.56, 1.0, introEase))
      root.rotation.y += (targetRotY - root.rotation.y) * Math.min(dt * 8, 1)
      root.rotation.x += (targetRotX + breathX - root.rotation.x) * Math.min(dt * 8, 1)
      root.rotation.z += (-0.22 + breathZ - root.rotation.z) * Math.min(dt * 8, 1)
      controls.update()

      const targetDir = p.flowDirection === 'forward' ? 1 : -1
      dir += (targetDir - dir) * Math.min(dt * 4, 1)
      const speedScale = p.autoRotate ? (reduceMotion ? 0.25 : 1) : 0
      phase += dt * dir * p.flowSpeed * speedScale
      loadPhase = (loadPhase + dt * (0.28 + 0.16 * p.flowSpeed) * speedScale * dir + 10) % 1

      const s = ctx.strip
      const cutVal = cutMorph

      if (s) {
        s.boxesGlassMesh.visible = p.showGlass
        s.boxesLines.visible = p.showLattice
        s.boxesEdgeMesh.visible = p.showEdge
        s.draftLines.visible = cutVal < 0.12 && (p.cutMode === 'knife' || p.cutMode === 'auto' || p.showLattice)
        s.edgeHaloMesh.visible = p.showEdge && cutVal < 0.99
        s.cutHaloMesh.visible = p.showEdge && cutVal > 0.01
        s.spineMesh.visible = (p.showLattice || p.showEdge) && cutVal < 0.99
        s.cutSpineMesh.visible = (p.showLattice || p.showEdge) && cutVal > 0.01
        s.loadingCoreMesh.visible = p.showGlass || p.showLattice
        s.particles.visible = p.showParticles

        s.particleMat.uniforms.uPhase.value = phase
        s.particleMat.uniforms.uDir.value = dir >= 0 ? 1 : -1
        s.particleMat.uniforms.uCut.value = cutVal

        for (let i = 0; i < MAX_IMPULSES; i++) {
          if (s.impulsePositions[i].w >= 0) {
            s.impulsePositions[i].w += dt
            if (s.impulsePositions[i].w >= IMPULSE_DURATION) s.impulsePositions[i].w = -1
          }
        }
        s.hoverPosUniform.lerp(ctx.targetHoverPos, Math.min(dt * 14, 1))
        s.boxHoverUniforms.uHoverStrength.value +=
          (ctx.hoverTargetStrength - s.boxHoverUniforms.uHoverStrength.value) * Math.min(dt * 9, 1)
        if (s.clickPulseUniform.w > 0) {
          s.clickPulseUniform.w += dt
          if (s.clickPulseUniform.w > 2.2) s.clickPulseUniform.w = -1
        }
        s.boxHoverUniforms.uMotionScale.value = (reduceMotion ? 0.35 : 1.0) * p.hoverSplit
        s.boxHoverUniforms.uManualSplit.value +=
          (p.explodePreview - s.boxHoverUniforms.uManualSplit.value) * Math.min(dt * 7, 1)
        const flickerVal = computeHologramFlicker(motionTime, p.autoRotate && !reduceMotion && introEase > 0.95)
        s.boxHoverUniforms.uLoadPhase.value = loadPhase
        s.boxHoverUniforms.uTime.value = motionTime
        s.boxHoverUniforms.uFlicker.value = flickerVal
        s.boxHoverUniforms.uIntro.value = introAmount
        s.boxHoverUniforms.uCut.value = cutVal
        s.boxHoverUniforms.uCutRaw.value = cutRaw
        s.boxHoverUniforms.uCutArc.value.set(cutArcState.cutArcMin, cutArcState.cutArcSpan)

        s.draftMat.uniforms.uTime.value = t
        s.draftMat.uniforms.uArmed.value = p.cutMode === 'knife' || p.cutMode === 'auto' ? 1 : 0
        s.draftMat.uniforms.uCutArc.value.set(cutArcState.cutArcMin, cutArcState.cutArcSpan)

        const haloPulse = 0.045 + Math.sin(motionTime * 1.6) * 0.012 + flickerVal * 0.14
        const seamLaserBoost = cutArcState.cutArcSpan > 0.01 && unfoldT < 0.5 ? 0.45 : 0
        s.edgeHaloMat.opacity = haloPulse * (1 - cutVal)
        s.cutHaloMat.opacity = haloPulse * cutVal
        s.spineMat.opacity = (0.16 + flickerVal * 0.22) * (1 - cutVal) + seamLaserBoost
        s.spineMat.color.setHex(seamLaserBoost > 0.1 ? 0xffbf5e : 0x8ee8ff)
        s.cutSpineMat.opacity = (0.16 + flickerVal * 0.22) * cutVal
      }

      if (s && s.boxHoverUniforms.uHoverStrength.value > 0.05 && p.cutMode !== 'knife') {
        reticle.visible = true
        reticle.position.lerp(s.hoverPosUniform, Math.min(dt * 18, 1))
        reticle.position.addScaledVector(hoverNorm, 0.06)
        _retQuat.setFromUnitVectors(_retUp, hoverNorm)
        reticle.quaternion.slerp(_retQuat, Math.min(dt * 14, 1))
        reticle.scale.setScalar(0.85 + 0.3 * s.boxHoverUniforms.uHoverStrength.value)
      } else if (p.cutMode === 'knife' || p.cutMode === 'auto') {
        reticle.visible = false
      } else {
        reticle.visible = true
        mobius(0.12, p.stripWidth * 0.15, reticle.position)
        if (cutVal > 0.001) {
          cutLoopPoint(0.12, 0.0, 0.0, p.stripWidth * 0.68, _retCutTmp)
          reticle.position.lerp(_retCutTmp, cutVal)
        }
        reticle.quaternion.copy(camera.quaternion)
        reticle.scale.setScalar(0.75)
      }
      sparkRig.update(dt)
      shockRig.update(dt)
      bloomPass.strength = p.bloom
      holoMatRig.projectionGroup.visible = p.showProjection
      holoMatRig.update(motionTime, cutVal)
      const desiredPx = reduceMotion ? 0 : parallaxTargetX * 0.65 + Math.sin(targetRotY * 0.45) * 0.55
      const desiredPy = reduceMotion ? 0 : parallaxTargetY * 0.55 + (targetRotX - 0.24) * 0.75
      parallaxCurX += (desiredPx - parallaxCurX) * Math.min(dt * 4.5, 1)
      parallaxCurY += (desiredPy - parallaxCurY) * Math.min(dt * 4.5, 1)
      spaceField.update(motionTime, parallaxCurX, parallaxCurY)
      reticle.children[0].rotation.z = motionTime * 0.75

      composer.render()
      if (!didSignalReady) {
        didSignalReady = true
        p.onReady?.()
      }
    }
    let didSignalReady = false
    loop()

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      renderer.domElement.removeEventListener('pointermove', onPointerMove)
      renderer.domElement.removeEventListener('pointerdown', onPointerDown)
      renderer.domElement.removeEventListener('pointerup', onPointerUp)
      renderer.domElement.removeEventListener('pointercancel', onPointerLeave)
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave)
      if (ctx.strip) {
        ctx.strip.dispose()
        ctx.strip = null
      }
      sceneCtxRef.current = null
      controls.dispose()
      envDisposables.forEach((d) => d.dispose())
      composer.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  useEffect(() => {
    const ctx = sceneCtxRef.current
    if (!ctx) return

    if (ctx.strip) {
      ctx.strip.dispose()
      ctx.strip = null
    }

    const strip = buildStripRuntime({
      root: ctx.root,
      pixelRatio: ctx.pixelRatio,
      reduceMotion: ctx.reduceMotion,
      particleCount: props.particleCount,
      boxCount: props.boxCount,
      stripWidth: props.stripWidth,
      boxDepth: props.boxDepth,
      hoverSplit: props.hoverSplit,
      explodePreview: props.explodePreview,
      cutMobius: props.cutMode === 'cut',
    })
    ctx.strip = strip
    ctx.impulseSlot = 0

    return () => {
      if (ctx.strip === strip) {
        strip.dispose()
        ctx.strip = null
      }
    }
  }, [props.particleCount, props.boxCount, props.stripWidth, props.boxDepth])

  return <div ref={hostRef} className="absolute inset-0 touch-none" data-testid="mobius-canvas-host" />
}
