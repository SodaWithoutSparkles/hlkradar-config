import { expect, test } from '@playwright/test'

test('LD2410S bridge failure leaves the selected preset and original GATT error visible', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'bluetooth', {
      value: {
        requestDevice: async () => Object.assign(new EventTarget(), {
          gatt: { connect: async () => { throw Error('GATT Error: Not supported.') } },
        }),
      },
    })
  })
  await page.goto('/')
  await page.getByRole('button', { name: /LD2410S/ }).click()
  await page.getByRole('button', { name: 'BLE UART' }).click()
  const profile = page.getByLabel('Bridge profile')
  await profile.selectOption('ffe0_2')
  await page.getByRole('button', { name: 'Connect', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveText('Connect to GATT server: GATT Error: Not supported.')
  await expect(profile).toHaveValue('ffe0_2')
  await expect(page.getByRole('link', { name: 'Configuration' })).toHaveCount(0)
})
