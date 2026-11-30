import type { Locator, Page } from '@playwright/test'

export class MobiusPage {
  readonly page: Page
  readonly canvasHost: Locator
  readonly canvas: Locator
  readonly headline: Locator
  readonly cutStripBtn: Locator
  readonly autoCutBtn: Locator
  readonly cancelCutBtn: Locator
  readonly restoreBtn: Locator
  readonly playPauseBtn: Locator
  readonly introBtn: Locator
  readonly optionsBtn: Locator
  readonly optionsPanel: Locator
  readonly heroViewBtn: Locator
  readonly detailViewBtn: Locator
  readonly topViewBtn: Locator
  readonly tourViewBtn: Locator

  constructor(page: Page) {
    this.page = page
    this.canvasHost = page.getByTestId('mobius-canvas-host')
    this.canvas = this.canvasHost.locator('canvas')
    this.headline = page.getByRole('heading', { level: 1 })
    this.cutStripBtn = page.getByRole('button', { name: 'Cut Strip' })
    this.autoCutBtn = page.getByRole('button', { name: 'Auto Cut' })
    this.cancelCutBtn = page.getByRole('button', { name: 'Cancel cut mode' })
    this.restoreBtn = page.getByRole('button', { name: 'Restore' })
    this.playPauseBtn = page.getByRole('button', { name: /3D motion render/i })
    this.introBtn = page.getByTitle('Replay 3D entrance motion render')
    this.optionsBtn = page.getByRole('button', { name: /options/i })
    this.optionsPanel = page.getByLabel('More strip controls')
    this.heroViewBtn = page.getByRole('button', { name: 'Hero', exact: true })
    this.detailViewBtn = page.getByRole('button', { name: 'Detail', exact: true })
    this.topViewBtn = page.getByRole('button', { name: 'Top', exact: true })
    this.tourViewBtn = page.getByRole('button', { name: 'Tour', exact: true })
  }

  async goto() {
    await this.page.goto('/')
    await this.canvas.waitFor({ state: 'visible' })
  }

  async hoverAndMoveAlongCenter() {
    const box = await this.canvas.boundingBox()
    if (!box) throw new Error('Canvas bounding box unavailable')
    const y = box.y + box.height * 0.48
    await this.page.mouse.move(box.x + box.width * 0.36, y)
    await this.page.mouse.move(box.x + box.width * 0.62, y, { steps: 12 })
  }
}
