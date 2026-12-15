import { expect, test } from '@playwright/test'

test('muted loop, sound, showreel and manual pause', async ({ page }) => {
  await page.goto('/')
  const intro = page.locator('#intro')
  await expect(intro).toHaveJSProperty('muted', true)
  await expect(intro).toHaveJSProperty('loop', true)
  await expect.poll(() => intro.evaluate((video: HTMLVideoElement) => video.currentTime)).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Включить звук' }).click()
  await expect(intro).toHaveJSProperty('muted', false)
  await page.locator('.reel-link').click()
  await expect(intro).toHaveJSProperty('paused', true)
  await expect.poll(() => page.locator('#reel video').evaluate((video: HTMLVideoElement) => video.currentTime)).toBeGreaterThan(0)
  await page.keyboard.press('Escape')
  await expect(intro).toHaveJSProperty('paused', false)
  await page.locator('#playback').click()
  await page.locator('header .pill').click()
  await page.locator('#brief .close').click()
  await expect(intro).toHaveJSProperty('paused', true)
})

test('phone menu, portrait video, gallery and service selection', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expect.poll(() => page.locator('video').first().evaluate((el: HTMLVideoElement) => el.currentSrc)).toContain('studio-portrait.mp4')
  await page.getByRole('button', { name: 'Открыть меню' }).click()
  await page.locator('#nav a[href="#projects"]').click()
  await expect(page.locator('#nav')).toBeHidden()
  await expect(page.locator('.project').first()).toBeInViewport()
  await page.locator('.project').first().click()
  await expect(page.locator('#gallery')).toBeVisible()
  for (let i = 1; i <= 6; i++) {
    await expect(page.locator('#gallery-position')).toHaveText(i + ' / 6')
    await expect.poll(() => page.locator('#gallery-image').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
    await page.locator('#next').click()
  }
  await expect(page.locator('#gallery-position')).toHaveText('1 / 6')
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('#gallery-position')).toHaveText('6 / 6')
  await page.keyboard.press('Escape')
  await page.locator('summary').nth(1).click()
  await expect(page.locator('details[open]')).toHaveCount(1)
  await expect(page.locator('details[open]')).toContainText('Сцены и концерты')
})

test('reduced motion, contact links, validation and clipboard', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-write', 'clipboard-read'])
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.locator('#intro')).toHaveJSProperty('paused', true)
  await expect(page.locator('#contacts a[href^="tel:"]')).toHaveCount(2)
  await expect(page.locator('.contact-grid a[href^="mailto:"]')).toHaveAttribute('href', 'mailto:mail@basebeauty.ru')
  await page.locator('header .pill').click()
  await page.locator('#copy').click()
  await expect(page.locator('#message')).toBeFocused()
  await page.locator('#message').fill('Нужны декорации для съёмки.')
  await page.locator('#copy').click()
  await expect(page.locator('#copy')).toHaveText('Скопировано')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Нужны декорации для съёмки.')
})

test('layout stays within desktop and phone screens', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [[320,568],[360,740],[375,667],[390,844],[430,932],[640,820],[768,1024],[844,390],[920,720],[1024,768],[1440,900],[1920,1080]]) {
    await page.setViewportSize({width, height})
    const sizes = await page.evaluate(() => {
      const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()
      return {
        width: document.documentElement.scrollWidth,
        heroHeight: box('.hero').height,
        headerSpace: box('.hero-content .eyebrow').top - box('#header').bottom,
        footerSpace: box('.hero-bottom').top - box('.reel-link').bottom,
      }
    })
    expect(sizes.width, 'overflow at ' + width).toBe(width)
    expect(sizes.heroHeight, 'height at ' + width).toBe(height)
    expect(sizes.headerSpace, 'header at ' + width).toBeGreaterThan(0)
    expect(sizes.footerSpace, 'controls at ' + width).toBeGreaterThan(0)
  }
})
