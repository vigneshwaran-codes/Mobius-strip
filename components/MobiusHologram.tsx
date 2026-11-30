'use client'

import dynamic from 'next/dynamic'
import React, { useEffect, useState } from 'react'
import {
  ArrowUpIcon,
  ChevronDownIcon,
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

  // Minimalist progressive-disclosure controls menu (closed by default per Hick's Law)
  const [menuOpen, setMenuOpen] = useState(false)
  const [flowSpeed, setFlowSpeed] = useState(merged.flowSpeed)
  const [bloom, setBloom] = useState(merged.bloom)
  const [particleCount, setParticleCount] = useState(merged.particleCount)
  const [boxCount, setBoxCount] = useState(merged.boxCount)
  const [stripWidth, setStripWidth] = useState(merged.stripWidth)
  const [boxDepth, setBoxDepth] = useState(merged.boxDepth)
  const [hoverSplit, setHoverSplit] = useState(merged.hoverSplit)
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
  useEffect(() => setHoverSplit(merged.hoverSplit), [merged.hoverSplit])
  useEffect(() => setExplodePreview(merged.explodePreview), [merged.explodePreview])
  useEffect(() => setShowGlass(merged.showGlass), [merged.showGlass])
  useEffect(() => setShowLattice(merged.showLattice), [merged.showLattice])
  useEffect(() => setShowEdge(merged.showEdge), [merged.showEdge])
  useEffect(() => setShowParticles(merged.showParticles), [merged.showParticles])
  useEffect(() => setShowProjection(merged.showProjection), [merged.showProjection])
  useEffect(() => setCutMode(merged.cutMobius ? 'cut' : 'idle'), [merged.cutMobius])

  const resetStrip = () => {
    setFlowSpeed(args.flowSpeed)
    setBloom(args.bloom)
    setParticleCount(args.particleCount)
    setBoxCount(args.boxCount)
    setStripWidth(args.stripWidth)
    setBoxDepth(args.boxDepth)
    setHoverSplit(args.hoverSplit)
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
      ? 'Knife Active · Trace cursor along the dashed center line (or click Auto Cut)'
      : cutStage === 1
        ? '01 / 03 · Scissors slicing along center meridian v = 0'
        : cutStage === 2
          ? '02 / 03 · Severed edges lifting into one continuous double loop'
          : cutStage === 3
            ? '03 / 03 · Single 4π loop unlocked (2 half-twists · two-sided)'
            : !rotating
              ? 'Paused · Drag to orbit or press Play to rotate 3D model'
              : view === 'detail'
                ? 'Detail · Inspecting 180° half-twist normal inversion'
                : view === 'top'
                  ? 'Top · Tracing the single unbroken 4π boundary edge'
                  : view === 'tour'
                    ? 'Showcase · Orbiting the continuous single-sided band'
                    : 'Playing · Rotating 3D model · Hover surface to flex glass cells'

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-void font-hud text-ice select-none">
      <MobiusScene
        autoRotate={rotating}
        flowSpeed={flowSpeed}
        flowDirection={direction}
        bloom={bloom}
        particleCount={particleCount}
        boxCount={boxCount}
        stripWidth={stripWidth}
        boxDepth={boxDepth}
        hoverSplit={hoverSplit}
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
        onCutProgress={handleCutProgress}
        onCutComplete={() => setCutMode('cut')}
      />

      {merged.showHud && (
        <>
          {/* Subtle corner stage registration guides framing the 3D hologram projection */}
          <div className="pointer-events-none absolute inset-4 z-0 sm:inset-8" aria-hidden="true">
            <span className="absolute left-0 top-0 h-4 w-4 border-l border-t border-holo/25" />
            <span className="absolute right-0 top-0 h-4 w-4 border-r border-t border-holo/25" />
            <span className="absolute bottom-0 left-0 h-4 w-4 border-b border-l border-holo/25" />
            <span className="absolute bottom-0 right-0 h-4 w-4 border-b border-r border-holo/25" />
          </div>

          {/* Stepped holographic topology HUD matching reference typeface & alignment */}
          <header className="pointer-events-none absolute left-4 top-4 z-10 flex max-w-[calc(100vw-2rem)] flex-col gap-2 sm:left-8 sm:top-8 sm:max-w-xl">
            {/* Row 1: MÖBIUS TOPOLOGY + stepped INVARIANTS */}
            <div className="flex flex-wrap items-start gap-4 sm:gap-8">
              <div className="flex flex-col gap-2">
                <p className="holo-title-top">Möbius Topology</p>
                <p className="holo-subtitle">Non-Orientable Surface · Euler χ = 0</p>
              </div>

              <div className="hidden flex-col gap-2 pt-2 sm:flex sm:pl-4">
                <span className="holo-date-label">Invariants</span>
                <BracketDateRow
                  parts={cutStage === 3 ? ['360°', '2× ½', '4π'] : ['180°', '1 SIDE', '1 EDGE']}
                />
              </div>
            </div>

            {/* Row 2: Luminous condensed display banner with calibration ticks */}
            <div className="relative flex items-center gap-2 pt-1 sm:gap-4 sm:pt-2">
              <div className="hidden items-center gap-2 sm:flex" aria-hidden="true">
                <span className="h-5 w-1 rounded-md bg-white/35" />
                <span className="hud-value text-holo-dim">v=0</span>
                <span className="h-px w-6 bg-white/30" />
              </div>

              <h1 className="holo-model-banner">{headlineText}</h1>

              <span className="hidden h-px w-8 bg-white/25 md:inline-block" aria-hidden="true" />
            </div>

            {/* Subtle schematic connector trace + Row 3: CUT SEAM */}
            <div className="flex flex-col gap-2 sm:pl-4">
              <div className="hidden items-center gap-4 sm:flex" aria-hidden="true">
                <span className="h-px w-24 bg-white/15" />
                <span className="h-3 w-px bg-white/25" />
                <span className="h-px w-20 bg-white/15" />
              </div>

              <div className="hidden flex-col gap-2 sm:flex">
                <span className="holo-date-label">Center Cut Seam · v = 0</span>
                <div className="flex items-center gap-2">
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
                  <span className="h-px w-4 bg-white/25" aria-hidden="true" />
                  <span className="rounded-md border border-white/25 bg-white/[0.04] px-2 py-1 hud-value text-holo-soft">
                    Three.js VFX
                  </span>
                </div>
              </div>
            </div>

            {/* Row 4: SURFACE SPAN readout + live interactive story caption */}
            <div className="flex flex-col gap-2 pt-1">
              <div className="flex items-center gap-2 sm:gap-4">
                <span className="h-6 w-1 bg-white/80 shadow-[0_0_8px_rgba(223,248,255,0.45)]" aria-hidden="true" />
                <div className="flex flex-col">
                  <span className="holo-micro-stack">Loop</span>
                  <span className="holo-micro-stack">Span</span>
                </div>
                <div className="flex items-baseline gap-2 pl-2">
                  <span className="holo-percent-value">
                    {cutStage === 3 ? '200.0' : cutPct > 0 ? `${100 + cutPct}.0` : '100.0'}
                  </span>
                  <span className="holo-percent-unit">%</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-md ${
                    cutMode === 'knife' || cutMode === 'auto'
                      ? 'bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.9)]'
                      : rotating
                        ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.85)]'
                        : 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)]'
                  }`}
                />
                <p className="hud-eyebrow text-holo-soft">{storyCaption}</p>
              </div>
            </div>
          </header>

          {/* Subtle top-right directional stage cue: Mat -> Manifold projection */}
          <div className="pointer-events-none absolute right-4 top-4 z-10 hidden items-center gap-2 rounded-md border border-white/10 bg-white/[0.03] px-3 py-1.5 backdrop-blur-xl sm:right-8 sm:top-8 lg:flex">
            <ArrowUpIcon className={`h-3.5 w-3.5 ${showProjection ? 'text-holo' : 'text-holo-dim'}`} />
            <span className="hud-eyebrow text-holo-soft">
              {showProjection ? 'Mat → Strip Projection' : 'Projection Off'}
            </span>
          </div>

          {/* Progressive-disclosure controls popover (hidden until toggled; mobile/tablet safe height) */}
          {menuOpen && (
            <aside
              id="mobius-options-panel"
              aria-label="More strip controls"
              className="absolute bottom-28 left-4 right-4 z-20 flex max-h-[52vh] flex-col gap-4 overflow-y-auto rounded-md border border-white/15 bg-gradient-to-b from-holo/[0.12] via-panel/85 to-black/80 p-4 shadow-[inset_0_1px_0_rgba(215,248,255,0.22),0_24px_48px_rgba(0,0,0,0.8)] backdrop-blur-2xl sm:bottom-24 sm:left-auto sm:right-8 sm:w-72"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="hud-caption font-display text-ice">Geometry & Motion</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDirection((d) => (d === 'forward' ? 'reverse' : 'forward'))}
                    className="flex items-center gap-2 rounded-md border border-white/15 bg-white/[0.04] px-2 py-1 text-holo-soft transition-colors hover:text-ice"
                    title="Reverse particle flow"
                  >
                    <RefreshCwIcon className="h-3.5 w-3.5" />
                    <span className="hud-value">{direction === 'forward' ? '↻' : '↺'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={resetStrip}
                    title="Reset parameters"
                    className="rounded-md border border-white/15 bg-white/[0.04] p-1.5 text-holo-soft transition-colors hover:text-ice"
                  >
                    <RotateCcwIcon className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="hud-eyebrow text-holo-soft">Layers</span>
                <div className="grid grid-cols-2 gap-2">
                  <LayerToggle label="Glass" active={showGlass} onClick={() => setShowGlass((v) => !v)} />
                  <LayerToggle label="Rulings" active={showLattice} onClick={() => setShowLattice((v) => !v)} />
                  <LayerToggle label="Boundary" active={showEdge} onClick={() => setShowEdge((v) => !v)} />
                  <LayerToggle label="Particles" active={showParticles} onClick={() => setShowParticles((v) => !v)} />
                  <LayerToggle label="Projection" active={showProjection} fullWidth onClick={() => setShowProjection((v) => !v)} />
                </div>
              </div>

              <div className="flex flex-col gap-2 border-t border-white/10 pt-2">
                <SliderRow
                  label="Hover Wave"
                  valueText={`${hoverSplit.toFixed(2)}×`}
                  min={0.2}
                  max={2}
                  step={0.05}
                  value={hoverSplit}
                  onChange={setHoverSplit}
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
              </div>
            </aside>
          )}

          {/* Minimalist responsive bottom action dock (mobile / tablet / desktop) */}
          <nav
            aria-label="Möbius scene controls"
            className="absolute inset-x-2 bottom-3 z-10 flex flex-col items-center gap-2 sm:inset-x-4 sm:bottom-8"
          >
            <div className="flex max-w-full flex-wrap items-center justify-center gap-2 rounded-md border border-white/15 bg-gradient-to-b from-holo/[0.1] via-white/[0.04] to-black/70 p-2 shadow-[inset_0_1px_0_rgba(215,248,255,0.22),0_16px_40px_rgba(0,0,0,0.75)] backdrop-blur-2xl">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCutAction}
                  disabled={cutMode === 'auto'}
                  className={`flex items-center gap-2 rounded-md border px-3 py-2 font-display transition-all sm:py-1.5 ${
                    cutMode === 'cut'
                      ? 'border-alert/60 bg-alert/20 text-ice'
                      : cutMode === 'knife' || cutMode === 'auto'
                        ? 'border-amber-400/60 bg-amber-400/20 text-amber-200 hover:bg-amber-400/30'
                        : 'border-holo/45 bg-holo/15 text-ice hover:bg-holo/25'
                  }`}
                >
                  <ScissorsIcon className={`h-4 w-4 ${cutMode === 'knife' || cutMode === 'auto' ? 'text-amber-300' : 'text-holo'}`} />
                  <span className="hud-caption font-semibold">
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
                    className="rounded-md border border-white/15 bg-white/[0.04] p-2 text-holo-soft transition-colors hover:text-ice sm:p-1.5"
                    aria-label="Cancel cut mode"
                  >
                    <XIcon className="h-4 w-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setRotating((r) => !r)}
                className={`flex items-center gap-2 rounded-md border px-3 py-2 transition-colors sm:py-1.5 ${
                  rotating
                    ? 'border-holo/40 bg-holo/15 text-ice'
                    : 'border-amber-400/45 bg-amber-400/15 text-amber-200 hover:text-ice'
                }`}
                aria-label={rotating ? 'Pause 3D motion render' : 'Play 3D motion render'}
              >
                {rotating ? <PauseIcon className="h-4 w-4 text-holo" /> : <PlayIcon className="h-4 w-4 text-amber-300" />}
                <span className="hud-caption font-semibold">{rotating ? 'Pause' : 'Play'}</span>
              </button>

              <button
                type="button"
                onClick={replayIntro}
                title="Replay 3D entrance motion render"
                className="flex items-center gap-2 rounded-md border border-white/15 bg-white/[0.04] px-2.5 py-2 text-holo-soft transition-colors hover:border-holo/40 hover:text-ice sm:py-1.5"
              >
                <SparklesIcon className="h-4 w-4 text-holo" />
                <span className="hud-caption hidden font-semibold sm:inline">Intro</span>
              </button>

              <div className="flex items-center gap-2 sm:border-l sm:border-white/15 sm:pl-2" role="group" aria-label="Change view">
                {VIEWS.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => goTo(v.id)}
                    className={`rounded-md px-2.5 py-2 transition-colors sm:py-1.5 ${
                      view === v.id
                        ? 'bg-holo/25 text-ice shadow-[inset_0_1px_0_rgba(210,248,255,0.25)]'
                        : 'text-holo-soft hover:bg-white/[0.06] hover:text-ice'
                    }`}
                  >
                    <span className="hud-caption font-semibold">{v.label}</span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-label="Options"
                aria-expanded={menuOpen}
                aria-controls="mobius-options-panel"
                className={`flex items-center gap-2 rounded-md border px-2.5 py-2 transition-colors sm:px-3 sm:py-1.5 ${
                  menuOpen
                    ? 'border-holo/50 bg-holo/20 text-ice'
                    : 'border-white/15 bg-white/[0.04] text-holo-soft hover:text-ice'
                }`}
              >
                <SlidersHorizontalIcon className="h-4 w-4 text-holo" />
                <span className="hud-caption hidden font-semibold md:inline">Options</span>
                {menuOpen ? <ChevronDownIcon className="h-4 w-4" /> : <ChevronUpIcon className="h-4 w-4" />}
              </button>
            </div>

            <p className="pointer-events-none hidden hud-eyebrow text-holo-dim md:block">
              {cutMode === 'knife'
                ? 'Trace dashed center draft line to slice · Drag with button to orbit · Click Auto Cut for guided cut'
                : 'Hover to flex cells · Click for soliton pulse · Drag to rotate strip'}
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
  { id: 'detail', label: 'Detail' },
  { id: 'top', label: 'Top' },
  { id: 'tour', label: 'Tour' },
]

function BracketDateRow({ parts }: { parts: [string, string, string] }) {
  return (
    <div className="flex items-center gap-2">
      {parts.map((part, idx) => (
        <React.Fragment key={idx}>
          <span className="relative rounded-md border border-white/25 bg-white/[0.03] px-3 py-1 backdrop-blur-sm">
            <span className="holo-date-num">{part}</span>
          </span>
          {idx < parts.length - 1 && (
            <span className="flex flex-col gap-2" aria-hidden="true">
              <span className="h-0.5 w-0.5 bg-white/50" />
              <span className="h-0.5 w-0.5 bg-white/50" />
            </span>
          )}
        </React.Fragment>
      ))}
    </div>
  )
}

function LayerToggle({
  label,
  active,
  fullWidth,
  onClick,
}: {
  label: string
  active: boolean
  fullWidth?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-md border px-2 py-1.5 transition-colors ${fullWidth ? 'col-span-2' : ''} ${
        active
          ? 'border-holo/50 bg-holo/20 text-ice shadow-[inset_0_1px_0_rgba(200,245,255,0.22)]'
          : 'border-white/10 bg-white/[0.03] text-holo-dim hover:text-holo-soft'
      }`}
    >
      <span className="hud-caption font-semibold">{label}</span>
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
  return (
    <label className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="hud-caption text-holo-soft">{label}</span>
        <span className="hud-value text-holo">{valueText}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="h-1 w-full cursor-pointer appearance-none rounded-md bg-holo/20 accent-holo"
      />
    </label>
  )
}
