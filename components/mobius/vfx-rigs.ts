import * as THREE from 'three'

import type { TrackFn } from './types'

/** Builds a high-contrast optical HDR studio environment cube map via PMREMGenerator. */
export function buildStudioPMREM(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer)
  pmrem.compileEquirectangularShader()

  const envScene = new THREE.Scene()
  envScene.background = new THREE.Color(0x000000)

  const tempGeo: THREE.BufferGeometry[] = []
  const tempMat: THREE.Material[] = []
  const addPanel = (
    w: number,
    h: number,
    pos: [number, number, number],
    look: [number, number, number],
    r: number,
    g: number,
    b: number,
  ) => {
    const geo = new THREE.PlaneGeometry(w, h)
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), side: THREE.DoubleSide })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.set(...pos)
    mesh.lookAt(...look)
    envScene.add(mesh)
    tempGeo.push(geo)
    tempMat.push(mat)
  }

  const domeGeo = new THREE.SphereGeometry(18, 32, 24)
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        float y = vDir.y;
        vec3 zenith = vec3(0.04, 0.09, 0.17);
        vec3 horizon = vec3(0.015, 0.045, 0.09);
        vec3 nadir = vec3(0.01, 0.025, 0.045);
        vec3 col = y >= 0.0 ? mix(horizon, zenith, pow(y, 0.7)) : mix(horizon, nadir, pow(-y, 0.8));
        gl_FragColor = vec4(col, 1.0);
      }`,
  })
  envScene.add(new THREE.Mesh(domeGeo, domeMat))
  tempGeo.push(domeGeo)
  tempMat.push(domeMat)

  addPanel(14, 1.8, [-3, 9, 4], [0, 0, 0], 4.2, 6.0, 7.5)
  addPanel(14, 2.0, [4, 9, -4], [0, 0, 0], 5.0, 6.8, 7.8)
  addPanel(10, 1.4, [0, 5.5, 9], [0, 0, 0], 2.4, 4.4, 6.2)
  addPanel(8, 1.3, [-8, 3, -2], [0, 0, 0], 1.4, 3.6, 5.4)
  addPanel(2.6, 2.6, [8, 4.5, 4], [0, 0, 0], 3.4, 2.1, 1.0)
  addPanel(12, 12, [0, -8, 0], [0, 0, 0], 0.25, 1.0, 1.45)

  const rt = pmrem.fromScene(envScene, 0.035)
  tempGeo.forEach((g) => g.dispose())
  tempMat.forEach((m) => m.dispose())
  pmrem.dispose()
  return rt.texture
}

/** Generates procedural 512×512 optical crystal albedo, micro-grain roughness, and beveled bump textures. */
export function buildXGlassTextures(track: TrackFn) {
  const size = 512

  // Deterministic PRNG so texture micro-grain is crisp and reproducible
  let seed = 1337
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }

  // 1. Color / Albedo map: Arctic glacier ice core, frost-cyan facets & crystalline veins
  const aCanvas = document.createElement('canvas')
  aCanvas.width = size
  aCanvas.height = size
  const aCtx = aCanvas.getContext('2d')!
  const coreGrad = aCtx.createRadialGradient(size * 0.5, size * 0.5, size * 0.06, size * 0.5, size * 0.5, size * 0.74)
  coreGrad.addColorStop(0, '#bdf2ff')
  coreGrad.addColorStop(0.48, '#5ac9eb')
  coreGrad.addColorStop(0.84, '#247aa0')
  coreGrad.addColorStop(1, '#124a68')
  aCtx.fillStyle = coreGrad
  aCtx.fillRect(0, 0, size, size)

  // Subtle glacial ice striations & crystalline filaments
  for (let i = 0; i < 240; i++) {
    const x0 = rand() * size
    const y0 = rand() * size
    const len = 24 + rand() * 88
    const ang = (rand() < 0.5 ? Math.PI * 0.25 : -Math.PI * 0.25) + (rand() - 0.5) * 0.08
    aCtx.strokeStyle = rand() < 0.55 ? 'rgba(228, 250, 255, 0.095)' : 'rgba(10, 42, 64, 0.14)'
    aCtx.lineWidth = 0.8 + rand() * 1.4
    aCtx.beginPath()
    aCtx.moveTo(x0, y0)
    aCtx.lineTo(x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len)
    aCtx.stroke()
  }

  // Outer etched frost-ice bevel border highlight
  aCtx.strokeStyle = 'rgba(230, 251, 255, 0.34)'
  aCtx.lineWidth = 6
  aCtx.strokeRect(5, 5, size - 10, size - 10)

  const map = track(new THREE.CanvasTexture(aCanvas))
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = THREE.ClampToEdgeWrapping
  map.wrapT = THREE.ClampToEdgeWrapping
  map.anisotropy = 8

  // 2. Micro-grain roughness map: polished glass interior, brushed bevels, etched X-grooves
  const rCanvas = document.createElement('canvas')
  rCanvas.width = size
  rCanvas.height = size
  const rCtx = rCanvas.getContext('2d')!
  const rGrad = rCtx.createRadialGradient(size * 0.5, size * 0.5, size * 0.05, size * 0.5, size * 0.5, size * 0.72)
  rGrad.addColorStop(0, '#0c0c0c')
  rGrad.addColorStop(0.75, '#181818')
  rGrad.addColorStop(1, '#3c3c3c')
  rCtx.fillStyle = rGrad
  rCtx.fillRect(0, 0, size, size)

  for (let i = 0; i < 420; i++) {
    const x = rand() * size
    const y = rand() * size
    const l = 14 + rand() * 64
    const ang = (rand() - 0.5) * 0.22 + (rand() < 0.5 ? 0 : Math.PI * 0.5)
    const lum = Math.round(18 + rand() * 34)
    rCtx.strokeStyle = `rgba(${lum},${lum},${lum},0.42)`
    rCtx.lineWidth = 0.7 + rand() * 1.1
    rCtx.beginPath()
    rCtx.moveTo(x, y)
    rCtx.lineTo(x + Math.cos(ang) * l, y + Math.sin(ang) * l)
    rCtx.stroke()
  }

  rCtx.strokeStyle = '#6c6c6c'
  rCtx.lineWidth = 10
  rCtx.lineCap = 'round'
  rCtx.beginPath()
  rCtx.moveTo(0, 0)
  rCtx.lineTo(size, size)
  rCtx.moveTo(size, 0)
  rCtx.lineTo(0, size)
  rCtx.stroke()
  rCtx.strokeStyle = '#525252'
  rCtx.lineWidth = 12
  rCtx.strokeRect(4, 4, size - 8, size - 8)

  const roughnessMap = track(new THREE.CanvasTexture(rCanvas))
  roughnessMap.wrapS = THREE.ClampToEdgeWrapping
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping
  roughnessMap.anisotropy = 8

  // 3. Bevel & crystalline relief bump map
  const bCanvas = document.createElement('canvas')
  bCanvas.width = size
  bCanvas.height = size
  const bCtx = bCanvas.getContext('2d')!
  bCtx.fillStyle = '#808080'
  bCtx.fillRect(0, 0, size, size)

  // Subtle organic glass surface undulation specks
  for (let i = 0; i < 360; i++) {
    const x = rand() * size
    const y = rand() * size
    const r = 1 + rand() * 3.5
    const v = rand() < 0.5 ? 142 : 114
    bCtx.fillStyle = `rgba(${v},${v},${v},0.22)`
    bCtx.beginPath()
    bCtx.arc(x, y, r, 0, Math.PI * 2)
    bCtx.fill()
  }

  bCtx.strokeStyle = '#363636'
  bCtx.lineWidth = 12
  bCtx.lineCap = 'round'
  bCtx.beginPath()
  bCtx.moveTo(0, 0)
  bCtx.lineTo(size, size)
  bCtx.moveTo(size, 0)
  bCtx.lineTo(0, size)
  bCtx.stroke()
  bCtx.strokeStyle = '#b4b4b4'
  bCtx.lineWidth = 10
  bCtx.strokeRect(5, 5, size - 10, size - 10)
  bCtx.strokeStyle = '#989898'
  bCtx.lineWidth = 3
  bCtx.strokeRect(18, 18, size - 36, size - 36)

  const bumpMap = track(new THREE.CanvasTexture(bCanvas))
  bumpMap.wrapS = THREE.ClampToEdgeWrapping
  bumpMap.wrapT = THREE.ClampToEdgeWrapping
  bumpMap.anisotropy = 8

  return { map, roughnessMap, bumpMap }
}

/** Builds ambient black-space cosmic dust and drifting ash flake particles with multi-depth parallax. */
export function buildSpaceField(pixelRatio: number, track: TrackFn) {
  const DUST_COUNT = 2100
  const ASH_COUNT = 520
  const total = DUST_COUNT + ASH_COUNT

  const pos = new Float32Array(total * 3)
  const col = new Float32Array(total * 3)
  const aSize = new Float32Array(total)
  const aAlpha = new Float32Array(total)
  const aDrift = new Float32Array(total * 3)
  const aSeed = new Float32Array(total)
  const aParallax = new Float32Array(total)

  const cTmp = new THREE.Color()
  for (let i = 0; i < total; i++) {
    const isAsh = i >= DUST_COUNT
    const theta = Math.random() * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1)
    const r = isAsh ? 2.4 + Math.random() * 8.5 : 3.8 + Math.random() * 22.0

    pos[i * 3] = Math.sin(phi) * Math.cos(theta) * r * 1.18
    pos[i * 3 + 1] = Math.cos(phi) * r * 0.74
    pos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r
    // Near particles shift faster than deep-space background stars for crisp 3D parallax
    aParallax[i] = THREE.MathUtils.clamp(1.65 - (r - 2.4) / 15.5, 0.14, 1.65)

    if (isAsh) {
      const ember = Math.random() < 0.22
      if (ember) {
        cTmp.setHSL(0.06 + Math.random() * 0.04, 0.45, 0.48 + Math.random() * 0.18)
      } else {
        const l = 0.34 + Math.random() * 0.28
        cTmp.setHSL(0.58, 0.1, l)
      }
      aSize[i] = 2.6 + Math.random() * 4.2
      aAlpha[i] = 0.22 + Math.random() * 0.34
      aDrift[i * 3] = (Math.random() - 0.5) * 0.24
      aDrift[i * 3 + 1] = 0.08 + Math.random() * 0.18
      aDrift[i * 3 + 2] = (Math.random() - 0.5) * 0.24
    } else {
      const warm = Math.random() < 0.15
      cTmp.setHSL(warm ? 0.1 : 0.57, warm ? 0.2 : 0.32, 0.55 + Math.random() * 0.42)
      aSize[i] = 0.8 + Math.random() * 1.9
      aAlpha[i] = 0.25 + Math.random() * 0.55
      aDrift[i * 3] = (Math.random() - 0.5) * 0.05
      aDrift[i * 3 + 1] = (Math.random() - 0.5) * 0.04
      aDrift[i * 3 + 2] = (Math.random() - 0.5) * 0.05
    }

    col[i * 3] = cTmp.r
    col[i * 3 + 1] = cTmp.g
    col[i * 3 + 2] = cTmp.b
    aSeed[i] = Math.random() * 6.283185
  }

  const geo = track(new THREE.BufferGeometry())
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
  geo.setAttribute('aSize', new THREE.BufferAttribute(aSize, 1))
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(aAlpha, 1))
  geo.setAttribute('aDrift', new THREE.BufferAttribute(aDrift, 3))
  geo.setAttribute('aSeed', new THREE.BufferAttribute(aSeed, 1))
  geo.setAttribute('aParallax', new THREE.BufferAttribute(aParallax, 1))

  const mat = track(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPR: { value: pixelRatio },
        uParallax: { value: new THREE.Vector2(0, 0) },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPR;
        uniform vec2 uParallax;
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aAlpha;
        attribute vec3 aDrift;
        attribute float aSeed;
        attribute float aParallax;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vSeed;
        void main() {
          vec3 p = position + aDrift * mod(uTime, 40.0);
          p.x += sin(uTime * 0.4 + aSeed) * 0.14;
          p.z += cos(uTime * 0.35 + aSeed * 1.3) * 0.14;
          p.y = mod(p.y + 9.0, 18.0) - 9.0;

          // Multi-plane 3D space parallax offset driven by pointer & strip orbit
          float pAng = uParallax.x * aParallax * 0.085;
          float pc = cos(pAng);
          float ps = sin(pAng);
          p.xz = vec2(p.x * pc - p.z * ps, p.x * ps + p.z * pc);
          p.xy += uParallax * aParallax * vec2(-1.45, 0.95);

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float twinkle = 0.72 + 0.28 * sin(uTime * 1.3 + aSeed * 3.0);
          vColor = aColor;
          vAlpha = aAlpha * twinkle;
          vSeed = aSeed;
          gl_PointSize = aSize * uPR * (6.5 / max(-mv.z, 0.5));
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;
        varying float vSeed;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float ang = atan(uv.y, uv.x);
          float wobble = 1.0 + 0.14 * sin(ang * 3.0 + vSeed) + 0.08 * cos(ang * 5.0 - vSeed * 2.0);
          float d = length(uv) * wobble;
          float a = smoothstep(0.5, 0.04, d);
          a *= a;
          gl_FragColor = vec4(vColor * a * vAlpha, 1.0);
        }`,
    }),
  )

  const points = new THREE.Points(geo, mat)
  points.frustumCulled = false
  return {
    points,
    update: (t: number, px = 0, py = 0) => {
      mat.uniforms.uTime.value = t
      mat.uniforms.uParallax.value.set(px, py)
    },
  }
}

