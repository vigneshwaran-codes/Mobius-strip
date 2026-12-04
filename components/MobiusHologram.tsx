'use client'

import dynamic from 'next/dynamic'
import React, { useEffect, useState } from 'react'
import {
  ArrowUpIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  PauseIcon,
  PlayIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  ScissorsIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
  XIcon,
} from 'lucide-react'

import { MobiusPreloader } from './MobiusPreloader'
import type { CutMode, ViewName } from './MobiusScene'

const MobiusScene = dynamic(() => import('./MobiusScene').then((m) => m.MobiusScene), {
  ssr: false,
})

type Props = Partial<typeof args>

export default function MobiusHologram(props: Props) {
  const merged = { ...args, ...props }
  const [view, setView] = useState<ViewName>('hero')
  const [viewNonce, setViewNonce] = useState(0)
  const [introNonce, setIntroNonce] = useState(0)
  const [rotating, setRotating] = useState(merged.autoRotate)
  const [cutMode, setCutMode] = useState<CutMode>(merged.cutMobius ? 'cut' : 'idle')
  const [cutPct, setCutPct] = useState(merged.cutMobius ? 100 : 0)
  const [cutStage, setCutStage] = useState<0 | 1 | 2 | 3>(merged.cutMobius ? 3 : 0)
  const [direction, setDirection] = useState<'forward' | 'reverse'>(merged.flowDirection as 'forward' | 'reverse')

  // Minimalist progressive-disclosure Three.js customize menu (closed by default per Hick's Law)
  const [sceneReady, setSceneReady] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [openFolders, setOpenFolders] = useState({ layers: true, geometry: true, fx: true })
  const [flowSpeed, setFlowSpeed] = useState(merged.flowSpeed)
  const [bloom, setBloom] = useState(merged.bloom)
  const [particleCount, setParticleCount] = useState(merged.particleCount)
  const [boxCount, setBoxCount] = useState(merged.boxCount)
  const [stripWidth, setStripWidth] = useState(merged.stripWidth)
  const [boxDepth, setBoxDepth] = useState(merged.boxDepth)
  const [explodePreview, setExplodePreview] = useState(merged.explodePreview)
  const [showGlass, setShowGlass] = useState(merged.showGlass)
  const [showLattice, setShowLattice] = useState(merged.showLattice)
  const [showEdge, setShowEdge] = useState(merged.showEdge)
  const [showParticles, setShowParticles] = useState(merged.showParticles)
  const [showProjection, setShowProjection] = useState(merged.showProjection)

  useEffect(() => setRotating(merged.autoRotate), [merged.autoRotate])
  useEffect(() => setDirection(merged.flowDirection as 'forward' | 'reverse'), [merged.flowDirection])
  useEffect(() => setFlowSpeed(merged.flowSpeed), [merged.flowSpeed])
  useEffect(() => setBloom(merged.bloom), [merged.bloom])
  useEffect(() => setParticleCount(merged.particleCount), [merged.particleCount])
  useEffect(() => setBoxCount(merged.boxCount), [merged.boxCount])
  useEffect(() => setStripWidth(merged.stripWidth), [merged.stripWidth])
  useEffect(() => setBoxDepth(merged.boxDepth), [merged.boxDepth])
  useEffect(() => setExplodePreview(merged.explodePreview), [merged.explodePreview])
  useEffect(() => setShowGlass(merged.showGlass), [merged.showGlass])
  useEffect(() => setShowLattice(merged.showLattice), [merged.showLattice])
  useEffect(() => setShowEdge(merged.showEdge), [merged.showEdge])
  useEffect(() => setShowParticles(merged.showParticles), [merged.showParticles])
  useEffect(() => setShowProjection(merged.showProjection), [merged.showProjection])
  useEffect(() => setCutMode(merged.cutMobius ? 'cut' : 'idle'), [merged.cutMobius])

  useEffect(() => {
    const fallback = window.setTimeout(() => setSceneReady(true), 1400)
    return () => window.clearTimeout(fallback)
  }, [])

  const resetStrip = () => {
    setFlowSpeed(args.flowSpeed)
    setBloom(args.bloom)
    setParticleCount(args.particleCount)
    setBoxCount(args.boxCount)
    setStripWidth(args.stripWidth)
    setBoxDepth(args.boxDepth)
    setExplodePreview(args.explodePreview)
    setShowGlass(args.showGlass)
    setShowLattice(args.showLattice)
    setShowEdge(args.showEdge)
    setShowParticles(args.showParticles)
    setShowProjection(args.showProjection)
    setCutMode('idle')
  }

  const goTo = (v: ViewName) => {
    setView(v)
    setViewNonce((n) => n + 1)
    if (v === 'tour') setRotating(true)
  }

  const replayIntro = () => {
    setView('hero')
    setViewNonce((n) => n + 1)
    setRotating(true)
    setIntroNonce((n) => n + 1)
  }

  const handleCutProgress = (pct: number, stage: 0 | 1 | 2 | 3) => {
    setCutPct(pct)
    setCutStage(stage)
  }

  const handleCutAction = () => {
    if (cutMode === 'idle') {
      setCutMode('knife')
      setView('hero')
      setViewNonce((n) => n + 1)
    } else if (cutMode === 'knife') {
      setCutMode('auto')
    } else if (cutMode === 'cut') {
      setCutMode('idle')
    }
  }

  const headlineText =
    cutStage === 3 || cutMode === 'cut'
      ? 'Double Loop Revealed'
      : cutMode === 'knife' || cutMode === 'auto' || cutStage > 0
        ? 'Center Cut Active'
        : 'Möbius Manifold'

  const storyCaption =
    cutMode === 'knife' && cutStage < 2
      ? 'Drag along dashed line v = 0 to cut · Or tap Auto Cut'
      : cutStage === 1
        ? '01 / 03 · Cutting along v = 0'
        : cutStage === 2
          ? '02 / 03 · Unfolding 4π loop'
          : cutStage === 3
            ? '03 / 03 · 4π loop · 2 twists · 2 sides'
            : !rotating
              ? 'Paused · Drag to orbit'
              : view === 'perspective'
                ? '3D · Three.js perspective view'
                : view === 'detail'
                  ? 'Detail · 180° half-twist'
                : view === 'top'
                  ? 'Top · 4π boundary edge'
                  : view === 'tour'
                    ? 'Tour · Auto orbit'
                    : 'Playing · Touch or drag strip'

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-void font-hud text-ice select-none">
      <MobiusPreloader ready={sceneReady} />
      <MobiusScene
        autoRotate={rotating}
        flowSpeed={flowSpeed}
        flowDirection={direction}
        bloom={bloom}
        particleCount={particleCount}
        boxCount={boxCount}
        stripWidth={stripWidth}
        boxDepth={boxDepth}
        hoverSplit={merged.hoverSplit}
        explodePreview={explodePreview}
        showGlass={showGlass}
        showLattice={showLattice}
        showEdge={showEdge}
        showParticles={showParticles}
        showProjection={showProjection}
        cutMode={cutMode}
        view={view}
        viewNonce={viewNonce}
        introNonce={introNonce}
        onReady={() => setSceneReady(true)}
        onCutProgress={handleCutProgress}
        onCutComplete={() => setCutMode('cut')}
      />

      {merged.showHud && (
        <>
          {/* Subtle corner stage registration guides framing the 3D hologram projection */}
          <div className="pointer-events-none absolute inset-3 z-0 sm:inset-6 lg:inset-8" aria-hidden="true">
            <span className="absolute left-0 top-0 h-3.5 w-3.5 border-l border-t border-holo/25 sm:h-4 sm:w-4" />
            <span className="absolute right-0 top-0 h-3.5 w-3.5 border-r border-t border-holo/25 sm:h-4 sm:w-4" />
            <span className="absolute bottom-0 left-0 h-3.5 w-3.5 border-b border-l border-holo/25 sm:h-4 sm:w-4" />
            <span className="absolute bottom-0 right-0 h-3.5 w-3.5 border-b border-r border-holo/25 sm:h-4 sm:w-4" />
          </div>

          {/* Stepped holographic topology HUD — responsive across mobile, tablet & desktop */}
          <header className="pointer-events-none absolute inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-10 flex flex-col gap-1.5 sm:inset-x-auto sm:left-6 sm:top-6 sm:max-w-lg sm:gap-2 lg:left-8 lg:top-8 lg:max-w-xl">
            {/* Row 1: MÖBIUS TOPOLOGY + INVARIANTS (always visible including mobile) */}
            <div className="flex flex-wrap items-start justify-between gap-2 sm:justify-start sm:gap-6 lg:gap-8">
              <div className="flex flex-col gap-1 sm:gap-1.5">
                <p className="holo-title-top">Möbius Topology</p>
                <p className="holo-subtitle">Non-Orientable Surface · Euler χ = 0</p>
              </div>

              <div className="flex flex-col gap-1 sm:gap-1.5 sm:pl-2 sm:pt-1 lg:pl-4">
                <span className="holo-date-label">Invariants</span>
                <BracketDateRow
                  parts={cutStage === 3 ? ['360°', '2× ½', '4π'] : ['180°', '1 SIDE', '1 EDGE']}
                />
              </div>
            </div>

            {/* Row 2: Luminous condensed display banner with calibration ticks */}
            <div className="relative flex items-center gap-2 pt-0.5 sm:gap-3 sm:pt-1.5 lg:gap-4">
              <div className="hidden items-center gap-2 sm:flex" aria-hidden="true">
                <span className="h-5 w-1 rounded-md bg-white/35" />
                <span className="hud-value text-holo-dim">v=0</span>
                <span className="h-px w-5 bg-white/30 lg:w-6" />
              </div>

              <h1 className="holo-model-banner">{headlineText}</h1>

              <span className="hidden h-px w-8 bg-white/25 md:inline-block" aria-hidden="true" />
            </div>

            {/* Row 3: CUT SEAM telemetry (shown on tablet/desktop and on mobile while cutting) */}
            <div
              className={`flex-col gap-1.5 sm:flex sm:pl-2 lg:pl-4 ${
                cutMode !== 'idle' || cutStage > 0 ? 'flex' : 'hidden'
              }`}
            >
              <div className="hidden items-center gap-4 sm:flex" aria-hidden="true">
                <span className="h-px w-20 bg-white/15 lg:w-24" />
                <span className="h-3 w-px bg-white/25" />
                <span className="h-px w-16 bg-white/15 lg:w-20" />
              </div>

              <div className="flex flex-col gap-1 sm:gap-1.5">
                <span className="holo-date-label">Center Cut Seam · v = 0</span>
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <BracketDateRow
                    parts={[
                      cutMode === 'knife'
                        ? 'KNIFE'
                        : cutMode === 'auto'
                          ? 'AUTO'
                          : cutMode === 'cut'
                            ? 'LOOP'
                            : 'INTACT',
                      `${cutPct}%`,
                      '4π',
                    ]}
                  />
                </div>
              </div>
            </div>

            {/* Row 4: LOOP SPAN readout + live interactive story caption */}
            <div className="flex flex-col gap-1 pt-0.5 sm:gap-1.5 sm:pt-1">
              <div className="flex items-center gap-2 sm:gap-3 lg:gap-4">
                <span className="h-5 w-1 bg-white/80 shadow-[0_0_8px_rgba(223,248,255,0.45)] sm:h-6" aria-hidden="true" />
                <div className="flex flex-col">
                  <span className="holo-micro-stack">Loop</span>
                  <span className="holo-micro-stack">Span</span>
                </div>
                <div className="flex items-baseline gap-1.5 pl-1 sm:gap-2 sm:pl-2">
                  <span className="holo-percent-value">
                    {cutStage === 3 ? '200.0' : cutPct > 0 ? `${100 + cutPct}.0` : '100.0'}
                  </span>
                  <span className="holo-percent-unit">%</span>
                </div>
              </div>

              <div className="flex items-start gap-2 sm:items-center">
                <span
                  className={`mt-1 h-2 w-2 shrink-0 rounded-full sm:mt-0 ${
                    cutMode === 'knife' || cutMode === 'auto'
                      ? 'bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.9)]'
                      : rotating
                        ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.85)]'
                        : 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)]'
                  }`}
                />
                <p className="hud-eyebrow max-w-[calc(100vw-2.5rem)] text-holo-soft drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)] sm:max-w-md lg:max-w-lg">
                  {storyCaption}
                </p>
              </div>
            </div>
          </header>

          {/* Subtle top-right directional stage cue on tablet/desktop */}
          <div className="pointer-events-none absolute right-6 top-6 z-10 hidden items-center gap-2 rounded-md border border-white/10 bg-white/[0.03] px-3 py-1.5 backdrop-blur-xl md:flex lg:right-8 lg:top-8">
            <ArrowUpIcon className={`h-3.5 w-3.5 ${showProjection ? 'text-holo' : 'text-holo-dim'}`} />
            <span className="hud-eyebrow text-holo-soft">
              {showProjection ? 'Mat → Strip Projection' : 'Projection Off'}
            </span>
          </div>

          {/* Mobile/tablet tap-outside backdrop for Options drawer */}
          {menuOpen && (
            <div
              className="fixed inset-0 z-20 bg-black/55 backdrop-blur-[2px] lg:hidden"
              aria-hidden="true"
              onClick={() => setMenuOpen(false)}
            />
          )}

          {/* Three.js customize inspector menu (top-right on desktop, bottom sheet on mobile/tablet) */}
          {menuOpen && (
            <aside
              id="mobius-options-panel"
              aria-label="More strip controls"
              className="fixed inset-x-3 bottom-[max(8.5rem,calc(env(safe-area-inset-bottom)+8rem))] z-30 flex max-h-[52dvh] flex-col overflow-y-auto overscroll-contain rounded-md border border-glacier/25 bg-panel/95 shadow-[inset_0_1px_0_rgba(215,248,255,0.2),0_24px_48px_rgba(0,0,0,0.88)] backdrop-blur-2xl sm:inset-x-auto sm:bottom-36 sm:right-6 sm:w-80 sm:max-h-[58dvh] lg:top-20 lg:bottom-auto lg:right-8 lg:w-80 lg:max-h-[calc(100dvh-10rem)]"
            >
              <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-3 py-2">
                <div className="flex items-center gap-2">
                  <SlidersHorizontalIcon className="h-3.5 w-3.5 text-glacier" />
                  <span className="hud-caption font-semibold text-glacier-frost">Customize</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDirection((d) => (d === 'forward' ? 'reverse' : 'forward'))}
                    className="flex min-h-7 items-center gap-1 rounded-md border border-white/15 bg-black/40 px-2 py-0.5 text-holo-soft transition-colors hover:border-glacier/40 hover:text-ice"
                    title="Reverse particle flow"
                  >
                    <RefreshCwIcon className="h-3 w-3" />
                    <span className="hud-value">{direction === 'forward' ? '↻' : '↺'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={resetStrip}
                    title="Reset parameters"
                    className="flex min-h-7 min-w-7 items-center justify-center rounded-md border border-white/15 bg-black/40 p-1 text-holo-soft transition-colors hover:border-glacier/40 hover:text-ice"
                  >
                    <RotateCcwIcon className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMenuOpen(false)}
                    aria-label="Close panel"
                    title="Close menu"
                    className="flex min-h-7 min-w-7 items-center justify-center rounded-md border border-white/15 bg-black/40 p-1 text-holo-soft transition-colors hover:border-glacier/40 hover:text-ice"
                  >
                    <XIcon className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <GuiFolder
                title="Layers"
                open={openFolders.layers}
                onToggle={() => setOpenFolders((f) => ({ ...f, layers: !f.layers }))}
              >
                <LayerToggle label="Glass" active={showGlass} onClick={() => setShowGlass((v) => !v)} />
                <LayerToggle label="Rulings" active={showLattice} onClick={() => setShowLattice((v) => !v)} />
                <LayerToggle label="Boundary" active={showEdge} onClick={() => setShowEdge((v) => !v)} />
                <LayerToggle label="Particles" active={showParticles} onClick={() => setShowParticles((v) => !v)} />
                <LayerToggle label="Projection" active={showProjection} onClick={() => setShowProjection((v) => !v)} />
              </GuiFolder>

              <GuiFolder
                title="Geometry"
                open={openFolders.geometry}
                onToggle={() => setOpenFolders((f) => ({ ...f, geometry: !f.geometry }))}
              >
                <SliderRow
                  label="Strip Width"
                  valueText={stripWidth.toFixed(2)}
                  min={0.65}
                  max={1.35}
                  step={0.02}
                  value={stripWidth}
                  onChange={setStripWidth}
                />
                <SliderRow
                  label="Density"
                  valueText={`${boxCount}`}
                  min={44}
                  max={116}
                  step={4}
                  value={boxCount}
                  onChange={setBoxCount}
                />
                <SliderRow
                  label="Split View"
                  valueText={`${Math.round(explodePreview * 100)}%`}
                  min={0}
                  max={1}
                  step={0.05}
                  value={explodePreview}
                  onChange={setExplodePreview}
                />
              </GuiFolder>

              <GuiFolder
                title="Motion & Bloom"
                open={openFolders.fx}
                onToggle={() => setOpenFolders((f) => ({ ...f, fx: !f.fx }))}
              >
                <SliderRow
                  label="Flow Speed"
                  valueText={`${flowSpeed.toFixed(1)}×`}
                  min={0}
                  max={3}
                  step={0.1}
                  value={flowSpeed}
                  onChange={setFlowSpeed}
                />
                <SliderRow
                  label="Glow"
                  valueText={bloom.toFixed(2)}
                  min={0}
                  max={1.2}
                  step={0.05}
                  value={bloom}
                  onChange={setBloom}
                />
              </GuiFolder>
            </aside>
          )}

          {/* Responsive 2-tier mobile/tablet dock -> 1-tier desktop dock with always-visible Options menu */}
          <nav
            aria-label="Möbius scene controls"
            className="fixed inset-x-2 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex flex-col items-center gap-1.5 sm:inset-x-6 lg:bottom-7"
          >
            <div className="flex w-full max-w-[27rem] flex-col gap-1.5 rounded-xl border border-white/15 bg-gradient-to-b from-holo/[0.1] via-white/[0.04] to-black/80 p-1.5 shadow-[inset_0_1px_0_rgba(215,248,255,0.22),0_16px_40px_rgba(0,0,0,0.75)] backdrop-blur-2xl sm:max-w-xl sm:p-2 lg:w-auto lg:max-w-none lg:flex-row lg:items-center lg:gap-2">
              <div className="flex flex-wrap items-center justify-between gap-1 sm:justify-center sm:gap-2">
                <div className="flex items-center gap-1 sm:gap-1.5">
                  <button
                    type="button"
                    onClick={handleCutAction}
                    disabled={cutMode === 'auto'}
                    className={`flex min-h-10 items-center gap-1.5 rounded-lg border px-2.5 py-2 transition-all sm:min-h-9 sm:gap-2 sm:px-3 sm:py-1.5 ${
                      cutMode === 'cut'
                        ? 'border-alert/60 bg-alert/20 text-ice'
                        : cutMode === 'knife' || cutMode === 'auto'
                          ? 'border-amber-400/60 bg-amber-400/20 text-amber-200 hover:bg-amber-400/30'
                          : 'border-holo/45 bg-holo/15 text-ice hover:bg-holo/25'
                    }`}
                  >
                    <ScissorsIcon className={`h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4 ${cutMode === 'knife' || cutMode === 'auto' ? 'text-amber-300' : 'text-holo'}`} />
                    <span className="hud-caption whitespace-nowrap font-semibold">
                      {cutMode === 'idle'
                        ? 'Cut Strip'
                        : cutMode === 'knife'
                          ? 'Auto Cut'
                          : cutMode === 'auto'
                            ? `Cutting ${cutPct}%`
                            : 'Restore'}
                    </span>
                  </button>

                  {(cutMode === 'knife' || cutMode === 'auto') && (
                    <button
                      type="button"
                      onClick={() => setCutMode('idle')}
                      title="Exit knife tool"
                      className="flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-white/15 bg-white/[0.04] p-2 text-holo-soft transition-colors hover:text-ice sm:min-h-9 sm:min-w-9 sm:p-1.5"
                      aria-label="Cancel cut mode"
                    >
                      <XIcon className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setRotating((r) => !r)}
                  className={`flex min-h-10 items-center gap-1.5 rounded-lg border px-2.5 py-2 transition-colors sm:min-h-9 sm:gap-2 sm:px-3 sm:py-1.5 ${
                    rotating
                      ? 'border-holo/40 bg-holo/15 text-ice'
                      : 'border-amber-400/45 bg-amber-400/15 text-amber-200 hover:text-ice'
                  }`}
                  aria-label={rotating ? 'Pause 3D motion render' : 'Play 3D motion render'}
                >
                  {rotating ? <PauseIcon className="h-3.5 w-3.5 shrink-0 text-holo sm:h-4 sm:w-4" /> : <PlayIcon className="h-3.5 w-3.5 shrink-0 text-amber-300 sm:h-4 sm:w-4" />}
                  <span className="hud-caption whitespace-nowrap font-semibold">{rotating ? 'Pause' : 'Play'}</span>
                </button>

                <button
                  type="button"
                  onClick={replayIntro}
                  title="Replay 3D entrance motion render"
                  className="flex min-h-10 items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-2 py-2 text-holo-soft transition-colors hover:border-holo/40 hover:text-ice sm:min-h-9 sm:gap-2 sm:px-2.5 sm:py-1.5"
                >
                  <SparklesIcon className="h-3.5 w-3.5 shrink-0 text-holo sm:h-4 sm:w-4" />
                  <span className="hud-caption whitespace-nowrap font-semibold">Intro</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  aria-label="Options"
                  aria-expanded={menuOpen}
                  aria-controls="mobius-options-panel"
                  className={`flex min-h-10 items-center gap-1.5 rounded-lg border px-2.5 py-2 transition-colors sm:min-h-9 sm:gap-2 sm:px-3 sm:py-1.5 ${
                    menuOpen
                      ? 'border-holo/60 bg-holo/25 text-ice shadow-[0_0_16px_rgba(79,214,255,0.22)]'
                      : 'border-holo/30 bg-holo/[0.08] text-ice hover:border-holo/50 hover:bg-holo/15'
                  }`}
                >
                  <SlidersHorizontalIcon className="h-3.5 w-3.5 shrink-0 text-holo sm:h-4 sm:w-4" />
                  <span className="hud-caption whitespace-nowrap font-semibold">Options</span>
                  {menuOpen ? <ChevronDownIcon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" /> : <ChevronUpIcon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />}
                </button>
              </div>

              <div
                className="grid grid-cols-5 gap-1 border-t border-white/10 pt-1.5 lg:flex lg:items-center lg:gap-1.5 lg:border-l lg:border-t-0 lg:pl-2 lg:pt-0"
                role="group"
                aria-label="Change view"
              >
                {VIEWS.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => goTo(v.id)}
                    title={v.id === 'perspective' ? 'View 3D model in Three.js perspective' : `${v.label} view`}
                    className={`min-h-9 rounded-md px-1.5 py-1.5 text-center transition-colors sm:px-2.5 ${
                      view === v.id
                        ? 'bg-holo/25 text-ice shadow-[inset_0_1px_0_rgba(210,248,255,0.25)]'
                        : 'text-holo-soft hover:bg-white/[0.06] hover:text-ice'
                    }`}
                  >
                    <span className="hud-caption font-semibold">{v.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <p className="pointer-events-none hidden hud-eyebrow text-holo-dim sm:block">
              {cutMode === 'knife'
                ? 'Drag along dashed line to cut · Or tap Auto Cut'
                : 'Touch or hover cells · Tap for wave · Drag to orbit'}
            </p>
          </nav>
        </>
      )}
    </main>
  )
}

export const args = {
  autoRotate: true,
  flowSpeed: 1,
  flowDirection: 'forward',
  bloom: 0.18,
  particleCount: 1600,
  boxCount: 84,
  stripWidth: 1.02,
  boxDepth: 0.16,
  hoverSplit: 1.0,
  explodePreview: 0,
  showGlass: true,
  showLattice: true,
  showEdge: true,
  showParticles: true,
  showProjection: true,
  cutMobius: false,
  showHud: true,
}

export const argTypes = {
  autoRotate: { control: 'boolean' },
  flowSpeed: { control: 'range', min: 0, max: 3, step: 0.1 },
  flowDirection: { control: 'radio', options: ['forward', 'reverse'] },
  bloom: { control: 'range', min: 0, max: 1.2, step: 0.05 },
  particleCount: { control: 'range', min: 200, max: 4000, step: 100 },
  boxCount: { control: 'range', min: 44, max: 116, step: 4 },
  stripWidth: { control: 'range', min: 0.65, max: 1.35, step: 0.02 },
  boxDepth: { control: 'range', min: 0.1, max: 0.3, step: 0.01 },
  hoverSplit: { control: 'range', min: 0.2, max: 2, step: 0.05 },
  explodePreview: { control: 'range', min: 0, max: 1, step: 0.05 },
  showGlass: { control: 'boolean' },
  showLattice: { control: 'boolean' },
  showEdge: { control: 'boolean' },
  showParticles: { control: 'boolean' },
  showProjection: { control: 'boolean' },
  cutMobius: { control: 'boolean' },
  showHud: { control: 'boolean' },
}

const VIEWS: { id: ViewName; label: string }[] = [
  { id: 'hero', label: 'Hero' },
  { id: 'perspective', label: '3D' },
  { id: 'detail', label: 'Detail' },
  { id: 'top', label: 'Top' },
  { id: 'tour', label: 'Tour' },
]

function BracketDateRow({ parts }: { parts: [string, string, string] }) {
  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      {parts.map((part, idx) => (
        <React.Fragment key={idx}>
          <span className="relative rounded-md border border-white/25 bg-white/[0.03] px-2 py-0.5 backdrop-blur-sm sm:px-3 sm:py-1">
            <span className="holo-date-num">{part}</span>
          </span>
          {idx < parts.length - 1 && (
            <span className="flex flex-col gap-1 sm:gap-2" aria-hidden="true">
              <span className="h-0.5 w-0.5 bg-white/50" />
              <span className="h-0.5 w-0.5 bg-white/50" />
            </span>
          )}
        </React.Fragment>
      ))}
    </div>
  )
}

