# Möbius Strip — Interactive 3D WebGL Hologram

An interactive, mathematically grounded **3D Möbius strip** built with **Next.js 15**, **Three.js**, and **custom GLSL shaders**. Designed as a high-contrast optical hologram showcase, it pairs exact parametric surface geometry with motion-design hover physics, a staged centerline **Cut Strip** topological reveal, and a static frosted schematic projection mat in deep space.

---

## Highlights

- **Exact Parametric Geometry**
  $$\mathbf{r}(u, v) = \begin{pmatrix} (R + v \cos \tfrac{u}{2}) \cos u \\ v \sin \tfrac{u}{2} \\ (R + v \cos \tfrac{u}{2}) \sin u \end{pmatrix}, \quad u \in [0, 2\pi), \; v \in [-W, W]$$
  Analytical surface tangents ($\mathbf{T}_u$, $\mathbf{T}_v$) and Darboux normal $\mathbf{N} = \mathbf{T}_u \times \mathbf{T}_v$ demonstrate $\mathbf{N}(u + 2\pi, v) = -\mathbf{N}(u, v)$ across a single unbroken $4\pi$ boundary edge and ruled geodesic chords.
- **3-Stage Centerline `Cut Strip` & 3D Scissor/Knife VFX**
  1. **Interactive Knife Along Dashed Draft Line (`01 / 03`)** — Clicking **Cut Strip** activates a 3D scissor/knife rig over the dashed `v = 0` centerline draft line. Trace along the strip (or click **Auto Cut**) to slice with GPU-driven sparks and a trailing glowing seam.
  2. **Topological Bifurcation (`02 / 03`)** — Once sliced, a shockwave ring fires and the separated halves lift and unwind cleanly around one another while the camera pulls back to frame the expansion.
  3. **Double-Span Loop (`03 / 03`)** — Settles into one larger continuous two-half-twist loop (`R_CUT = 3.32`), reversible back to the original strip with **Restore**.
- **Motion-Designer Hover & Click Physics**
  - **Magnetic Louver Wave** — Hovering parts and tilts nearby crystal cells smoothly along local surface normals and tangents with a damped spring wake.
  - **Click Soliton Ripple** — Clicking any face sends a luminous harmonic wave wrapping around the strip.
  - **Play / Pause & Intro Reveal** — Freeze/resume the live 3D motion render (orbital spin, levitation, particle flow, and projection scans) or replay the mat-to-strip entrance choreography with **Intro**.
- **Mat → Strip Projection Stage**
  - Static chamfered liquid-glass mat (`2048×2048` procedural blueprint decal) with soft shadows, volumetric scan cone, 4 corner emitter beams, ascending calibration rings, and drifting cosmic dust/ashes.
- **Minimalist & Responsive UI**
  - Built for **Desktop**, **Tablet**, and **Mobile** (`100dvh`, aspect-aware FOV and camera framing, `touch-none` orbit drag, and progressive-disclosure **Options** drawer).

---

## Tech Stack

- **Framework:** Next.js 15 (`App Router`, TypeScript, SEO metadata, dynamic Open Graph / Twitter cards, `robots.txt`, `sitemap.xml`, security headers)
- **3D & Shaders:** Three.js (`MeshPhysicalMaterial`, `PMREMGenerator` studio dome, `OrbitControls`, `EffectComposer`, `UnrealBloomPass`, `OutputPass`, custom `onBeforeCompile` & `ShaderMaterial` GLSL, GPU spark & shockwave VFX)
- **Styling & Icons:** Tailwind CSS v4, `lucide-react`, Google Fonts (`Saira Condensed`, `Barlow Condensed`, `Share Tech Mono`)
- **Testing & Quality:** Vitest + React Testing Library (`@vitest/coverage-v8`), Playwright E2E across Desktop, Tablet, and Mobile viewports

---

## Getting Started