/** Builds the 3D scissor shear blades and aiming reticle that trace the v = 0 draft line. */
export function buildKnifeRig(track: TrackFn) {
  const group = new THREE.Group()

  const bladeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xb8e6ff,
      metalness: 0.78,
      roughness: 0.18,
      clearcoat: 1.0,
      emissive: 0x0e2a3a,
      emissiveIntensity: 0.35,
    }),
  )
  const edgeMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffd27a,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  )

  const makeBlade = (sign: 1 | -1) => {
    const pivot = new THREE.Group()
    const shape = new THREE.Shape()
    shape.moveTo(-0.08, 0)
    shape.lineTo(0.42, 0.015 * sign)
    shape.lineTo(0.46, 0.055 * sign)
    shape.lineTo(-0.18, 0.075 * sign)
    shape.lineTo(-0.26, 0.025 * sign)
    shape.closePath()
    const geo = track(
      new THREE.ExtrudeGeometry(shape, { depth: 0.016, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004 }),
    )
    geo.translate(0, 0, -0.008)
    pivot.add(new THREE.Mesh(geo, bladeMat))

    const edgeMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.44, 0.008, 0.022)), edgeMat)
    edgeMesh.position.set(0.18, 0.006 * sign, 0)
    pivot.add(edgeMesh)
    return pivot
  }

  const upperPivot = makeBlade(1)
  const lowerPivot = makeBlade(-1)
  upperPivot.position.y = 0.02
  lowerPivot.position.y = 0.02
  group.add(upperPivot, lowerPivot)

  const pin = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.024, 0.04, 16)), edgeMat)
  pin.rotation.x = Math.PI / 2
  pin.position.y = 0.02
  group.add(pin)

  const aimRing = new THREE.Mesh(track(new THREE.RingGeometry(0.11, 0.13, 36)), edgeMat)
  aimRing.rotation.x = -Math.PI / 2
  aimRing.position.y = 0.02
  group.add(aimRing)

  const knifeLight = track(new THREE.PointLight(0xffb84d, 2.4, 3.4, 1.8))
  knifeLight.position.set(0.12, 0.16, 0)
  group.add(knifeLight)

  return {
    group,
    setSnip: (openRad: number) => {
      upperPivot.rotation.z = openRad
      lowerPivot.rotation.z = -openRad
      aimRing.rotation.z += 0.06
    },
  }
}

