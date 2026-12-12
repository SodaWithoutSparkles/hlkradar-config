# HLK Radar Configurator

[Open HLK Radar Configurator on GitHub Pages](https://sodawithoutsparkles.github.io/hlkradar-config/)

Configure a Hi-Link presence or tracking radar directly from a browser using a USB serial adapter or a transparent BLE-to-UART bridge. The application runs locally and includes a simulator for each model.

## Run locally

Use Node 22.14 or newer in the Node 22 line and npm.

```sh
npm ci
npm run dev
```

Open the localhost address printed by Vite in Chrome or Edge. Select a radar, choose **Simulator**, then **Start simulator** to try the workflow without a device.

| Sensor | Factory baud | Monitoring | Configuration |
| --- | ---: | --- | --- |
| LD2410C | 256000 | Presence, distance, engineering energy and light when reported | Range, timeout, motion and stationary thresholds |
| LD2410S | 115200 | Minimal and standard presence reports, energy when available | Range, delay, reporting frequencies and response |
| LD2450 | 256000 | Three target slots with position and speed | Tracking mode and three rectangular filter zones |

## Connect hardware

1. Choose the exact model. For USB serial, select the sensor's current baud rate. For BLE UART, configure the bridge separately to match the radar baud rate and 8N1 framing. Check that the bridge supports the required baud rate and sustained binary throughput.
2. Choose a bridge preset or enter the service, write and notify UUIDs. The write characteristic carries bytes from browser to bridge. Use the dongle in the browser picker. Native sensor BLE login is not implemented.
   For FFE0 presets the order is service / write / notify. The browser checks the advertised FFE1 and FFE2 properties and uses the selected direction when supported. A single shared FFE1 works if it supports both writes and notifications. Custom UUIDs always use the specified directions.

3. Connect and wait for firmware, settings and a valid report. The app enters and leaves configuration mode automatically. Check **Diagnostics** for timeout, framing and device errors.
4. Edit **Configuration** and select **Apply**. The app reads the settings back. If interrupted, reconnect and inspect the actual values before trying again. Revert only affects the local draft. Engineering mode is a separate immediate command.

The simulator uses synthetic reports. Physical UART and BLE bridge operation still need bench validation. LD2410S threshold writes, LD2410C stationary gates 0 and 1, native Bluetooth, calibration commands, changing device baud rate and factory reset are unavailable. See [protocol uncertainties](manuals/inconsistancies.md).

## Deploy to GitHub Pages

In **Settings → Pages → Build and deployment**, select **GitHub Actions** as the source. Each push to `main` builds and publishes `dist/`. To deploy manually, choose **Actions → Deploy to GitHub Pages → Run workflow**.

## Build and test

- `npm test` runs protocol, transport and simulator tests.
- `npm run e2e` starts Vite and tests the three simulators in Playwright. Windows uses installed Edge. On other systems install Chromium with `npx playwright install chromium` or set BROWSER_CHANNEL.
- `npm run build` type-checks the project and produces the static PWA in `dist/`. Serve that directory over HTTPS. Use `npm run preview` for local checks. The service worker caches production assets after a successful load.

Read the [architecture](docs/architecture.md) and [sensor extension guide](docs/adding-a-sensor.md).
