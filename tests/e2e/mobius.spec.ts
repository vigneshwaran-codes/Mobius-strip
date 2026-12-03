import { expect, test } from '@playwright/test'

import { MobiusPage } from './pages/MobiusPage'

test.describe('Möbius Strip 3D Hologram E2E', () => {
  test('renders WebGL 3D canvas with zero console/page errors and valid security/SEO endpoints', async ({
    page,
    request,
  }) => {
    const pageErrors: string[] = []
    const consoleErrors: string[] = []
    page.on('pageerror', (err) => pageErrors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })

    const mobius = new MobiusPage(page)
    await mobius.goto()

    await expect(page).toHaveTitle(/Möbius Strip · Interactive 3D WebGL Hologram/)
    await expect(mobius.headline).toHaveText('Möbius Manifold')

    const box = await mobius.canvas.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.width).toBeGreaterThan(250)
    expect(box!.height).toBeGreaterThan(300)

    // Verify WebGL context is active and layout has no horizontal overflow
    const layoutMetrics = await page.evaluate(() => {
      const c = document.querySelector('canvas')
      const hasOverflow = document.documentElement.scrollWidth > window.innerWidth
      return {
        hasCanvas: !!c,
        canvasW: c?.width ?? 0,
        canvasH: c?.height ?? 0,
        hasOverflow,
      }
    })
    expect(layoutMetrics.hasCanvas).toBe(true)
    expect(layoutMetrics.canvasW).toBeGreaterThan(0)
    expect(layoutMetrics.canvasH).toBeGreaterThan(0)
    expect(layoutMetrics.hasOverflow).toBe(false)

    // Verify favicon, graph images, SEO endpoints & HTTP security headers
    const homeResp = await request.get('/')
    expect(homeResp.status()).toBe(200)
    const headers = homeResp.headers()
    expect(headers['x-content-type-options']).toBe('nosniff')
    expect(headers['x-frame-options']).toBe('DENY')
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin')
    expect(headers['permissions-policy']).toContain('camera=()')

    for (const assetPath of ['/icon.svg', '/apple-icon', '/opengraph-image', '/twitter-image', '/robots.txt', '/sitemap.xml']) {
      const resp = await request.get(assetPath)
      expect(resp.status(), `Expected HTTP 200 for ${assetPath}`).toBe(200)
    }

    expect(pageErrors).toEqual([])
    expect(consoleErrors).toEqual([])
  })

  test('supports Play/Pause, View Switching, Options drawer, and 3D Scissor Cut -> Unfold -> Restore', async ({
    page,
  }, testInfo) => {
    const pageErrors: string[] = []
    page.on('pageerror', (err) => pageErrors.push(err.message))

    if (testInfo.project.name === 'chromium') {
      await page.emulateMedia({ reducedMotion: 'reduce' })
    }

    const mobius = new MobiusPage(page)
    await mobius.goto()

    // 1. Play / Pause toggle
    await mobius.playPauseBtn.click()
    await expect(page.getByText(/paused/i)).toBeVisible()
    await mobius.playPauseBtn.click()
    await expect(page.getByText(/playing/i)).toBeVisible()

    // 2. View presets & Intro
    await mobius.detailViewBtn.click()
    await mobius.topViewBtn.click()
    await mobius.tourViewBtn.click()
    await mobius.introBtn.click()
    await expect(mobius.heroViewBtn).toBeVisible()

    // 3. Progressive-disclosure Options panel (always visible & labeled on mobile/tablet/desktop)
    await expect(mobius.optionsBtn).toContainText('Options')
    await expect(mobius.optionsBtn).toBeInViewport()
    await expect(mobius.introBtn).toContainText('Intro')
    if (testInfo.project.name !== 'chromium') {
      await page.screenshot({ path: `test-results/e2e-${testInfo.project.name}-hud.png` })
    }
    await expect(mobius.optionsPanel).not.toBeVisible()
    await mobius.optionsBtn.click()
    await expect(mobius.optionsPanel).toBeVisible()
    await expect(mobius.optionsPanel).toBeInViewport()
    if (testInfo.project.name !== 'chromium') {
      await page.screenshot({ path: `test-results/e2e-${testInfo.project.name}-options-open.png` })
    }
    await page.getByRole('button', { name: 'Projection' }).click()
    await page.getByTitle('Reset parameters').click()
    await mobius.optionsBtn.click()
    await expect(mobius.optionsPanel).not.toBeVisible()

    // 4. Touch / drag hover wave & manual Knife Cut across strip
    await mobius.cutStripBtn.click()
    await expect(mobius.headline).toHaveText('Center Cut Active')
    // Touch/drag along the band slices manually in both desktop and touch devices
    const box = await mobius.canvas.boundingBox()
    if (!box) throw new Error('Canvas bounding box unavailable')
    const sliceY = box.y + box.height * 0.48
    await page.mouse.move(box.x + box.width * 0.34, sliceY)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width * 0.64, sliceY, { steps: 14 })
    await page.mouse.up()

    if (testInfo.project.name === 'chromium') {
      await mobius.autoCutBtn.click()

      // Wait for scissor traversal + unfold to complete
      await expect(mobius.headline).toHaveText('Double Loop Revealed', { timeout: 45000 })
      await expect(mobius.restoreBtn).toBeVisible()
      await page.screenshot({ path: 'test-results/e2e-double-loop.png' })

      // Restore: button label flips to 'Cut Strip' instantly on setCutMode('idle')
      await mobius.restoreBtn.click()
      await expect(mobius.cutStripBtn).toBeVisible({ timeout: 10000 })
    } else {
      await mobius.cancelCutBtn.click()
      await expect(mobius.cutStripBtn).toBeVisible()
    }

    expect(pageErrors).toEqual([])
  })
})
