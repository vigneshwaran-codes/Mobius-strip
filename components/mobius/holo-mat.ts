import * as THREE from 'three'

import type { TrackFn } from './types'

/**
 * Builds the static frosted liquid-glass schematic mat below the Möbius strip,
 * including a 2048x2048 technical blueprint decal and upward projection beams/rings.
 */
export function buildHoloMat(pixelRatio: number, track: TrackFn) {
  const group = new THREE.Group()
  const MAT_Y = -2.25
  const HALF = 3.25
  const CHAMFER = 0.46
  const NOTCH_W = 0.08
  const NOTCH_D = 0.22

  const shape = new THREE.Shape()
  shape.moveTo(-HALF + CHAMFER, -HALF)
  shape.lineTo(-NOTCH_W, -HALF)
  shape.lineTo(-NOTCH_W * 0.7, -HALF + NOTCH_D)
  shape.lineTo(NOTCH_W * 0.7, -HALF + NOTCH_D)
  shape.lineTo(NOTCH_W, -HALF)
  shape.lineTo(HALF - CHAMFER, -HALF)
  shape.lineTo(HALF, -HALF + CHAMFER)
  shape.lineTo(HALF, HALF - CHAMFER)
  shape.lineTo(HALF - CHAMFER, HALF)
  shape.lineTo(-HALF + CHAMFER, HALF)
  shape.lineTo(-HALF, HALF - CHAMFER)
  shape.lineTo(-HALF, -HALF + CHAMFER)
  shape.closePath()

  const matGeo = track(
    new THREE.ExtrudeGeometry(shape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.016,
      bevelSegments: 3,
    }),
  )
  matGeo.rotateX(-Math.PI / 2)

  const rSize = 256
  const rCan = document.createElement('canvas')
  rCan.width = rSize
  rCan.height = rSize
  const rCtx = rCan.getContext('2d')!
  const rg = rCtx.createRadialGradient(rSize / 2, rSize / 2, 12, rSize / 2, rSize / 2, rSize * 0.6)
  rg.addColorStop(0, '#4a4a4a')
  rg.addColorStop(0.6, '#5c5c5c')
  rg.addColorStop(1, '#3c3c3c')
  rCtx.fillStyle = rg
  rCtx.fillRect(0, 0, rSize, rSize)
  const matRoughTex = track(new THREE.CanvasTexture(rCan))

  const matPhysical = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0x284354),
      emissive: new THREE.Color(0x07141d),
      emissiveIntensity: 0.14,
      roughness: 0.48,
      roughnessMap: matRoughTex,
      metalness: 0.06,
      ior: 1.48,
      reflectivity: 0.75,
      clearcoat: 0.8,
      clearcoatRoughness: 0.26,
      envMapIntensity: 0.48,
    }),
  )
  const matMesh = new THREE.Mesh(matGeo, matPhysical)
  matMesh.position.y = MAT_Y
  matMesh.receiveShadow = true
  group.add(matMesh)

  const dSize = 2048
  const dCan = document.createElement('canvas')
  dCan.width = dSize
  dCan.height = dSize
  const dCtx = dCan.getContext('2d')!
  const cx = dSize / 2
  const cy = dSize / 2
  const inkDark = 'rgba(7, 22, 34, 0.86)'
  const inkMid = 'rgba(16, 46, 66, 0.62)'
  const inkSoft = 'rgba(130, 212, 240, 0.42)'
  const inkIce = 'rgba(195, 238, 252, 0.55)'

  const toPx = (v: number) => ((v + HALF) / (HALF * 2)) * dSize
  dCtx.save()
  dCtx.beginPath()
  dCtx.moveTo(toPx(-HALF + CHAMFER), toPx(HALF))
  dCtx.lineTo(toPx(-NOTCH_W), toPx(HALF))
  dCtx.lineTo(toPx(-NOTCH_W * 0.7), toPx(HALF - NOTCH_D))
  dCtx.lineTo(toPx(NOTCH_W * 0.7), toPx(HALF - NOTCH_D))
  dCtx.lineTo(toPx(NOTCH_W), toPx(HALF))
  dCtx.lineTo(toPx(HALF - CHAMFER), toPx(HALF))
  dCtx.lineTo(toPx(HALF), toPx(HALF - CHAMFER))
  dCtx.lineTo(toPx(HALF), toPx(-HALF + CHAMFER))
  dCtx.lineTo(toPx(HALF - CHAMFER), toPx(-HALF))
  dCtx.lineTo(toPx(-HALF + CHAMFER), toPx(-HALF))
  dCtx.lineTo(toPx(-HALF), toPx(-HALF + CHAMFER))
  dCtx.lineTo(toPx(-HALF), toPx(HALF - CHAMFER))
  dCtx.closePath()
  dCtx.clip()

  const frostGrad = dCtx.createRadialGradient(cx, cy, 80, cx, cy, dSize * 0.54)
  frostGrad.addColorStop(0, 'rgba(195, 230, 244, 0.24)')
  frostGrad.addColorStop(0.65, 'rgba(145, 198, 220, 0.14)')
  frostGrad.addColorStop(1, 'rgba(85, 145, 175, 0.08)')
  dCtx.fillStyle = frostGrad
  dCtx.fillRect(0, 0, dSize, dSize)

  const L = 240
  const R_LIM = dSize - 240
  const T = 210
  const B = dSize - 210

  // 1. Top header bar
  dCtx.strokeStyle = inkMid
  dCtx.lineWidth = 2
  dCtx.beginPath()
  dCtx.moveTo(L, T)
  dCtx.lineTo(cx - 120, T)
  dCtx.moveTo(cx + 80, T)
  dCtx.lineTo(R_LIM, T)
  dCtx.stroke()

  dCtx.fillStyle = inkDark
  dCtx.font = '600 44px monospace'
  dCtx.fillText('SIM 025387', L + 16, T + 58)
  dCtx.font = '600 20px monospace'
  dCtx.fillText('SIMULATION COMPLETE', cx + 110, T + 26)
  dCtx.font = '600 34px monospace'
  dCtx.fillText('100.0%', cx + 110, T + 66)

  for (let i = 0; i < 6; i++) {
    dCtx.fillStyle = i < 4 ? inkDark : inkMid
    dCtx.fillRect(L + 18 + i * 28, T + 78, 18, 8)
  }
  dCtx.strokeStyle = inkDark
  dCtx.lineWidth = 2.5
  dCtx.beginPath()
  dCtx.arc(cx - 20, T + 38, 18, 0, Math.PI * 2)
  dCtx.stroke()
  dCtx.beginPath()
  dCtx.arc(cx - 20, T + 38, 6, 0, Math.PI * 2)
  dCtx.fillStyle = inkDark
  dCtx.fill()

  dCtx.strokeStyle = inkMid
  dCtx.lineWidth = 2
  dCtx.strokeRect(cx + 110, T + 36, R_LIM - (cx + 110), 12)
  dCtx.fillStyle = inkDark
  dCtx.fillRect(cx + 110, T + 36, (R_LIM - (cx + 110)) * 0.72, 12)

  // 2. Centerpiece twisted Möbius orbital schematic
  dCtx.save()
  dCtx.translate(cx + 30, cy - 10)
  dCtx.rotate(-Math.PI * 0.24)
  for (let layer = 0; layer < 9; layer++) {
    const tLayer = layer / 8
    dCtx.strokeStyle = layer % 2 === 0 ? inkDark : inkMid
    dCtx.lineWidth = layer === 4 ? 2.8 : 1.5
    dCtx.globalAlpha = 0.22 + (1 - Math.abs(tLayer - 0.5) * 2) * 0.55
    dCtx.beginPath()
    const steps = 160
    for (let s = 0; s <= steps; s++) {
      const th = (s / steps) * Math.PI * 2
      const rx = 520 - layer * 22
      const ry = 175 + Math.sin(th * 2 + layer * 0.22) * 75 + (layer - 4) * 14
      const pinch = 0.65 + 0.35 * Math.cos(th - layer * 0.12)
      const px = Math.cos(th) * rx
      const py = Math.sin(th) * ry * pinch + Math.sin(th * 2) * 42
      if (s === 0) dCtx.moveTo(px, py)
      else dCtx.lineTo(px, py)
    }
    dCtx.stroke()
  }
  dCtx.globalAlpha = 1

  dCtx.strokeStyle = inkDark
  dCtx.lineWidth = 2
  for (let k = 0; k < 6; k++) {
    const phX = -150 + k * 64
    const phY = 148 + Math.sin(k * 0.45) * 22
    dCtx.beginPath()
    dCtx.ellipse(phX, phY, 34, 48, 0.25, 0, Math.PI * 2)
    dCtx.stroke()
  }
  dCtx.strokeStyle = inkIce
  dCtx.lineWidth = 2.5
  dCtx.beginPath()
  dCtx.arc(170, 128, 22, 0, Math.PI * 2)
  dCtx.stroke()
  dCtx.restore()

  // 3. Left column rotary dial & 6 mini gauges
  const dialX = L + 165
  const dialY = T + 310
  dCtx.strokeStyle = inkDark
  dCtx.lineWidth = 14
  for (let a = 0; a < 8; a++) {
    const a0 = (a / 8) * Math.PI * 2 + 0.08
    const a1 = ((a + 1) / 8) * Math.PI * 2 - 0.08
    dCtx.beginPath()
    dCtx.arc(dialX, dialY, 102, a0, a1)
    dCtx.stroke()
  }
  dCtx.lineWidth = 3
  dCtx.beginPath()
  dCtx.arc(dialX, dialY, 74, 0, Math.PI * 2)
  dCtx.stroke()
  dCtx.beginPath()
  dCtx.arc(dialX, dialY, 44, 0, Math.PI * 2)
  dCtx.stroke()
  dCtx.fillStyle = inkDark
  dCtx.fillRect(L + 12, dialY - 145, 26, 110)
  dCtx.fillRect(L + 12, dialY + 35, 26, 110)

  dCtx.strokeStyle = inkDark
  dCtx.lineWidth = 3
  dCtx.beginPath()
  dCtx.moveTo(L, T + 130)
  dCtx.lineTo(L, B - 160)
  dCtx.stroke()
  for (let g = 0; g < 6; g++) {
    const gy = dialY + 235 + g * 102
    const gx = L + 78
    dCtx.strokeStyle = inkDark
    dCtx.lineWidth = 2.5
    dCtx.beginPath()
    dCtx.arc(gx, gy, 24, 0, Math.PI * 2)
    dCtx.stroke()
    const ang = -0.8 + g * 0.48
    dCtx.beginPath()
    dCtx.moveTo(gx, gy)
    dCtx.lineTo(gx + Math.cos(ang) * 20, gy + Math.sin(ang) * 20)
    dCtx.stroke()
    dCtx.strokeStyle = inkMid
    dCtx.lineWidth = 1.6
    dCtx.beginPath()
    dCtx.moveTo(gx + 34, gy)
    dCtx.lineTo(gx + 130, gy)
    dCtx.stroke()
  }

  // 4. Right column notes & caliper rails
  const notesX = R_LIM - 380
  const notesY = T + 260
  dCtx.fillStyle = inkDark
  dCtx.font = '600 18px monospace'
  dCtx.fillText('TERMINAL NOTES', notesX, notesY)
  dCtx.strokeStyle = inkMid
  dCtx.lineWidth = 2
  dCtx.strokeRect(notesX - 16, notesY + 14, 240, 290)
  for (let row = 0; row < 12; row++) {
    const ry = notesY + 36 + row * 22
    dCtx.fillStyle = row % 3 === 0 ? inkDark : inkMid
    dCtx.fillRect(notesX, ry, 110 + ((row * 37) % 95), 5)
  }

  for (const rxOff of [R_LIM - 80, R_LIM - 20]) {
    dCtx.strokeStyle = inkDark
    dCtx.lineWidth = 3
    dCtx.beginPath()
    dCtx.moveTo(rxOff, T + 210)
    dCtx.lineTo(rxOff, B - 230)
    dCtx.stroke()
    dCtx.fillStyle = inkDark
    dCtx.fillRect(rxOff - 8, T + 210, 16, 18)
    dCtx.fillRect(rxOff - 8, B - 248, 16, 18)
  }

  // 5. Bottom vernier scale & branching circuit
  const scaleY = B - 150
  dCtx.strokeStyle = inkDark
  dCtx.lineWidth = 2.5
  dCtx.strokeRect(L, scaleY, 640, 26)
  for (let t = 0; t <= 40; t++) {
    const tx = L + (t / 40) * 640
    dCtx.beginPath()
    dCtx.moveTo(tx, scaleY)
    dCtx.lineTo(tx, scaleY + (t % 5 === 0 ? 18 : 10))
    dCtx.stroke()
  }
  dCtx.fillStyle = inkMid
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 18; c++) {
      dCtx.beginPath()
      dCtx.arc(L + 16 + c * 34, scaleY + 52 + r * 26, 3.2, 0, Math.PI * 2)
      dCtx.fill()
    }
  }

  dCtx.strokeStyle = inkDark
  dCtx.lineWidth = 2
  const brX = cx + 110
  const brY = B - 120
  for (let b = 0; b < 4; b++) {
    const yOff = brY + b * 24
    dCtx.beginPath()
    dCtx.moveTo(brX, brY + 36)
    dCtx.lineTo(brX + 60, yOff)
    dCtx.lineTo(R_LIM - 40, yOff)
    dCtx.stroke()
    dCtx.fillStyle = inkDark
    dCtx.fillRect(R_LIM - 48, yOff - 4, 12, 8)
  }

  dCtx.strokeStyle = inkSoft
  dCtx.lineWidth = 3
  const brk = 36
  for (const [bx, by, sx, sy] of [
    [L - 24, T - 24, 1, 1],
    [R_LIM + 24, T - 24, -1, 1],
    [L - 24, B + 24, 1, -1],
    [R_LIM + 24, B + 24, -1, -1],
  ]) {
    dCtx.beginPath()
    dCtx.moveTo(bx + sx * brk, by)
    dCtx.lineTo(bx, by)
    dCtx.lineTo(bx, by + sy * brk)
    dCtx.stroke()
  }
  dCtx.restore()

  const decalTex = track(new THREE.CanvasTexture(dCan))
  decalTex.colorSpace = THREE.SRGBColorSpace
  decalTex.anisotropy = 8
  const decalGeo = track(new THREE.PlaneGeometry(HALF * 2, HALF * 2))
  decalGeo.rotateX(-Math.PI / 2)
  const decalMat = track(
    new THREE.MeshBasicMaterial({
      map: decalTex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  )
  const decalMesh = new THREE.Mesh(decalGeo, decalMat)
  decalMesh.position.y = MAT_Y + 0.072
  group.add(decalMesh)

  const edgePts = shape.getPoints(48).map((p) => new THREE.Vector3(p.x, MAT_Y + 0.072, -p.y))
  const edgeGeo = track(new THREE.BufferGeometry().setFromPoints(edgePts))
  const edgeLineMat = track(
    new THREE.LineBasicMaterial({
      color: 0x56b9d8,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  )
  group.add(new THREE.LineLoop(edgeGeo, edgeLineMat))

  // Directional upward projection showcase (Mat -> Möbius Strip)
  const projectionGroup = new THREE.Group()
  group.add(projectionGroup)

  const BEAM_TOP_Y = 0.05
  const BEAM_BOT_Y = MAT_Y + 0.075
  const BEAM_H = BEAM_TOP_Y - BEAM_BOT_Y

  const coneGeo = track(new THREE.CylinderGeometry(2.68, 1.92, BEAM_H, 84, 1, true))
  const coneMat = track(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uCut: { value: 0 },
      },
      vertexShader: /* glsl */ `
        uniform float uCut;
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec3 p = position;
          float topExpand = 1.0 + uCut * 0.16 * uv.y;
          p.xz *= topExpand;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vNormalV = normalize(normalMatrix * normal);
          vViewDir = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewDir;
        void main() {
          float ndv = abs(dot(normalize(vNormalV), normalize(vViewDir)));
          float edgeRim = pow(max(1.0 - ndv, 0.0001), 1.6);
          float vertMask = smoothstep(0.0, 0.14, vUv.y) * (1.0 - smoothstep(0.72, 1.0, vUv.y));
          float sweep1 = pow(max(1.0 - abs(fract(vUv.y * 1.6 - uTime * 0.24) - 0.5) * 2.0, 0.0), 5.0);
          float rays = 0.35 + 0.65 * pow(0.5 + 0.5 * cos(vUv.x * 6.283185 * 16.0), 3.0);
          float intensity = vertMask * (0.018 + edgeRim * 0.036 + sweep1 * 0.042) * rays;
          vec3 col = mix(vec3(0.14, 0.58, 0.88), vec3(0.58, 0.94, 1.0), sweep1 * 0.7 + edgeRim * 0.3);
          gl_FragColor = vec4(col * intensity, 1.0);
        }`,
    }),
  )
  const coneMesh = new THREE.Mesh(coneGeo, coneMat)
  coneMesh.position.y = BEAM_BOT_Y + BEAM_H * 0.5
  projectionGroup.add(coneMesh)

  const emitterMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  )
  const centerPad = new THREE.Mesh(track(new THREE.RingGeometry(1.88, 1.93, 72)), emitterMat)
  centerPad.rotation.x = -Math.PI / 2
  centerPad.position.y = MAT_Y + 0.076
  projectionGroup.add(centerPad)

  const padGeo = track(new THREE.RingGeometry(0.06, 0.1, 24))
  const cOff = HALF * 0.72
  const beamPos: number[] = []
  const beamT: number[] = []
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pad = new THREE.Mesh(padGeo, emitterMat)
      pad.rotation.x = -Math.PI / 2
      pad.position.set(sx * cOff, MAT_Y + 0.076, sz * cOff)
      projectionGroup.add(pad)

      const steps = 20
      const x0 = sx * cOff
      const z0 = sz * cOff
      const x1 = sx * 1.92
      const z1 = sz * 1.92
      for (let i = 0; i < steps; i++) {
        const t0 = i / steps
        const t1 = (i + 1) / steps
        beamPos.push(
          THREE.MathUtils.lerp(x0, x1, t0),
          THREE.MathUtils.lerp(BEAM_BOT_Y, BEAM_TOP_Y - 0.18, t0),
          THREE.MathUtils.lerp(z0, z1, t0),
          THREE.MathUtils.lerp(x0, x1, t1),
          THREE.MathUtils.lerp(BEAM_BOT_Y, BEAM_TOP_Y - 0.18, t1),
          THREE.MathUtils.lerp(z0, z1, t1),
        )
        beamT.push(t0, t1)
      }
    }
  }

  const beamGeo = track(new THREE.BufferGeometry())
  beamGeo.setAttribute('position', new THREE.Float32BufferAttribute(beamPos, 3))
  beamGeo.setAttribute('aT', new THREE.Float32BufferAttribute(beamT, 1))
  const beamShaderMat = track(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        attribute float aT;
        varying float vT;
        void main() {
          vT = aT;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying float vT;
        void main() {
          float pulse = pow(max(1.0 - abs(fract(vT - uTime * 0.55) - 0.5) * 2.0, 0.0), 4.0);
          float ends = smoothstep(0.0, 0.12, vT) * (1.0 - smoothstep(0.82, 1.0, vT));
          float alpha = ends * (0.1 + pulse * 0.42);
          vec3 col = mix(vec3(0.22, 0.72, 0.96), vec3(0.82, 0.98, 1.0), pulse);
          gl_FragColor = vec4(col * alpha, 1.0);
        }`,
    }),
  )
  projectionGroup.add(new THREE.LineSegments(beamGeo, beamShaderMat))

  const ringCount = 2
  const ascRings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[] = []
  const ascRingGeo = track(new THREE.RingGeometry(0.992, 1.0, 84))
  ascRingGeo.rotateX(-Math.PI / 2)
  for (let i = 0; i < ringCount; i++) {
    const rMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x56d2ff,
        transparent: true,
        opacity: 0.25,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    )
    const rMesh = new THREE.Mesh(ascRingGeo, rMat)
    projectionGroup.add(rMesh)
    ascRings.push({ mesh: rMesh, mat: rMat, phase: i / ringCount })
  }

  const PROJ_PTS = 140
  const pPos = new Float32Array(PROJ_PTS * 3)
  const pAngle = new Float32Array(PROJ_PTS)
  const pRad = new Float32Array(PROJ_PTS)
  const pSeed = new Float32Array(PROJ_PTS)
  for (let i = 0; i < PROJ_PTS; i++) {
    pAngle[i] = Math.random() * Math.PI * 2
    pRad[i] = 1.75 + Math.random() * 0.42
    pSeed[i] = Math.random()
  }
  const pGeo = track(new THREE.BufferGeometry())
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3))
  pGeo.setAttribute('aAngle', new THREE.BufferAttribute(pAngle, 1))
  pGeo.setAttribute('aRad', new THREE.BufferAttribute(pRad, 1))
  pGeo.setAttribute('aSeed', new THREE.BufferAttribute(pSeed, 1))
  const pMat = track(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPR: { value: pixelRatio },
        uBotY: { value: BEAM_BOT_Y + 0.05 },
        uHeight: { value: BEAM_H - 0.15 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPR;
        uniform float uBotY;
        uniform float uHeight;
        attribute float aAngle;
        attribute float aRad;
        attribute float aSeed;
        varying float vAlpha;
        void main() {
          float prog = fract(aSeed + uTime * (0.14 + 0.08 * aSeed));
          float r = mix(aRad, aRad * 1.36, prog);
          float ang = aAngle + uTime * 0.22 + prog * 0.45;
          vec3 p = vec3(cos(ang) * r, uBotY + prog * uHeight, sin(ang) * r);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          vAlpha = smoothstep(0.0, 0.18, prog) * (1.0 - smoothstep(0.68, 1.0, prog));
          gl_PointSize = (1.6 + aSeed * 1.6) * uPR * (5.2 / max(-mv.z, 0.5));
        }`,
      fragmentShader: /* glsl */ `
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.05, d);
          gl_FragColor = vec4(vec3(0.42, 0.88, 1.0) * a * vAlpha * 0.42, 1.0);
        }`,
    }),
  )
  const projParticles = new THREE.Points(pGeo, pMat)
  projParticles.frustumCulled = false
  projectionGroup.add(projParticles)

  return {
    group,
    projectionGroup,
    update: (t: number, cutVal: number) => {
      coneMat.uniforms.uTime.value = t
      coneMat.uniforms.uCut.value = cutVal
      beamShaderMat.uniforms.uTime.value = t
      pMat.uniforms.uTime.value = t

      for (const r of ascRings) {
        const prog = (t * 0.22 + r.phase) % 1
        const rad = THREE.MathUtils.lerp(1.92, 2.66 * (1 + cutVal * 0.14), prog)
        r.mesh.position.y = THREE.MathUtils.lerp(BEAM_BOT_Y + 0.04, BEAM_TOP_Y - 0.1, prog)
        r.mesh.scale.setScalar(rad)
        const fade = Math.sin(prog * Math.PI)
        r.mat.opacity = 0.22 * fade * fade
      }
    },
  }
}
