import { test, expect } from '@playwright/test'
for (const model of ['LD2410C', 'LD2410S', 'LD2450'])
  test(model + ' simulator', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto('/')
    await page.getByRole('button', { name: new RegExp(model) }).click()
    if (model === 'LD2410C')
      await page.screenshot({ path: 'test-results/connect.png', fullPage: true })
    await page.getByRole('button', { name: 'Simulator', exact: true }).click()
    await page.getByText('Start simulator').click()
    await expect(page.getByText(/Firmware .+ · [1-9]/)).toBeVisible()
    if (model === 'LD2410C') {
      await page.getByText('Enable engineering mode').click()
      await expect(page.getByText('Disable engineering mode')).toBeVisible()
    }
    await expect(page.locator('.monitor')).toBeVisible()
    if (model !== 'LD2450') {
      const gate = page.getByRole('button', { name: /^Gate 3,/ })
      await gate.focus()
      await expect(gate.locator('em')).toHaveCount(2)
      const legend = page.locator('.monitor .legend')
      await expect(legend).toContainText(model === 'LD2410C' ? 'Threshold 29' : 'Trigger 47')
      await expect(legend).toContainText(model === 'LD2410C' ? 'Threshold 30' : 'Hold 32')
      if (model === 'LD2410S') {
        await expect(page.getByText('Gate energy (dB)')).toBeVisible()
        await expect(legend).toContainText(/Raw \d+/)
        await expect(page.getByRole('button', { name: /^Gate 15,/ }).locator('em')).toHaveCount(2)
      }
    }
    await page.screenshot({ path: 'test-results/' + model + '.png', fullPage: true })
    await page.getByRole('link', { name: 'Configuration' }).click()
    const field =
      model === 'LD2450'
        ? page.getByLabel('Tracking mode')
        : page.getByRole('spinbutton', { name: /delay|timeout/i }).first()
    if (model === 'LD2450') {
      await field.selectOption('1')
      const plot = page.getByRole('img', { name: /Radar field/ })
      await plot.scrollIntoViewIfNeeded()
      const box = (await plot.boundingBox())!
      await page.mouse.move(box.x + box.width * 0.35, box.y + box.height * 0.35)
      await page.mouse.down()
      await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.55)
      await page.mouse.up()
      await expect(page.getByRole('spinbutton', { name: /Zone 1 X1/ })).toHaveValue(/^-\d+/)
    } else await field.fill('30')
    await page.getByRole('button', { name: 'Apply' }).click()
    await expect(page.getByRole('status')).toContainText('verified')
    await page.getByText('Read settings').click()
    await expect(field).toHaveValue(model === 'LD2450' ? '1' : '30')
    if (model === 'LD2410S') {
      const upload = page.locator('input[type=file]')
      const file = (model: string, timeout: number) => ({
        name: 'settings.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify({ version: 1, model, settings: { timeout } })),
      })
      await upload.setInputFiles(file('ld2410c', 35))
      await expect(page.getByRole('alert')).toContainText('LD2410S')
      await upload.setInputFiles(file('ld2410s', 999))
      await expect(page.getByRole('alert')).toContainText('Invalid value')
      await upload.setInputFiles(file('ld2410s', 35))
      await expect(field).toHaveValue('35')
      await page.getByText('Revert').click()
      await expect(field).toHaveValue('30')
    }
    await page.getByText('Diagnostics').click()
    await page.getByText('Pause').click()
    await expect(page.getByText('ACK', { exact: true }).first()).toBeAttached()
    await page.getByText('Disconnect', { exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Connect your radar' })).toBeVisible()
    expect(errors).toEqual([])
  })