/** Builds a pooled particle spark emitter fired at the scissor contact tip during cutting. */
export function buildCutSparkRig(pixelRatio: number, track: TrackFn) {
  const MAX_SPARKS = 200
  const pos = new Float32Array(MAX_SPARKS * 3)
  const vel = new Float32Array(MAX_SPARKS * 3)
  const life = new Float32Array(MAX_SPARKS)
  const maxLife = new Float32Array(MAX_SPARKS)
  const size = new Float32Array(MAX_SPARKS)
  for (let i = 0; i < MAX_SPARKS; i++) life[i] = -1

  const geo = track(new THREE.BufferGeometry())
  const posAttr = new THREE.BufferAttribute(pos, 3)
  const lifeAttr = new THREE.BufferAttribute(life, 1)
  const maxAttr = new THREE.BufferAttribute(maxLife, 1)
  const sizeAttr = new THREE.BufferAttribute(size, 1)
  geo.setAttribute('position', posAttr)
  geo.setAttribute('aLife', lifeAttr)
  geo.setAttribute('aMaxLife', maxAttr)
  geo.setAttribute('aSize', sizeAttr)

  const mat = track(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uPR: { value: pixelRatio } },
      vertexShader: /* glsl */ `
        uniform float uPR;
        attribute float aLife;
        attribute float aMaxLife;
        attribute float aSize;
        varying float vNorm;
        void main() {
          vNorm = aLife > 0.0 ? clamp(aLife / max(aMaxLife, 0.01), 0.0, 1.0) : 0.0;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aLife > 0.0 ? aSize * uPR * vNorm * (5.8 / max(-mv.z, 0.5)) : 0.0;
        }`,
      fragmentShader: /* glsl */ `
        varying float vNorm;
        void main() {
          if (vNorm <= 0.001) discard;
          float d = length(gl_PointCoord - 0.5);
          float core = smoothstep(0.5, 0.02, d);
          vec3 col = mix(vec3(0.25, 0.85, 1.0), vec3(1.0, 0.82, 0.45), vNorm);
          gl_FragColor = vec4(col * core * vNorm * 1.15, 1.0);
        }`,
    }),
  )

  const points = new THREE.Points(geo, mat)
  points.frustumCulled = false
  let cursor = 0

  return {
    points,
    emit: (origin: THREE.Vector3, tanU: THREE.Vector3, norm: THREE.Vector3, count: number) => {
      for (let c = 0; c < count; c++) {
        const idx = cursor
        cursor = (cursor + 1) % MAX_SPARKS
        pos[idx * 3] = origin.x + (Math.random() - 0.5) * 0.08
        pos[idx * 3 + 1] = origin.y + (Math.random() - 0.5) * 0.08
        pos[idx * 3 + 2] = origin.z + (Math.random() - 0.5) * 0.08

        const backSpeed = 1.2 + Math.random() * 2.2
        const normSpeed = (Math.random() - 0.5) * 2.6
        const sideSpeed = (Math.random() - 0.5) * 1.8
        vel[idx * 3] = -tanU.x * backSpeed + norm.x * normSpeed + sideSpeed
        vel[idx * 3 + 1] = -tanU.y * backSpeed + norm.y * normSpeed + 0.65
        vel[idx * 3 + 2] = -tanU.z * backSpeed + norm.z * normSpeed + sideSpeed

        const ml = 0.42 + Math.random() * 0.45
        life[idx] = ml
        maxLife[idx] = ml
        size[idx] = 2.6 + Math.random() * 2.8
      }
    },
    update: (dt: number) => {
      let any = false
      for (let i = 0; i < MAX_SPARKS; i++) {
        if (life[i] > 0) {
          any = true
          life[i] -= dt
          vel[i * 3] *= 0.96
          vel[i * 3 + 1] = vel[i * 3 + 1] * 0.96 - 1.4 * dt
          vel[i * 3 + 2] *= 0.96
          pos[i * 3] += vel[i * 3] * dt
          pos[i * 3 + 1] += vel[i * 3 + 1] * dt
          pos[i * 3 + 2] += vel[i * 3 + 2] * dt
        }
      }
      if (any) {
        posAttr.needsUpdate = true
        lifeAttr.needsUpdate = true
        maxAttr.needsUpdate = true
        sizeAttr.needsUpdate = true
      }
    },
  }
}

/** Builds an expanding radial plasma ring triggered when the cut strip unfolds. */
export function buildShockwaveRig(track: TrackFn) {
  const geo = track(new THREE.RingGeometry(0.96, 1.0, 96))
  geo.rotateX(-Math.PI / 2)
  const mat = track(
    new THREE.MeshBasicMaterial({
      color: 0x6ce5ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  )
  const mesh = new THREE.Mesh(geo, mat)
  mesh.visible = false
  let age = -1
  const DUR = 1.65

  return {
    mesh,
    trigger: () => {
      age = 0.001
      mesh.visible = true
    },
    update: (dt: number) => {
      if (age < 0) return
      age += dt
      const k = age / DUR
      if (k >= 1) {
        age = -1
        mesh.visible = false
        mat.opacity = 0
        return
      }
      const ease = 1 - Math.pow(1 - k, 3)
      mesh.scale.setScalar(THREE.MathUtils.lerp(2.4, 5.4, ease))
      mat.opacity = (1 - k) * (1 - k) * 0.55
    },
  }
}