```bash
# Install dependencies
pnpm install

# Start development server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in a WebGL2-capable browser.

> `npm install` and `npm run dev` work as well.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `pnpm dev` | Run the Next.js development server |
| `pnpm build` | Create an optimized production build |
| `pnpm start` | Serve the production build |
| `pnpm lint` | Run Next.js linting |
| `pnpm typecheck` | Run TypeScript strict type checking (`tsc --noEmit`) |
| `pnpm test` | Run unit tests with Vitest |
| `pnpm test:coverage` | Run unit tests with V8 coverage report |
| `pnpm test:e2e` | Run Playwright E2E tests across Desktop, Tablet, and Mobile |

---

## Controls & Interaction

- **Drag** — Rotate the 3D Möbius strip independently while the drafting mat stays static
- **Scroll / Pinch** — Zoom in and out
- **Hover** — Trigger magnetic crystal louver wave across the surface
- **Click** — Launch a traveling soliton pulse around the loop
- **Dock Actions:**
  - **Cut Strip / Restore** — Run the 3-stage centerline slice and unfold animation
  - **Play / Pause** — Start or freeze live 3D motion, levitation, and particle flow
  - **Intro** — Replay the entrance assembly animation from the mat
  - **Hero / Detail / Top / Tour** — Switch camera angles or start autonomous showcase orbit
  - **Options** — Toggle layers (`Glass`, `Rulings`, `Boundary`, `Particles`, `Projection`) and tune geometry/motion sliders

---

## Project Structure

```text
├── app/
│   ├── apple-icon.tsx       # Dynamic Apple touch icon
│   ├── globals.css          # Theme tokens, font variables, and HUD typography
│   ├── icon.svg             # Vector favicon
│   ├── layout.tsx           # Root layout, Google Fonts, SEO metadata & JSON-LD
│   ├── opengraph-image.tsx  # Dynamic Open Graph preview image
│   ├── page.tsx             # Home page entry
│   ├── robots.ts            # Robots configuration (/robots.txt)
│   ├── sitemap.ts           # Sitemap route (/sitemap.xml)
│   └── twitter-image.tsx    # Dynamic Twitter/X preview image
├── components/
│   ├── MobiusHologram.tsx   # Responsive HUD, dock controls & options drawer
│   ├── MobiusScene.tsx      # Three.js WebGL host, controls, bloom & animation loop
│   └── mobius/
│       ├── types.ts         # Shared scene, knife & cut-state types
│       ├── shaders.ts       # Custom GLSL louver hover & soliton pulse shaders
│       ├── vfx-rigs.ts      # Studio PMREM, glass textures, starfield, knife & spark VFX
│       ├── holo-mat.ts      # Chamfered schematic projection mat, beams & rings
│       └── strip-runtime.ts # Procedural Möbius strip & double-loop geometry runtime
├── lib/
│   ├── mobius-math.ts       # Parametric equations, Darboux normals, cut-arc math
│   └── site-config.ts       # Safe canonical URL validation & JSON-LD serializer
├── tests/
│   ├── unit/                # Vitest unit tests (math, site config, HUD)
│   └── e2e/                 # Playwright Page Object Model & multi-device E2E specs
├── SITEMAP.md               # Visual site, route & interactive 3D feature map
├── LICENSE                  # Apache License 2.0
├── NOTICE                   # Mandatory attribution notice
├── CITATION.cff             # Citation metadata for GitHub
├── next.config.ts           # Next.js configuration & security headers
├── vitest.config.ts         # Vitest + coverage configuration
└── playwright.config.ts     # Playwright multi-viewport WebGL E2E configuration
```

---

## Author, License & Attribution

Created by **[Vigneshwaran K](https://github.com/vigneshwaran-codes)** · Source: [github.com/vigneshwaran-codes/Mobius-strip](https://github.com/vigneshwaran-codes/Mobius-strip)

- Licensed under the **Apache License 2.0** — see [LICENSE](./LICENSE) and [NOTICE](./NOTICE).
- If you fork, adapt, or publish a derivative of this template, retain the copyright and `NOTICE` attribution giving credit to **Vigneshwaran K**.
- Citation metadata is included in [CITATION.cff](./CITATION.cff).

---