function GuiFolder({
  title,
  open,
  onToggle,
  children,
}: {
  title: string
  open: boolean
  onToggle: () => void
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col border-b border-white/10 last:border-b-0">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex items-center justify-between bg-white/[0.03] px-3 py-2 text-left transition-colors hover:bg-white/[0.06]"
      >
        <div className="flex items-center gap-2">
          {open ? (
            <ChevronDownIcon className="h-3.5 w-3.5 text-glacier" />
          ) : (
            <ChevronRightIcon className="h-3.5 w-3.5 text-holo-dim" />
          )}
          <span className="hud-eyebrow text-ice">{title}</span>
        </div>
      </button>
      {open && (
        <div className="flex flex-col gap-2 border-l-2 border-glacier/35 bg-black/25 px-3 py-2">
          {children}
        </div>
      )}
    </div>
  )
}

function LayerToggle({
  label,
  active,
  onClick,
}: {
  label: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className="flex min-h-8 touch-manipulation items-center justify-between rounded-md border border-white/10 bg-white/[0.02] px-2.5 py-1 transition-colors hover:border-glacier/35 hover:bg-white/[0.05]"
    >
      <span className={`hud-caption ${active ? 'text-ice' : 'text-holo-dim'}`}>{label}</span>
      <span
        className={`flex h-4 w-4 items-center justify-center rounded-md border transition-colors ${
          active ? 'border-glacier bg-glacier/25 text-glacier-frost' : 'border-white/20 bg-black/40 text-transparent'
        }`}
        aria-hidden="true"
      >
        <CheckIcon className="h-3 w-3" />
      </span>
    </button>
  )
}

function SliderRow({
  label,
  valueText,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string
  valueText: string
  min: number
  max: number
  step: number
  value: number
  onChange: (v: number) => void
}) {
  const pct = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100))
  return (
    <label className="grid grid-cols-[minmax(0,5.25rem)_1fr_auto] items-center gap-2 py-0.5 touch-manipulation">
      <span className="hud-caption truncate text-holo-soft">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={{
          background: `linear-gradient(90deg, rgba(124,230,255,0.68) ${pct}%, rgba(255,255,255,0.12) ${pct}%)`,
        }}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-md accent-glacier"
      />
      <span className="min-w-[3rem] rounded-md border border-white/15 bg-black/45 px-1.5 py-0.5 text-right hud-value tabular-nums text-glacier-frost">
        {valueText}
      </span>
    </label>
  )
}
