# HLK-LD2410C Human Presence Sensing Module — Serial Communication Protocol

- **Manufacturer:** Shenzhen Hi-Link Electronic Co., Ltd.
- **Model:** HLK-LD2410C
- **Document Version:** V1.07 *(Revision records table includes up to V1.08)*
- **Revised Date:** 2024-08-05 *(V1.08 entry dated 2024-11-22)*
- **Source:** [HLK-LD2410C Serial communication protocol V1.07.pdf](./HLK-LD2410C%20Serial%20communication%20protocol%20V1.07.pdf)

> **Note (source PDF discrepancy):** The cover page lists `Version: V1.07`, `Modify date: 2024-8-5`, and `第 1 页 共 17 页` ("Page 1 of 17"), whereas pages 2–27 are numbered `Page 2 / 27` through `Page 27 / 27`, and [Section 3 (Revision records)](#3-revision-records) contains a `1.08` entry dated `2024-11-22`.

---

## Table of Contents

- [1. Communication interface introduction](#1-communication-interface-introduction)
  - [1.1. Pin definition](#11-pin-definition)
  - [1.2. Use and configuration](#12-use-and-configuration)
    - [1.2.1. Typical application circuits](#121-typical-application-circuits)
    - [1.2.2. The role of configuration parameters](#122-the-role-of-configuration-parameters)
    - [1.2.3. Visual configuration tool description](#123-visual-configuration-tool-description)
- [2. Communication protocols](#2-communication-protocols)
  - [Quick Reference (Summary)](#quick-reference-summary)
  - [2.1. Protocol format](#21-protocol-format)
    - [2.1.1. Protocol data format](#211-protocol-data-format)
    - [2.1.2. Command protocol frame format](#212-command-protocol-frame-format)
  - [2.2. Send command with ACK](#22-send-command-with-ack)
    - [2.2.1. Enabling configuration commands (`0x00FF`)](#221-enabling-configuration-commands-0x00ff)
    - [2.2.2. End configuration command (`0x00FE`)](#222-end-configuration-command-0x00fe)
    - [2.2.3. Maximum distance gate and unoccupied duration parameters configuration command (`0x0060`)](#223-maximum-distance-gate-and-unoccupied-duration-parameters-configuration-command-0x0060)
    - [2.2.4. Read parameter command (`0x0061`)](#224-read-parameter-command-0x0061)
    - [2.2.5. Enabling engineering mode command (`0x0062`)](#225-enabling-engineering-mode-command-0x0062)
    - [2.2.6. Close project mode command (`0x0063`)](#226-close-project-mode-command-0x0063)
    - [2.2.7. Distance gate sensitivity configuration command (`0x0064`)](#227-distance-gate-sensitivity-configuration-command-0x0064)
    - [2.2.8. Read firmware version command (`0x00A0`)](#228-read-firmware-version-command-0x00a0)
    - [2.2.9. Set serial port baud rate (`0x00A1`)](#229-set-serial-port-baud-rate-0x00a1)
    - [2.2.10. Restore factory settings (`0x00A2`)](#2210-restore-factory-settings-0x00a2)
    - [2.2.11. Restart module (`0x00A3`)](#2211-restart-module-0x00a3)
    - [2.2.12. Bluetooth settings (`0x00A4`)](#2212-bluetooth-settings-0x00a4)
    - [2.2.13. Get mac address (`0x00A5`)](#2213-get-mac-address-0x00a5)
    - [2.2.14. Obtaining bluetooth permissions (`0x00A8`)](#2214-obtaining-bluetooth-permissions-0x00a8)
    - [2.2.15. Setting Bluetooth password (`0x00A9`)](#2215-setting-bluetooth-password-0x00a9)
    - [2.2.16. Distance resolution setting (`0x00AA`)](#2216-distance-resolution-setting-0x00aa)
    - [2.2.17. Query distance resolution setting (`0x00AB`)](#2217-query-distance-resolution-setting-0x00ab)
    - [2.2.18. Auxiliary control function settings (`0x00AD`)](#2218-auxiliary-control-function-settings-0x00ad)
    - [2.2.19. Query auxiliary control function configuration (`0x00AE`)](#2219-query-auxiliary-control-function-configuration-0x00ae)
    - [2.2.20. Start performing background noise detection and automatic sensitivity configuration (`0x000B`)](#2220-start-performing-background-noise-detection-and-automatic-sensitivity-configuration-0x000b)
    - [2.2.21. Querying the execution status of bottom noise detection (`0x001B`)](#2221-querying-the-execution-status-of-bottom-noise-detection-0x001b)
  - [2.3. Radar data output protocol](#23-radar-data-output-protocol)
    - [2.3.1. Reported data frame format](#231-reported-data-frame-format)
    - [2.3.2. Target data composition](#232-target-data-composition)
  - [2.4. Radar command configuration method](#24-radar-command-configuration-method)
    - [2.4.1. Radar command configuration steps](#241-radar-command-configuration-steps)
  - [Implementation Cross-Check (ESPHome & ld2410-configurator)](#implementation-cross-check-esphome--ld2410-configurator)
- [3. Revision records](#3-revision-records)
- [4. Technical support and contact information](#4-technical-support-and-contact-information)

---

## 1. Communication interface introduction

### 1.1. Pin definition

In **Figure 1** (*Module pin definition diagram*), the 5-pin header along the top edge of the LD2410C PCB is labeled left-to-right on the silkscreen as `TX`, `RX`, `OUT`, `GND`, `VCC`:

- **Pin 1 (`TX`):** `UART TX`
- **Pin 2 (`RX`):** `UART RX`
- **Pin 3 (`OUT`):** `OUT High level when human in`
- **Pin 4 (`GND`):** `Power Ground`
- **Pin 5 (`VCC`):** `Power positive`

#### Table 1: Pin definition table

| Pin | Symbol | Name | Function |
|---|---|---|---|
| 1 | `UART_Tx` | UART Tx | UART Tx pin |
| 2 | `UART_Rx` | UART Rx | UART Rx pin |
| 3 | `OUT` | Target state output | Human presence detected: output high level<br>No human presence: output low level |
| 4 | `GND` | Power Ground | Power Ground |
| 5 | `VCC` | Power input | Power input 5V |

---

### 1.2. Use and configuration

#### 1.2.1. Typical application circuits

The LD2410C module directly outputs the detected target state through an IO pin (`OUT`: high when someone is present, low when no one is present), and also outputs detection result data (including target state and distance auxiliary information, etc.) through the serial port in accordance with the prescribed protocol for flexible use across application scenarios.

- **Module power supply voltage:** `5V` (input power supply capacity required to be greater than `200mA`)
- **Module IO output level:** `3.3 V`
- **Default serial port baud rate:** `256000`
- **Serial framing:** `1` stop bit, no parity bit *(8 data bits standard)*

#### 1.2.2. The role of configuration parameters

Users can modify the configuration parameters of the LD2410C through the serial port *(and via Bluetooth when enabled)* to adapt to different application requirements. Configurable radar detection parameters include:

- **The farthest detection distance:**
  - Sets the farthest detectable distance; only human targets appearing within this farthest distance are detected and output in results.
  - Set in units of distance gates, with a maximum of `8` distance gates and configurable distance resolution (`0.2m` or `0.75m` per distance gate).
  - Includes both the farthest distance gate ("door") for motion detection and the farthest distance gate for stationary detection, configurable in the range `2` to `8` *(Section 1.2.2 of the PDF prints `1` to `8`, whereas [Section 2.2.3](#223-maximum-distance-gate-and-unoccupied-duration-parameters-configuration-command-0x0060), ESPHome's `number.py`, and `ld2410-configurator` all enforce `2` to `8`; energy/sensitivity arrays still span all `9` gates `0`–`8`)*.
  - *Example:* If the farthest distance gate is set to `2` and the distance resolution is `0.75m`, only human presence within `1.5m` will be effectively detected and output.
- **Sensitivity:**
  - Target presence is determined when the detected target energy value (range `0` to `100`) is greater than the sensitivity value; otherwise it is ignored.
  - Sensitivity value can be set in the range `0` to `100`, independently for each distance gate, allowing local precision detection or filtering of specific interference sources.
  - Setting a distance gate's sensitivity to `100` disables target identification for that distance gate. *Example:* Setting distance gate `3` and distance gate `4` sensitivity to `20`, and all other gates to `100`, detects only human bodies within `2.25` to `3.75m` *(at `0.75m` resolution)*.
- **no-one duration:**
  - When transitioning from occupied to unoccupied, the radar continues to report occupied for this duration. If the detection range remains unoccupied for the entire period, the radar reports unoccupied; if someone is detected during this period, the timer is refreshed.
  - Unit: seconds (`s`), equivalent to unoccupied delay time after a person leaves.

#### 1.2.3. Visual configuration tool description

Hi-Link provides a PC terminal configuration tool ("Uplink tool" / "OP tool", shown in the manual screenshot `LD2410人体存在感应(v1.0.0.0)`) to connect to the module's serial port, read and configure parameters, and visualize real-time detection output.

**Usage of the Uplink tool:**

1. Properly connect the module serial port with a USB-to-serial tool.
2. Select the corresponding serial port number in the upper computer tool, set the baud rate to `256000`, select engineering mode, and click Connect (`连接设备`).
3. After successful connection, click the Start (`开始`) button; the right graphical interface displays the detection results and data.
4. After connection, when Start is not clicked (or after clicking Stop), parameter information can be read or set.

> **Note:** Parameters cannot be read or configured after clicking Start; they can only be configured after stopping.

**Visual indicator reference (from manual screenshots):**

- **Target status indicator ball:** **Red** = moving target; **Purple** = stationary target; **Green** = no one.
- **Distance-gate plots (`0`–`8` on horizontal axis, `0`–`100` energy/threshold on vertical axis, for Moving Target and Stationary Target):**
  - **Green line:** Configured sensitivity threshold.
  - **Blue line:** Moving target energy value on each distance gate.
  - **Red line:** Static target energy value on each distance gate.

---

## 2. Communication protocols

The LD2410C communicates with the outside world through a serial port (**TTL level**). Data output and parameter configuration commands of the radar are carried out under this protocol.

- **Default baud rate:** `256000` (configurable via [`0x00A1`](#229-set-serial-port-baud-rate-0x00a1))
- **Framing:** `1` stop bit, no parity bit
- **Byte order:** Little-endian ("small-end format" in the manual), except where noted (such as the MAC address in [`0x00A5`](#2213-get-mac-address-0x00a5))
- **Data representation:** All frame bytes in the tables below are hexadecimal.

### Quick Reference (Summary)

> **Transcriber note:** This summary section aggregates framing constants, UART/BLE behavior, and command words documented across Section 2 for quick implementation reference.

#### Serial & Built-In BLE Interface Overview

- **UART interface:** TTL 3.3V (`UART_Tx`, `UART_Rx`), default `256000` baud (selectable: `9600`, `19200`, `38400`, `57600`, `115200`, `230400`, `256000`, `460800`), `8N1` (`1` stop bit, no parity bit — verified in ESPHome `__init__.py` and `ld2410-configurator` `serial.ts`). Baud rate changes persist across power loss and take effect after reboot.
- **Built-in BLE capabilities (Sections 2.2.12–2.2.15 + `ld2410-configurator` / ESPHome):**
  - **Default state:** Bluetooth is **on by default**.
  - **Enable/disable (`0x00A4`):** `0x0001` (`01 00` LE) = on, `0x0000` (`00 00` LE) = off; requires a module reboot to take effect.
  - **MAC query (`0x00A5`):** Returns the 6-byte MAC address in big-endian order, or sentinel `08 05 04 03 02 01` when Bluetooth is disabled (per ESPHome `ld24xx::NO_MAC`).
  - **Authentication (`0x00A8`) & password (`0x00A9`):** Default 6-byte Bluetooth control password is `"HiLink"` (`48 69 4C 69 6E 6B` in standard ASCII order). Authentication via `0x00A8` is required before reading device info or debugging parameters over the app.
  - **Channel difference (`0x00A8`):** The manual explicitly notes for [`0x00A8`](#2214-obtaining-bluetooth-permissions-0x00a8) that *"This response only answers to Bluetooth, not to the serial port."* In `ld2410-configurator` (`client.ts`), `0x00A8` is sent over BLE immediately on connect **before** `0x00FF` (Enable configuration).
  - **BLE GATT profile *(omitted in source PDF; documented from `ld2410-configurator` [`bluetooth.ts`](../../references/ld2410-configurator/src/communication/bluetooth.ts))*:**
    - **Advertised device name prefix:** `HLK-LD2410`
    - **Primary GATT service UUID:** `0xFFF0` *(Web Bluetooth discovery also lists `0xAE00` in `optionalServices`)*
    - **Notify / RX characteristic (radar -> host):** `0xFFF1` (`startNotifications()`)
    - **Write / TX characteristic (host -> radar):** `0xFFF2` (`writeValue()`, rate-limited at `200 ms` in `ld2410-configurator`)

#### Frame Delimiters

| Frame Category | Frame Header | End of Frame | Length Field |
|---|---|---|---|
| Command / ACK frames | `FD FC FB FA` | `04 03 02 01` | 2-byte little-endian `Intra-frame data length` (bytes after length field and before end of frame) |
| Radar reported data frames | `F4 F3 F2 F1` | `F8 F7 F6 F5` | 2-byte little-endian `Length of data in the frame` (bytes after length field and before end of frame) |

#### Command Word Summary

| Command Word (16-bit) | Wire Bytes (LE) | ACK Word (LE) | Description | Section |
|---|---|---|---|---|
| `0x000B` | `0B 00` | `0B 01` | Start background noise detection & auto sensitivity | [2.2.20](#2220-start-performing-background-noise-detection-and-automatic-sensitivity-configuration-0x000b) |
| `0x001B` | `1B 00` | `1B 01` | Query bottom noise detection execution status | [2.2.21](#2221-querying-the-execution-status-of-bottom-noise-detection-0x001b) |
| `0x0060` | `60 00` | `60 01` | Configure max distance gates & unoccupied duration | [2.2.3](#223-maximum-distance-gate-and-unoccupied-duration-parameters-configuration-command-0x0060) |
| `0x0061` | `61 00` | `61 01` | Read configuration parameters | [2.2.4](#224-read-parameter-command-0x0061) |
| `0x0062` | `62 00` | `62 01` | Enable engineering mode | [2.2.5](#225-enabling-engineering-mode-command-0x0062) |
| `0x0063` | `63 00` | `63 01` | Close engineering ("project") mode | [2.2.6](#226-close-project-mode-command-0x0063) |
| `0x0064` | `64 00` | `64 01` | Configure distance gate sensitivity | [2.2.7](#227-distance-gate-sensitivity-configuration-command-0x0064) |
| `0x00A0` | `A0 00` | `A0 01` | Read firmware version | [2.2.8](#228-read-firmware-version-command-0x00a0) |
| `0x00A1` | `A1 00` | `A1 01` | Set serial port baud rate | [2.2.9](#229-set-serial-port-baud-rate-0x00a1) |
| `0x00A2` | `A2 00` | `A2 01` | Restore factory settings | [2.2.10](#2210-restore-factory-settings-0x00a2) |
| `0x00A3` | `A3 00` | `A3 01` | Restart module | [2.2.11](#2211-restart-module-0x00a3) |
| `0x00A4` | `A4 00` | `A4 01` | Bluetooth settings (on / off) | [2.2.12](#2212-bluetooth-settings-0x00a4) |
| `0x00A5` | `A5 00` | `A5 01` | Get MAC address | [2.2.13](#2213-get-mac-address-0x00a5) |
| `0x00A8` | `A8 00` | `A8 01` | Obtain Bluetooth permissions (BLE auth) | [2.2.14](#2214-obtaining-bluetooth-permissions-0x00a8) |
| `0x00A9` | `A9 00` | `A9 01` | Set Bluetooth password | [2.2.15](#2215-setting-bluetooth-password-0x00a9) |
| `0x00AA` | `AA 00` | `AA 01` | Set distance resolution (`0.75m` / `0.2m`) | [2.2.16](#2216-distance-resolution-setting-0x00aa) |
| `0x00AB` | `AB 00` | `AB 01` | Query distance resolution setting | [2.2.17](#2217-query-distance-resolution-setting-0x00ab) |
| `0x00AD` | `AD 00` | `AD 01` | Configure auxiliary control (light sensor & `OUT` polarity) | [2.2.18](#2218-auxiliary-control-function-settings-0x00ad) |
| `0x00AE` | `AE 00` | `AE 01` | Query auxiliary control function configuration | [2.2.19](#2219-query-auxiliary-control-function-configuration-0x00ae) |
| `0x00FE` | `FE 00` | `FE 01` | End configuration mode | [2.2.2](#222-end-configuration-command-0x00fe) |
| `0x00FF` | `FF 00` | `FF 01` | Enable configuration mode | [2.2.1](#221-enabling-configuration-commands-0x00ff) |

---

### 2.1. Protocol format

#### 2.1.1. Protocol data format

The LD2410C uses small-end (little-endian) format for serial data communication, and all data in the following tables are in hexadecimal.

#### 2.1.2. Command protocol frame format

The format of the protocol-defined radar configuration commands and ACK commands are shown in **Table 2** to **Table 5** *(the PDF prose mistakenly refers to "Table 1 to Table 4")*.

##### Table 2: Send command protocol frame format

| Frame header | Intra-frame data length | Intra-frame data | End of frame |
|---|---|---|---|
| `FD FC FB FA` | `2 bytes` | See Table 3 | `04 03 02 01` |

##### Table 3: Data format in the sending frame

| Command word (2 bytes) | Command value (N bytes) |
|---|---|

##### Table 4: ACK command protocol frame format

| Frame header | Intra-frame data length | Intra-frame data | End of frame |
|---|---|---|---|
| `FD FC FB FA` | `2 bytes` | See Table 5 | `04 03 02 01` |

##### Table 5: ACK intra-frame data format

| `Send command word \| 0x0100` (2 bytes) | Return value (N bytes) |
|---|---|

---

### 2.2. Send command with ACK

All command and ACK frames follow the structure:

```text
[Frame header: FD FC FB FA] [Intra-frame length: 2B LE] [Command word: 2B LE] [Payload...] [End of frame: 04 03 02 01]
```

- Request command words have high byte `0x00` (e.g., `0x00FF` -> `FF 00`).
- ACK command words equal `Send command word | 0x0100` (e.g., `0x01FF` -> `FF 01`).
- ACK status values: `00 00` (`0`) = success, `01 00` (`1`) = failure.

---

#### 2.2.1. Enabling configuration commands (`0x00FF`)

Any other commands issued to the radar must be executed after this command is issued; otherwise they are invalid.

- **Command word:** `0x00FF`
- **Command value:** `0x0001`
- **Return value:** `2 bytes` ACK status (`0` success, `1` failure) + `2 bytes` protocol version (`0x0001`) + `2 bytes` buffer size (`0x0040`)

**Send data:**

| Frame header | Intra-frame data length | Command word | Command value | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `FF 00` | `01 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 FF 00 01 00 04 03 02 01`

**Radar ACK (success):**

| Frame header | Intra-frame data length | Command word | ACK status | Protocol version | Buffer size | End of frame |
|---|---|---|---|---|---|---|
| `FD FC FB FA` | `08 00` | `FF 01` | `00 00` | `01 00` | `40 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 08 00 FF 01 00 00 01 00 40 00 04 03 02 01`

---

#### 2.2.2. End configuration command (`0x00FE`)

Ends configuration mode so the radar resumes normal working mode after execution. To issue further commands later, send the enable configuration command ([`0x00FF`](#221-enabling-configuration-commands-0x00ff)) first.

- **Command word:** `0x00FE`
- **Command value:** None
- **Return value:** `2-byte` ACK status (`0` success, `1` failure)

**Send data:**

| Frame header | Intra-frame data length | Command word | End of frame |
|---|---|---|---|
| `FD FC FB FA` | `02 00` | `FE 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 02 00 FE 00 04 03 02 01`

**Radar ACK (success):**

| Frame header | Intra-frame data length | Command word | ACK status | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `FE 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 FE 01 00 00 04 03 02 01`

---

#### 2.2.3. Maximum distance gate and unoccupied duration parameters configuration command (`0x0060`)

This command sets the radar maximum detection distance gate (motion & stationary; configuration range `2~8`) and the unmanned duration parameter (configuration range `0~65535` seconds). This configuration value is not lost when power is dropped. *(Note: the PDF refers to "Table 5- 5", referring to the parameter word table below.)*

- **Command word:** `0x0060`
- **Command value:** `2-byte` maximum motion distance gate word + `4-byte` maximum motion distance gate parameter + `2-byte` maximum standstill distance gate word + `4-byte` maximum standstill distance gate parameter + `2-byte` unoccupied duration word + `4-byte` unoccupied duration parameter
- **Return value:** `2-byte` ACK status (`0` success, `1` failure)

##### `0x0060` protocol parameter word

| Parameter name | Parameter word |
|---|---|
| Maximum movement distance door | `0x0000` |
| Maximum resting distance door | `0x0001` |
| No one duration | `0x0002` |

> **Note (source PDF discrepancy & implementation cross-check):** [Section 1.2.2](#122-the-role-of-configuration-parameters) prints the farthest distance gate range as `1` to `8`, whereas Section 2.2.3 states `2~8`. Both ESPHome (`number.py`: `min_value=2, max_value=8` for `max_move_distance_gate` and `max_still_distance_gate`; `0..65535` for `timeout`) and `ld2410-configurator` (`index.html`: `min="2" max="8"`, `0–65535`) enforce `2~8`. Differing post-command behavior: ESPHome (`set_max_distances_timeout`) queries `0x0061` and schedules a module restart (`0x00A3`) after `0x0060`, whereas the source PDF does not require a reboot and `ld2410-configurator` (`numbers.ts`) only wraps `0x0060` in `0x00FF`/`0x00FE` without restarting (and `decode.ts` does not decode `0x0160` ACKs).

**Send data (example: maximum distance door `8` for motion & stationary, no-one duration `5` seconds):**

| Frame header | Intra-frame data length | Command word | Motion gate word | Motion gate value | Stationary gate word | Stationary gate value | No-one duration word | No-one duration value | End of frame |
|---|---|---|---|---|---|---|---|---|---|
| `FD FC FB FA` | `14 00` | `60 00` | `00 00` | `08 00 00 00` | `01 00` | `08 00 00 00` | `02 00` | `05 00 00 00` | `04 03 02 01` |

Full frame:

```text
FD FC FB FA 14 00 60 00 00 00 08 00 00 00 01 00 08 00 00 00 02 00 05 00 00 00 04 03 02 01
```

**Radar ACK (success):**

| Frame header | Intra-frame data length | Command word | ACK status | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `60 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 60 01 00 00 04 03 02 01`

---

#### 2.2.4. Read parameter command (`0x0061`)

This command reads the current configuration parameters of the radar.

- **Command word:** `0x0061`
- **Command value:** None
- **Return value:** `2 bytes` ACK status (`0` success, `1` failure) + header (`0xAA`) + max distance gate `N` (`0x08`) + configured max motion distance gate (`1 byte`) + configured max rest distance gate (`1 byte`) + distance gate `0`..`N` motion sensitivity (`1 byte` each) + distance gate `0`..`N` stationary sensitivity (`1 byte` each) + unoccupied duration (`2 bytes`)

**Send data:**

| Frame header | Intra-frame data length | Command word | End of frame |
|---|---|---|---|
| `FD FC FB FA` | `02 00` | `61 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 02 00 61 00 04 03 02 01`

**Radar ACK (success example: max gate `8`, configured motion gate `8`, stationary gate `8`, gates `0~8` motion sensitivity `20`, gates `0~8` stationary sensitivity `25`, unoccupied duration `5` seconds):**

| Byte Offset | Field | Hex Bytes | Decoded Value |
|---|---|---|---|
| `1~4` | Frame header | `FD FC FB FA` | — |
| `5, 6` | Intra-frame data length | `1C 00` | `28` bytes |
| `7, 8` | Command word | `61 01` | `0x0161` |
| `9, 10` | ACK status | `00 00` | `0` (Success) |
| `11` | Header | `AA` | `0xAA` |
| `12` | Max distance gate `N` | `08` | `8` |
| `13` | Configured max motion distance gate | `08` | `8` |
| `14` | Configured max stationary distance gate | `08` | `8` |
| `15~23` | Gates `0~8` motion sensitivity (9 bytes) | `14 14 14 14 14 14 14 14 14` | `20` each (`0x14`) |
| `24~32` | Gates `0~8` stationary sensitivity (9 bytes) | `19 19 19 19 19 19 19 19 19` | `25` each (`0x19`) |
| `33, 34` | Unoccupied duration (2B LE) | `05 00` | `5` s |
| `35~38` | End of frame | `04 03 02 01` | — |

Full frame:

```text
FD FC FB FA 1C 00 61 01 00 00 AA 08 08 08 14 14 14 14 14 14 14 14 14 19 19 19 19 19 19 19 19 19 05 00 04 03 02 01
```

> **Note (implementation cross-check):** ESPHome (`ld2410.cpp`) and `ld2410-configurator` (`decode.ts`) match this exact `38`-byte ACK layout and byte offsets (`11`–`33` zero-based). They differ on two details:
> 1. **Header validation:** ESPHome checks `frame[10] == 0xAA`, whereas `ld2410-configurator` skips checking `vals[10]`.
> 2. **Gate `0`–`1` stationary sensitivity:** Matching [Table 7](#table-7-factory-default-configuration-values) (`-(not settable)`), `ld2410-configurator` (`sensitivities.ts`) keeps stationary sensitivity inputs disabled for gates `0` and `1`, whereas ESPHome (`number.py`) exposes configurable `still_threshold` numbers (`0..100`) for all `9` gates `g0`–`g8`.

---

#### 2.2.5. Enabling engineering mode command (`0x0062`)

This command opens radar engineering mode. When turned on, each distance gate energy value *(plus additional retained bytes; see [Section 2.3.2](#232-target-data-composition))* is added to the radar report data. Engineering mode is off by default after power-on, and this setting is lost when power is lost.

- **Command word:** `0x0062`
- **Command value:** None
- **Return value:** `2-byte` ACK status (`0` success, `1` failure)

**Send data:**

| Frame header | Intra-frame data length | Command word | End of frame |
|---|---|---|---|
| `FD FC FB FA` | `02 00` | `62 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 02 00 62 00 04 03 02 01`

**Radar ACK (success):**

| Frame header | Intra-frame data length | Command word | ACK status | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `62 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 62 01 00 00 04 03 02 01`

> **Note (implementation cross-check):** ESPHome (`ld2410.cpp`) and `ld2410-configurator` (`encode.ts`) send identical `0x0062` frames. `ld2410-configurator` (`decode.ts`) does not decode the `0x0162` ACK (`UNKNOWN`).

---

#### 2.2.6. Close project mode command (`0x0063`)

Turns off radar engineering mode ("project mode" in the manual's translation) so report frames return to normal basic target data ([Section 2.3.2](#232-target-data-composition)).

- **Command word:** `0x0063`
- **Command value:** None
- **Return value:** `2-byte` ACK status (`0` success, `1` failure)

**Send data:**

| Frame header | Intra-frame data length | Command word | End of frame |
|---|---|---|---|
| `FD FC FB FA` | `02 00` | `63 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 02 00 63 00 04 03 02 01`

**Radar ACK (success):**

| Frame header | Intra-frame data length | Command word | ACK status | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `63 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 63 01 00 00 04 03 02 01`

> **Note (implementation cross-check):** ESPHome (`ld2410.cpp`) and `ld2410-configurator` (`encode.ts`) send identical `0x0063` frames. `ld2410-configurator` (`decode.ts`) does not decode the `0x0163` ACK (`UNKNOWN`).

---

#### 2.2.7. Distance gate sensitivity configuration command (`0x0064`)

Configures the sensitivity of distance gates; the configured value is not lost when power is dropped. Supports configuring each distance gate individually or setting all distance gates to a uniform value by setting the distance gate value to `0xFFFF`.

- **Command word:** `0x0064`
- **Command value:** `2-byte` distance gate word + `4-byte` distance gate value + `2-byte` motion sensitivity word + `4-byte` motion sensitivity value + `2-byte` standstill sensitivity word + `4-byte` standstill sensitivity value
- **Return value:** `2-byte` ACK status (`0` success, `1` failure)

##### `0x0064` protocol parameter word

| Parameter name | Parameter word |
|---|---|
| Distance door | `0x0000` |
| Movement sensitivity word | `0x0001` |
| Static Sensitivity Word | `0x0002` |

**Send data (Example 1: distance door `3`, motion sensitivity `40`, stationary sensitivity `40`):**

| Frame header | Intra-frame data length | Command word | Distance door word | Distance door value | Motion sensitivity word | Motion sensitivity value | Static sensitivity word | Static sensitivity value | End of frame |
|---|---|---|---|---|---|---|---|---|---|
| `FD FC FB FA` | `14 00` | `64 00` | `00 00` | `03 00 00 00` | `01 00` | `28 00 00 00` | `02 00` | `28 00 00 00` | `04 03 02 01` |

Full frame:

```text
FD FC FB FA 14 00 64 00 00 00 03 00 00 00 01 00 28 00 00 00 02 00 28 00 00 00 04 03 02 01
```

**Radar ACK (success):**

| Frame header | Intra-frame data length | Command word | ACK status | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `64 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 64 01 00 00 04 03 02 01`

**Send data (Example 2: all distance doors, motion sensitivity `40`, rest sensitivity `40`):**

| Frame header | Intra-frame data length | Command word | Distance door word | Distance door value (`0xFFFF`) | Motion sensitivity word | Motion sensitivity value | Static sensitivity word | Static sensitivity value | End of frame |
|---|---|---|---|---|---|---|---|---|---|
| `FD FC FB FA` | `14 00` | `64 00` | `00 00` | `FF FF 00 00` | `01 00` | `28 00 00 00` | `02 00` | `28 00 00 00` | `04 03 02 01` |

Full frame:

```text
FD FC FB FA 14 00 64 00 00 00 FF FF 00 00 01 00 28 00 00 00 02 00 28 00 00 00 04 03 02 01
```

**Radar ACK (success):**

| Frame header | Intra-frame data length | Command word | ACK status | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `64 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 64 01 00 00 04 03 02 01`

> **Note (implementation cross-check & `ld2410-configurator` ACK bug):** Both ESPHome (`ld2410.cpp` + `number.py`, `0..100` per gate) and `ld2410-configurator` (`encode.ts`, also supporting `FF FF 00 00` for `ALL_GATES`) send this exact 18-byte payload. However, `ld2410-configurator` (`decode.ts`) checks `vals[7] === 0x0` instead of `vals[8] + vals[9] === 0` for the `0x0164` ACK; because `vals[7]` is `0x01` (the ACK word high byte), valid `0x0064` ACKs are misdecoded as `"FAILURE"`.

---

#### 2.2.8. Read firmware version command (`0x00A0`)

Reads the radar firmware version information.

- **Command word:** `0x00A0`
- **Command value:** None
- **Return value:** `2 bytes` ACK status (`0` success, `1` failure) + `2 bytes` firmware type (`0x0001`) + `2 bytes` major version number + `4 bytes` minor version number

**Send data:**

| Frame header | Intra-frame data length | Command word | End of frame |
|---|---|---|---|
| `FD FC FB FA` | `02 00` | `A0 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 02 00 A0 00 04 03 02 01`

**Radar ACK (success — verified wire format):**

| Frame header | Intra-frame data length | Command word | ACK status | Firmware type | Major version | Minor version | End of frame |
|---|---|---|---|---|---|---|---|
| `FD FC FB FA` | `0C 00` | `A0 01` | `00 00` | `01 00` | `07 01` | `16 15 09 22` | `04 03 02 01` |

Decoded firmware version: **`V1.07.22091516`**

Full frame: `FD FC FB FA 0C 00 A0 01 00 00 01 00 07 01 16 15 09 22 04 03 02 01`

> **Note (source PDF discrepancy & implementation cross-check):**
> 1. **Omitted ACK word & endianness typo in PDF:** The PDF ACK table omits the `A0 01` command-word cell (printing `FD FC FB FA 0C 00 00 00 00 01 07 01 16 15 09 22 04 03 02 01`, only 10 intra-frame bytes despite `0C 00` = 12), prints firmware type big-endian as `00 01` instead of `01 00` (`0x0001` LE), and captions the bytes as *"V1.02.22062416"*.
> 2. **Wire layout confirmed:** Both ESPHome (`ld2410.cpp`: validates `frame[6] == 0xA0`, `frame[7] == 0x01`, `frame[8..9] == 0x00 0x00`, requires `len >= 22`, copies `version_` from `&frame[12]`) and `ld2410-configurator` (`decode.ts`: reads version bytes from `vals[12..17]`) confirm that `A0 01` (`6..7`), status (`8..9`), and the 2-byte firmware type (`10..11`) are present on the wire (`0C 00` = 12 intra-frame bytes, `22` bytes total).
> 3. **BCD/Hex vs. decimal decoding (differing interpretations):**
>    - **ESPHome (`ld24xx.h` `format_version_str`):** Formats `version[0..5]` (`frame[12..17]`) as BCD/hex via `"%u.%02X.%02X%02X%02X%02X"` (`version[1], version[0], version[5], version[4], version[3], version[2]`), yielding `1.07.22091516` above and `2.44.24073110` for `44 02 10 31 07 24` (`ld2410.cpp` confirms `version_[0]` holds the minor byte in hex, e.g., `0x44` for V2.44).
>    - **`ld2410-configurator` (`decode.ts`):** Uses base-10 decimal math (`(vals[13] + vals[12] * 1e-2).toFixed(2)` and `(vals[17]*1e6 + vals[16]*1e4 + vals[15]*1e2 + vals[14]).toString()`) and hardcodes `status: "SUCCESS"` without checking `vals[8..9]`. That matches `1.07` only when bytes are `<= 0x09`, but diverges for BCD bytes `>= 0x0A` (e.g., `16 15 09 22` becomes `34092122` instead of `22091516`, and `V2.44` [`44 02`] becomes `2.68`).

---

#### 2.2.9. Set serial port baud rate (`0x00A1`)

Sets the module's serial port baud rate. The configured value is not lost when power is lost and takes effect after restarting the module.

- **Command word:** `0x00A1`
- **Command value:** `2-byte` baud rate selection index
- **Return value:** `2-byte` ACK status (`0` success, `1` failure)

##### Table 6: Serial port baud rate selection

| Baud rate selection index value | Baud rate |
|---|---|
| `0x0001` | `9600` |
| `0x0002` | `19200` |
| `0x0003` | `38400` |
| `0x0004` | `57600` |
| `0x0005` | `115200` |
| `0x0006` | `230400` |
| `0x0007` | `256000` |
| `0x0008` | `460800` |

Factory default value: `0x0007` (`256000`).

**Send data (default `256000` example):**

| Frame header | Intra-frame data length | Command word | Baud rate index | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `A1 00` | `07 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 A1 00 07 00 04 03 02 01`

**Radar ACK (success):**

| Frame header | Intra-frame data length | Command word | ACK status | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `A1 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 A1 01 00 00 04 03 02 01`

---

#### 2.2.10. Restore factory settings (`0x00A2`)

Restores all configuration values to their factory default values *(confirmed by ESPHome's `factory_reset` mapping to `0x00A2`; the PDF prose reads "to their non-factory values", an apparent translation error)*, taking effect after rebooting the module *(ESPHome sends `0x00A3` 200 ms later)*.

- **Command word:** `0x00A2`
- **Command value:** None
- **Return value:** `2-byte` ACK status (`0` success, `1` failure)

**Send data:**

| Frame header | Intra-frame data length | Command word | End of frame |
|---|---|---|---|
| `FD FC FB FA` | `02 00` | `A2 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 02 00 A2 00 04 03 02 01`

**Radar ACK (success):**

| Frame header | Intra-frame data length | Command word | ACK status | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `A2 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 A2 01 00 00 04 03 02 01`

##### Table 7: Factory default configuration values

| Configuration items | Default value |
|---|---|
| Maximum movement distance door | `8` |
| Maximum resting distance door | `8` |
| No one duration | `5` |
| Serial port baud rate | `256000` |
| Distance resolution | `0.75m` |

| Configuration items (Motion) | Default value | Configuration items (Static) | Default value |
|---|---|---|---|
| Motion sensitivity of distance gate 0 | `50` | Static sensitivity of distance gate 0 | `-(not settable)` |
| Motion sensitivity of distance gate 1 | `50` | Static sensitivity of distance gate 1 | `-(not settable)` |
| Motion sensitivity of distance gate 2 | `40` | Static sensitivity of distance gate 2 | `40` |
| Motion sensitivity of distance gate 3 | `30` | Static sensitivity of distance gate 3 | `40` |
| Motion sensitivity of distance gate 4 | `20` | Static sensitivity of distance gate 4 | `30` |
| Motion sensitivity of distance gate 5 | `15` | Static sensitivity of distance gate 5 | `30` |
| Motion sensitivity of distance gate 6 | `15` | Static sensitivity of distance gate 6 | `20` |
| Motion sensitivity of distance gate 7 | `15` | Static sensitivity of distance gate 7 | `20` |
| Motion sensitivity of distance gate 8 | `15` | Static sensitivity of distance gate 8 | `20` |

---

#### 2.2.11. Restart module (`0x00A3`)

The module receives this command and automatically restarts after sending the ACK response.

- **Command word:** `0x00A3`
- **Command value:** None
- **Return value:** `2-byte` ACK status (`0` success, `1` failure)

**Send data:**

| Frame header | Intra-frame data length | Command word | End of frame |
|---|---|---|---|
| `FD FC FB FA` | `02 00` | `A3 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 02 00 A3 00 04 03 02 01`

**Radar ACK (success):**

| Frame header | Intra-frame data length | Command word | ACK status | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `A3 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 A3 01 00 00 04 03 02 01`

> **Note (implementation cross-check & `ld2410-configurator` ACK bug):** Both ESPHome (which waits `1000 ms` before re-querying in `restart_and_read_all_info()`) and `ld2410-configurator` (`encode.ts`) send `FD FC FB FA 02 00 A3 00 04 03 02 01`. In `ld2410-configurator` (`decode.ts`), however, `RESTART_ACK` checks `vals[7] === 0x0` instead of `vals[8] + vals[9] === 0`; because `vals[7]` is `0x01`, valid `0x01A3` ACKs are misdecoded as `"FAILURE"`.

---

#### 2.2.12. Bluetooth settings (`0x00A4`)

Controls whether Bluetooth is on or off. The Bluetooth function of the module is **on by default**. After receiving this command, a **reboot is required** for the setting to take effect.

- **Command word:** `0x00A4`
- **Command value:** `0x0001` (`01 00` on wire, little-endian) Turn on Bluetooth; `0x0000` (`00 00` on wire) Turn off Bluetooth *(cleared up from PDF's `0x0100`; see note below)*
- **Return value:** `2-byte` ACK status (`0` success, `1` failure)

**Send data (Turn on bluetooth):**

| Frame header | Intra-frame data length | Command word | Command value | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `A4 00` | `01 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 A4 00 01 00 04 03 02 01`

**Radar ACK (success):**

| Frame header | Intra-frame data length | Command word | ACK status | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `A4 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 A4 01 00 00 04 03 02 01`

> **Note (source PDF discrepancy & implementation cross-check):** The PDF prose states `0x0100 Turn on bluetooth`, while the Send data table puts `01 00` on the wire (16-bit little-endian `0x0001`, not `0x0100`). Both ESPHome (`ld2410.cpp`: `{enable ? 0x01 : 0x00, 0x00}`, followed by a restart after `200 ms`) and `ld2410-configurator` (`encode.ts`: `[0x01, 0x00]` / `[0x00, 0x00]`) confirm `01 00` (`0x0001` LE) enables Bluetooth. `ld2410-configurator` (`decode.ts`) does not decode `0x01A4` ACKs (`UNKNOWN`).

---

#### 2.2.13. Get mac address (`0x00A5`)

Queries the module's MAC address.

- **Command word:** `0x00A5`
- **Command value:** `0x0001` (`01 00` LE)
- **Return value:** `2-byte` ACK status (`0` success, `1` failure) + `6-byte` MAC address (big-endian; `08 05 04 03 02 01` when Bluetooth is disabled) *(cleared up from PDF prose; see discrepancy note below)*

**Send data:**

| Frame header | Intra-frame data length | Command word | Command value | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `A5 00` | `01 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 A5 00 01 00 04 03 02 01`

**Radar ACK (success):**

| Frame header | Intra-frame data length | Command word | ACK status | MAC Bytes 0–1 | MAC Bytes 2–3 | MAC Bytes 4–5 | End of frame |
|---|---|---|---|---|---|---|---|
| `FD FC FB FA` | `0A 00` | `A5 01` | `00 00` | `8F 27` | `2E B8` | `0F 65` | `04 03 02 01` |

Caption in PDF: *"The mac address queried is: `8F 27 2E B8 0F 65`"*

Full frame: `FD FC FB FA 0A 00 A5 01 00 00 8F 27 2E B8 0F 65 04 03 02 01`

> **Note (source PDF discrepancy & implementation cross-check):**
> 1. **Cleared-up payload format:** The PDF return-value prose states `1 byte fixed type (0x00) + 3 bytes MAC address` (which would total 8 intra-frame bytes), whereas the PDF's ACK table has `0A 00` (`10` intra-frame bytes, `20` bytes total) containing a full **6-byte** MAC address (`8F 27 2E B8 0F 65`) in big-endian ("big terminal") order and no `0x00` fixed byte. Both ESPHome (`ld2410.cpp`: requires `len >= 20`, reads 6 bytes at `&frame[10..15]`) and `ld2410-configurator` (`decode.ts`: `vals.slice(10, 16)`) confirm the 6-byte big-endian MAC at offsets `10..15`.
> 2. **Bluetooth-disabled sentinel & multicast bit (ESPHome):** Per ESPHome `ld24xx.h` (`NO_MAC = {0x08, 0x05, 0x04, 0x03, 0x02, 0x01}`), the module reports `08 05 04 03 02 01` when Bluetooth is turned off; ESPHome treats that sentinel as `bluetooth_on_ = false` and publishes `"unknown"`. ESPHome's `format_mac_str` also notes radar BLE MACs may have the multicast bit set (so only all-`00` and all-`FF` are considered invalid).
> 3. **`ld2410-configurator` differences:** `decode.ts` formats each byte with `.toString(16).toUpperCase()` without zero-padding (so `0x0F` formats as `F` rather than `0F`), does not recognize `08:05:04:03:02:01` as Bluetooth disabled, and hardcodes `status: "SUCCESS"` without checking `vals[8..9]`.

---

#### 2.2.14. Obtaining bluetooth permissions (`0x00A8`)

Used to obtain Bluetooth permission (authenticate a Bluetooth connection) so that an app can query device information and debug/configure parameters over Bluetooth after successful acquisition.

- **Command word:** `0x00A8`
- **Command value:** `6 bytes` of ASCII password in standard forward byte order *(PDF prose says `every 2 bytes in small end order`; see note below)*
- **Return value:** `2-byte` ACK status (`0` success, `1` failure)
- **Default password:** `"HiLink"` — `48 69 4C 69 6E 6B`

**Send data (verified wire format for `"HiLink"`):**

| Frame header | Intra-frame data length | Command word | Password bytes 1–2 | Password bytes 3–4 | Password bytes 5–6 | End of frame |
|---|---|---|---|---|---|---|
| `FD FC FB FA` | `08 00` | `A8 00` | `48 69` | `4C 69` | `6E 6B` | `04 03 02 01` |

Full frame: `FD FC FB FA 08 00 A8 00 48 69 4C 69 6E 6B 04 03 02 01`

**Radar ACK (success):**

| Frame header | Intra-frame data length | Command word | ACK status | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `A8 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 A8 01 00 00 04 03 02 01`

> **Note (channel behavior):** The PDF explicitly states: *"Note: This response only answers to Bluetooth, not to the serial port."*

> **Note (source PDF discrepancy & implementation cross-check):**
> 1. **Duplicate `48 69` in PDF table:** The PDF prints `Intra-frame data length` as `08 00` (8 bytes = 2B command `A8 00` + 6B password), but accidentally appends a fourth 2-byte cell (`48 69`), yielding the malformed 10-intra-frame-byte sequence `FD FC FB FA 08 00 A8 00 48 69 4c 69 6e 6b 48 69 04 03 02 01`.
> 2. **Byte order & `ld2410-configurator` confirmation:** Although the PDF prose says `every 2 bytes in small end order`, both the PDF's `"HiLink"` bytes and `ld2410-configurator` (`encode.ts` + `stringToCharCodes.ts`) transmit the 6 ASCII bytes in normal forward order (`48 69 4C 69 6E 6B`) with `08 00` length (`18` bytes total) and no trailing `48 69`.
> 3. **Session ordering nuance:** `ld2410-configurator` (`client.ts`) sends `0x00A8` immediately upon BLE connection **before** `0x00FF` (Enable configuration), and `decode.ts` does not decode `0x01A8` ACKs (`UNKNOWN`). ESPHome does not implement `0x00A8` (UART only).

---

#### 2.2.15. Setting Bluetooth password (`0x00A9`)

Sets the password used for Bluetooth control.

- **Command word:** `0x00A9`
- **Command value:** `6 bytes` of ASCII password in standard forward byte order *(PDF prose says `each byte is in small end order`; see note below)*
- **Return value:** `2-byte` ACK status (`0` success, `1` failure)

**Send data (verified wire format for `"HiLink"`):**

| Frame header | Intra-frame data length | Command word | Password bytes 1–2 | Password bytes 3–4 | Password bytes 5–6 | End of frame |
|---|---|---|---|---|---|---|
| `FD FC FB FA` | `08 00` | `A9 00` | `48 69` | `4C 69` | `6E 6B` | `04 03 02 01` |

Full frame: `FD FC FB FA 08 00 A9 00 48 69 4C 69 6E 6B 04 03 02 01`

**Radar ACK (success):**

| Frame header | Intra-frame data length | Command word | ACK status | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `A9 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 A9 01 00 00 04 03 02 01`

> **Note (source PDF discrepancy & implementation cross-check):** Just as in [Section 2.2.14](#2214-obtaining-bluetooth-permissions-0x00a8), the PDF prints `08 00` (2B command + 6B password) while duplicating the trailing `48 69` cell (`FD FC FB FA 08 00 A9 00 48 69 4c 69 6e 6b 48 69 04 03 02 01`), and misstates `"each byte is in small end order"`. ESPHome (`ld2410.cpp` `set_bluetooth_password`) confirms the cleared-up format: it enforces `password.length() == 6`, copies the 6 ASCII bytes in normal forward order (`48 69 4C 69 6E 6B` for `"HiLink"`) without trailing duplicate bytes or byte swapping, and wraps `0x00A9` inside `0x00FF`/`0x00FE`. `ld2410-configurator` does not implement `0x00A9`.

---

#### 2.2.16. Distance resolution setting (`0x00AA`)

Sets the module's distance resolution (the physical distance represented by each distance gate). The configured value is not lost when power is lost and takes effect after restarting the module. Can be configured to `0.75m` or `0.2m` per distance gate; maximum number of distance gates supported is `8`.

- **Command word:** `0x00AA`
- **Command value:** `2-byte` distance resolution selection index
- **Return value:** `2-byte` ACK status (`0` success, `1` failure)

##### Table 8: Distance resolution selection

| Distance resolution selection index value | Distance resolution (distance represented by each distance gate) |
|---|---|
| `0x0000` | `0.75m` |
| `0x0001` | `0.2m` |

Factory default value: `0x0000` (`0.75m`) *(cleared up from PDF's contradictory `0x0001` text; see note below)*.

**Send data (`0.2m` resolution example):**

| Frame header | Intra-frame data length | Command word | Resolution index | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `AA 00` | `01 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 AA 00 01 00 04 03 02 01`

**Radar ACK (success — verified wire format):**

| Frame header | Intra-frame data length | Command word | ACK status | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `AA 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 AA 01 00 00 04 03 02 01`

> **Note (source PDF discrepancy & implementation cross-check):**
> 1. **Default index typo in PDF:** The sentence below Table 8 reads `"Factory default value is 0x0001, which is 0.75m"`, contradicting Table 8 (`0x0000` = `0.75m`, `0x0001` = `0.2m`), [Table 7](#table-7-factory-default-configuration-values) (`0.75m` default), and [Section 2.2.17](#2217-query-distance-resolution-setting-0x00ab) (`01 00` = `0.2m`). ESPHome (`ld2410.h`: `DISTANCE_RESOLUTION_0_75 = 0x00`, `DISTANCE_RESOLUTION_0_2 = 0x01`) confirms `0x0000` = `0.75m` and `0x0001` = `0.2m`.
> 2. **ACK command-word typo in PDF:** The PDF ACK table prints `A1 01` (`FD FC FB FA 04 00 A1 01 00 00 04 03 02 01`, copied from [Section 2.2.9](#229-set-serial-port-baud-rate-0x00a1)) instead of `AA 01` (`0x01AA`). ESPHome (`ld2410.cpp`: `CMD_SET_DISTANCE_RESOLUTION = 0xAA`, requiring `frame[7] == 0x01`) confirms `AA 01` and schedules a restart `200 ms` after setting. `ld2410-configurator` does not implement `0x00AA` (hardcoding `MAX_SENSOR_DISTANCE_CM = 600` in `constants.ts`).

---

#### 2.2.17. Query distance resolution setting (`0x00AB`)

Queries the module's current distance resolution setting (how far each distance gate represents).

- **Command word:** `0x00AB`
- **Command value:** None
- **Return value:** `2-byte` ACK status (`0` success, `1` failure) + `2-byte` distance resolution selection index (defined identically to [Table 8](#table-8-distance-resolution-selection))

**Send data:**

| Frame header | Intra-frame data length | Command word | End of frame |
|---|---|---|---|
| `FD FC FB FA` | `02 00` | `AB 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 02 00 AB 00 04 03 02 01`

**Radar ACK (success — represents currently set distance resolution of `0.2m`):**

| Frame header | Intra-frame data length | Command word | ACK status | Resolution index | End of frame |
|---|---|---|---|---|---|
| `FD FC FB FA` | `06 00` | `AB 01` | `00 00` | `01 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 06 00 AB 01 00 00 01 00 04 03 02 01`

> **Note (implementation cross-check):** ESPHome (`ld2410.cpp`) sends `AB 00` and reads the low byte `frame[10]` (`0x00` -> `"0.75m"`, `0x01` -> `"0.2m"`, checking `len >= 15`). `ld2410-configurator` does not implement `0x00AB`.

---

#### 2.2.18. Auxiliary control function settings (`0x00AD`)

> **Note (source PDF discrepancy):** In the body of the source PDF (page 18), this section heading is misprinted as `2.2.18 Query distance resolution setting` (copied from Section 2.2.17). The Table of Contents and the section's contents document **Auxiliary control function settings**.

This module includes a photodiode to detect the ambient light sensing value (output in engineering mode; see [Table 14 / Chart Index Table 15](#table-14-chart-index-table-15-engineering-model-target-data-composition)). Users can also configure the light-sensing auxiliary control function:

- When auxiliary control is enabled, the `OUT` pin output is jointly governed by radar detection and light-sensing logic:
  - **`OUT` transitions from unmanned to manned:** only when the radar detects a person **and** the light-sensing auxiliary control condition is met.
  - **`OUT` transitions from manned to unmanned:** when the radar detects unmanned.
- The light-sensing logic can be configured to trigger when the detected light value is **less than** the threshold or **greater than** the threshold.
- The default output polarity of the `OUT` pin can also be configured.

- **Command word:** `0x00AD`
- **Command value:** `4-byte` configuration value
- **Return value:** `2-byte` ACK status (`0` successful, `1` failed)

##### Table 9: Command values for auxiliary control function settings

**Byte 1 (Auxiliary control mode):**

| The first byte | Illustration |
|---|---|
| `0x00` | Turn off the light sensing auxiliary control function; the `OUT` pin output is not affected by light sensing *(factory default)* |
| `0x01` | Enable the light sensing auxiliary control function; auxiliary control conditions are met when the detected light sensing value is **less than** the set threshold (second byte, range `0x00~0xFF`) |
| `0x02` | Enable the light sensing auxiliary control function; auxiliary control conditions are met when the detected light sensing value is **greater than** the set threshold (second byte, range `0x00~0xFF`) |

**Byte 2 (Light sensitivity threshold):**

| The second byte | Illustration |
|---|---|
| `0x00`～`0xFF` | The light sensitivity threshold to be set (range `0`–`255`), defaults to `0x80` |

**Byte 3 (`OUT` pin default level configuration):**

| The third byte configuration value | Illustration |
|---|---|
| `0x00` | `OUT` pin defaults to low level: outputs low level when no target is triggered, and high level when a target is triggered *(factory default)* |
| `0x01` | `OUT` pin defaults to high level: outputs high level when there is no target trigger, and low level when there is a target trigger |

> **Transcriber note:** Command value length is 4 bytes; in both the `0x00AD` and `0x00AE` examples, the 4th byte is `0x00` (reserved/unused).

**Sending data (example: light sensitivity `<` threshold, threshold = `0x60` [printed as `0x060`], `OUT` default level = low):**

| Frame header | Intra-frame data length | Command word | Configuration value (4 bytes) | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `06 00` | `AD 00` | `01 60 00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 06 00 AD 00 01 60 00 00 04 03 02 01`

**Radar ACK (success):**

| Frame header | Intra-frame data length | Command word | ACK status | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `AD 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 AD 01 00 00 04 03 02 01`

> **Note (implementation cross-check):** ESPHome (`ld2410.cpp`, `select.py`, `number.py`) confirms the exact 4-byte payload `{light_function, light_threshold, out_pin_level, 0x00}` (`LightFunction`: `0x00` = `off`, `0x01` = `below`, `0x02` = `above`; `light_threshold`: `0..255`; `OutPinLevel`: `0x00` = `low`, `0x01` = `high`). Differing behavior: ESPHome's `set_light_out_control()` also queries `0x00AE` and schedules a module restart (`0x00A3`) after `200 ms`, whereas the PDF does not state a reboot is required. `ld2410-configurator` does not implement `0x00AD`.

---

#### 2.2.19. Query auxiliary control function configuration (`0x00AE`)

Queries the current auxiliary control configuration value of the module.

- **Command word:** `0x00AE`
- **Command value:** None
- **Return value:** `2-byte` ACK status (`0` successful, `1` failed) + `4-byte` configuration value (defined identically to [Table 9](#table-9-command-values-for-auxiliary-control-function-settings))

**Sending data:**

| Frame header | Intra-frame data length | Command word | End of frame |
|---|---|---|---|
| `FD FC FB FA` | `02 00` | `AE 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 02 00 AE 00 04 03 02 01`

**Radar ACK (success — example: `<` threshold, threshold `0x60` [printed as `0x060`], `OUT` default level = high):**

| Frame header | Intra-frame data length | Command word | ACK status | Configuration value (4 bytes) | End of frame |
|---|---|---|---|---|---|
| `FD FC FB FA` | `08 00` | `AE 01` | `00 00` | `01 60 01 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 08 00 AE 01 00 00 01 60 01 00 04 03 02 01`

> **Note (implementation cross-check):** ESPHome (`ld2410.cpp`) sends `AE 00`, requires `len >= 17`, reads `frame[10]` (`light_function`), `frame[11]` (`light_threshold`), and `frame[12]` (`out_pin_level`), and ignores reserved byte `frame[13]`. `ld2410-configurator` does not implement `0x00AE`.

---

#### 2.2.20. Start performing background noise detection and automatic sensitivity configuration (`0x000B`)

After receiving this command, the module enters bottom (background) noise detection mode and starts detection after `10` seconds. Everyone must leave the module's detection range within 10 seconds and ensure the area remains unoccupied throughout detection. The module calculates and records the unoccupied energy value on each distance gate (background noise) and automatically configures each distance gate's sensitivity based on the detected noise.

During detection, target state values (`0x04`, `0x05`, `0x06`) in the reported data frames indicate the current execution state (refer to [Table 13 / Chart Index Table 14](#table-13-chart-index-table-14-target-state-value-description), labeled `Table 14` in the PDF text).

- **Command word:** `0x000B`
- **Command value:** `Two byte` detection duration value, in seconds
- **Return value:** `2-byte` ACK status (`0` successful, `1` failed)

**Sending data (`10` seconds detection duration example):**

| Frame header | Intra-frame data length | Command word | Detection duration | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `0B 00` | `0A 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 0B 00 0A 00 04 03 02 01`

**Radar ACK (success):**

| Frame header | Intra-frame data length | Command word | ACK status | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `0B 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 0B 01 00 00 04 03 02 01`

> **Note (implementation cross-check — ESPHome V2.44+ details):**
> - **Firmware requirement (not in PDF):** ESPHome (`ld2410.cpp`) gates `0x000B`/`0x001B` on **firmware `V2.44` or newer** (`BG_CORRECTION_MIN_MAJOR = 2`, `BG_CORRECTION_MIN_MINOR = 0x44`), noting that older firmware silently ignores `0x000B`/`0x001B` without sending an ACK/NAK.
> - **Duration & timeout:** ESPHome (`__init__.py`) constrains `background_correction_duration` to `10s..120s` (default `10s`), sends `{duration, 0x00}`, and sets a deadline of `duration * 1000 + 13000 ms` (`10 s` pre-wait + measurement duration + `3 s` margin).
> - **Split status channels & side effects:** Pass (`0x05`) and fail (`0x06`) arrive **only** in the `target_state` byte of periodic reported frames (not in `0x001B`), while ESPHome suppresses updating target binary sensors whenever `target_state >= 0x04`. Because background correction rewrites gate sensitivity thresholds, ESPHome re-queries `0x0061` upon completion. `ld2410-configurator` does not implement `0x000B` (and leaves target states `0x04`–`0x06` unmapped).

---

#### 2.2.21. Querying the execution status of bottom noise detection (`0x001B`)

Queries the status value of background noise detection.

- **Command word:** `0x001B`
- **Command value:** None
- **Return value:** `2-byte` ACK status (`0` successful, `1` failed) + `2-byte` status value:
  - `0x0000`: not in progress
  - `0x0001`: in progress
  - `0x0002`: detection completed

**Sending data:**

| Frame header | Intra-frame data length | Command word | End of frame |
|---|---|---|---|
| `FD FC FB FA` | `02 00` | `1B 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 02 00 1B 00 04 03 02 01`

**Radar ACK (success — `0x0001` in progress example):**

| Frame header | Intra-frame data length | Command word | ACK status | Status value | End of frame |
|---|---|---|---|---|---|
| `FD FC FB FA` | `06 00` | `1B 01` | `00 00` | `01 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 06 00 1B 01 00 00 01 00 04 03 02 01`

> **Note (implementation cross-check):** ESPHome (`ld2410.cpp`) polls `0x001B` every `1000 ms` (wrapped in `0x00FF`/`0x00FE`) and inspects `frame[10]`. Because the module drops back to `0x00` (not in progress) after emitting a `0x06` fail frame in periodic data—and also reports `0x00` before calibration begins—ESPHome treats `status == 0x02` OR (`status == 0x00` after a `0x06` fail frame) as finished, and treats a refused `0x001B` poll as non-fatal (waiting for the next poll or the deadline). `ld2410-configurator` does not implement `0x001B`.

---

### 2.3. Radar data output protocol

The LD2410C outputs detection results through the serial port. The default output is basic target information (target status, motion energy value, stationary energy value, motion distance, stationary distance, and detection distance). When configured in engineering mode (`0x0062`), the radar additionally outputs each distance gate's energy value (motion & stationary) plus retained auxiliary information.

> **Note (source PDF discrepancy):** On pages 22–23 of the PDF, `Table 9` is accidentally used twice (once on p.19 and again on p.22), shifting the body table labels on pages 22–23 (`Table 9`–`Table 14`) by one relative to the Chart Index (`Table 10`–`Table 15`) and the prose cross-references (`Table 11`–`Table 15`). Both the body label and Chart Index number are shown below for clarity.

#### 2.3.1. Reported data frame format

##### Table 9 (Chart Index: Table 10): Reported data frame format

| Frame header | Length of data in the frame | Intra-frame data | End of frame |
|---|---|---|---|
| `F4 F3 F2 F1` | `2 bytes` | See Table 10 (Chart Index Table 11) | `F8 F7 F6 F5` |

##### Table 10 (Chart Index: Table 11): Intra-frame data frame format

| Data type | Head | Target data | Tail | Calibration |
|---|---|---|---|---|
| `1 byte` (See Table 11 / Chart Index Table 12) | `0xAA` | See Table 12, Table 14 (Chart Index Table 13, Table 15) | `0x55` | `0x00` |

##### Table 11 (Chart Index: Table 12): Data type description

| Data type value | Description |
|---|---|
| `0x01` | Engineering mode data |
| `0x02` | Target basic information data |

---

#### 2.3.2. Target data composition

In normal operation mode, the radar outputs basic target information (`0x02`) by default. When configured into engineering mode (`0x01`), each distance gate's energy value and retained additional bytes are appended after the basic target information.

##### Table 12 (Chart Index: Table 13): Target basic information data composition

| Target Status | Movement target distance (`cm`) | Exercise target energy value | Distance to stationary target (`cm`) | Stationary target energy value | Detection distance (`cm`) |
|---|---|---|---|---|---|
| `1 byte` (See Table 13 / Chart Index Table 14) | `2 bytes` | `1 byte` | `2 bytes` | `1 byte` | `2 bytes` |

> **Transcriber note:** Total basic target data length = `1 + 2 + 1 + 2 + 1 + 2 = 9` bytes (`2B` distances are little-endian). Combined with `1B` Data type + `1B` Head (`0xAA`) + `1B` Tail (`0x55`) + `1B` Calibration (`0x00`), the normal-mode intra-frame length is `13` bytes (`0D 00`).

##### Table 13 (Chart Index: Table 14): Target state value description

| Target state value | Description |
|---|---|
| `0x00` | No target |
| `0x01` | Campaign target *(moving target)* |
| `0x02` | Stationary target |
| `0x03` | Campaign & Stationary target *(moving & stationary target)* |
| `0x04` | Under background noise detection, only valid when performing background noise detection function |
| `0x05` | Bottom noise detection successful, only valid when performing the bottom noise detection function |
| `0x06` | Bottom noise detection failed, only valid when performing the bottom noise detection function |

##### Table 14 (Chart Index: Table 15): Engineering model target data composition

Add the following data after the target basic information data in Table 12 (Chart Index Table 13). For the standard `N = 8` (`9`-gate) LD2410C frame with `M = 2` retained bytes (`0x23` = `35` intra-frame bytes, `45` bytes total), ESPHome (`ld2410.cpp`) confirms exact 0-based byte offsets as shown below:

| `...` | Maximum movement distance door `N` | Maximum resting distance door `N` | Movement distance gate `0` energy value | `...` | Movement distance gate `N` energy value | Stationary distance gate `0` energy value | `...` | Stationary distance gate `N` energy value | Photosensitive (light) value | `OUT` pin status |
|---|---|---|---|---|---|---|---|---|---|---|
| `...` | `1 byte` (`[17]`) | `1 byte` (`[18]`) | `1 byte` (`[19]`) | `...` | `1 byte` (`[27]`) | `1 byte` (`[28]`) | `...` | `1 byte` (`[36]`) | `1 byte` (`[37]`) | `1 byte` (`[38]`) |

#### Example of reported data

**1. Data reported in normal operating mode:**

| Frame header | Length of data in frame | Intra-frame data | End of frame |
|---|---|---|---|
| `F4 F3 F2 F1` | `0D 00` | `02 AA 02 51 00 00 00 00 3B 00 00 55 00` | `F8 F7 F6 F5` |

Full frame: `F4 F3 F2 F1 0D 00 02 AA 02 51 00 00 00 00 3B 00 00 55 00 F8 F7 F6 F5`

> **Transcriber note (field breakdown):** `02` (basic data) + `AA` (head) + `02` (stationary target) + `51 00` (movement distance = `81 cm`) + `00` (movement energy = `0`) + `00 00` (stationary distance = `0 cm`) + `3B` (stationary energy = `59`) + `00 00` (detection distance = `0 cm`) + `55` (tail) + `00` (calibration). Total intra-frame length = `13` bytes (`0D 00`; `23` bytes total on wire).

**2. Data reported in engineering mode:**

| Frame header | Length of data in frame | Intra-frame data | End of frame |
|---|---|---|---|
| `F4 F3 F2 F1` | `23 00` | `01 AA 03 1E 00 3C 00 00 39 00 00 08 08 3C 22 05 03 03 04 03 06 05 00 00 39 10 13 06 06 08 04 03 05 55 00` | `F8 F7 F6 F5` |

Full frame (`45` bytes total):

```text
F4 F3 F2 F1 23 00 01 AA 03 1E 00 3C 00 00 39 00 00 08 08 3C 22 05 03 03 04 03 06 05 00 00 39 10 13 06 06 08 04 03 05 55 00 F8 F7 F6 F5
```

**Example analysis (cleared-up 9-gate byte mapping verified against ESPHome `ld2410.cpp`):**

- `F4 F3 F2 F1` (`[0..3]`): Frame Head
- `23 00` (`[4..5]`): Frame Data Length (`35` intra-frame bytes)
- `01` (`[6]`): Engineering Mode (`DATA_TYPES`)
- `AA` (`[7]`): Frame data header (`0xAA`)
- `03` (`[8]`): Target state value (`Campaign & Stationary target`)
- `1E 00` (`[9..10]`): Moving target distance (`30 cm`)
- `3C` (`[11]`): Moving target energy value (`60`)
- `00 00` (`[12..13]`): Static target distance (`0 cm`)
- `39` (`[14]`): Static target energy value (`57`)
- `00 00` (`[15..16]`): Detection distance (`0 cm`)
- `08 08` (`[17..18]`): Maximum Motion Distance Door (`8`), Maximum Static Distance Door (`8`)
- `3C 22 05 03 03 04 03 06 05` (`[19..27]`): Motion distance door `0~8` energy values (`9` gates)
- `00 00 39 10 13 06 06 08 04` (`[28..36]`): Static distance door `0~8` energy values (`9` gates)
- `03` (`[37]`): Photosensitive (`LIGHT_SENSOR`, `0..255`; PDF p.24 text prints `60`)
- `05` (`[38]`): `OUT` pin status (`OUT_PIN_SENSOR`; PDF p.24 text prints `01`, and ESPHome checks `frame[38] == 0x01`)
- `55 00` (`[39..40]`): Tail (`0x55`) + check/calibration (`0x00`)
- `F8 F7 F6 F5` (`[41..44]`): End of frame

> **Note (source PDF discrepancies & differing implementations):**
> 1. **PDF Page 23 vs. Page 24 mismatch:** Page 23's raw hex frame has `23 00` = `35` intra-frame bytes (`45` total), containing `9` motion bytes (`3C 22 05 03 03 04 03 06 05`), `9` static bytes (`00 00 39 10 13 06 06 08 04`), and `2` retained bytes (`03 05`) before `55 00`. Page 24's bullet breakdown omits one byte from each 9-gate list (printing `3C 22 05 03 03 04 06 05` without `03` at gate `6`, and `00 00 39 10 13 06 08 04` without one `06`) and prints `60 photosensitive` / `01 out status` instead of the raw frame's `03` / `05`.
> 2. **ESPHome (`ld2410.cpp`):** Confirms the exact 45-byte layout (`ENGINEERING_FRAME_MIN = 45`, `MOVING_SENSOR_START = 19`, `STILL_SENSOR_START = 28`, `LIGHT_SENSOR = 37`, `OUT_PIN_SENSOR = 38`), skips `[17..18]` max-gate bytes, and sets `out_pin_presence_status` from `frame[38] == 0x01` in engineering mode (`false` in normal mode). *(Note: because `ENGINEERING_FRAME_MIN = 45`, ESPHome rejects pre-V1.06 43-byte engineering frames lacking the 2 retained light/`OUT` bytes.)*
> 3. **`ld2410-configurator` 2-byte offset bug ([`decode.ts`](../../references/ld2410-configurator/src/ld2410/decode.ts)):** `decodeByteArrayToData` indexes engineering gate energies starting at `vals[17 + i]` (motion) and `vals[17 + i + 9]` (`vals[26 + i]`, rest) instead of `19 + i` and `28 + i`, **failing to skip the 2 max-gate bytes at `[17..18]`**. Consequently, `motion[0..1]` read `[17..18]` (`8, 8`), `motion[2..8]` read actual motion gates `0..6`, `rest[0..1]` read actual motion gates `7..8`, `rest[2..8]` read actual still gates `0..6`, actual still gates `7..8` and bytes `[37..38]` are ignored, and target states `0x04`–`0x06` are unmapped (`undefined`).

---

### 2.4. Radar command configuration method

#### 2.4.1. Radar command configuration steps

Executing a configuration command on the LD2410C consists of two parts: the upper computer sends the command, and the radar replies with the command ACK. If the radar does not reply with ACK or replies with a failure ACK, execution failed.

Before sending any other commands, the host must first send the "enable configuration" command (`0x00FF`) and then send the desired configuration command(s) within the active configuration session. Once configuration is complete, send the "end configuration" command (`0x00FE`) to resume normal operation.

**Example sequence (reading configuration parameters):**

1. Host sends **enable configuration** (`0x00FF`) -> receives successful radar ACK.
2. Host sends **read parameters** (`0x0061`) -> receives successful radar ACK containing parameters.
3. Host sends **end configuration** (`0x00FE`) -> receives successful radar ACK; reading parameters is complete.

**Figure 2: Radar command configuration process**

```mermaid
flowchart TD
    A["Start"] --> B["Send the 'enable command configuration' command"]
    B --> C{"Received radar ACK success"}
    C -- "NO" --> G["End"]
    C -- "YES" --> D["Send command (Multiple bars available)"]
    D --> E{"Received radar ACK success"}
    E -- "NO" --> G
    E -- "YES" --> F["Send 'End command configuration' command"]
    F --> H{"Received radar ACK success"}
    H -- "NO" --> G
    H -- "YES" --> G
```

> **Transcriber note:** In Figure 2 of the PDF, *"Multiple bars available"* is a literal translation indicating that multiple commands can be sent sequentially while in configuration mode before ending configuration.

---

### Implementation Cross-Check (ESPHome & ld2410-configurator)

This protocol document was cross-checked against two independent implementations:

1. **ESPHome `ld2410` + `ld24xx` components** (`ld24xx/ld24xx.h`, `ld2410/ld2410.h`, `ld2410/ld2410.cpp`, `__init__.py`, `number.py`, `select.py`, `sensor.py`, `switch.py`, `button.py`, `binary_sensor.py`, `text_sensor.py`)
2. **`ld2410-configurator`** ([`bluetooth.ts`](../../references/ld2410-configurator/src/communication/bluetooth.ts), [`serial.ts`](../../references/ld2410-configurator/src/communication/serial.ts), [`client.ts`](../../references/ld2410-configurator/src/client.ts), [`constants.ts`](../../references/ld2410-configurator/src/ld2410/constants.ts), [`encode.ts`](../../references/ld2410-configurator/src/ld2410/encode.ts), [`decode.ts`](../../references/ld2410-configurator/src/ld2410/decode.ts), [`types.ts`](../../references/ld2410-configurator/src/ld2410/types.ts), [`numbers.ts`](../../references/ld2410-configurator/src/components/parameters/numbers.ts), [`sensitivities.ts`](../../references/ld2410-configurator/src/components/parameters/sensitivities.ts), [`index.html`](../../references/ld2410-configurator/src/index.html))

#### Cleared-Up Specification Items

| Area | Original PDF Issue | Cleared-Up Verified Behavior | Verified By |
|---|---|---|---|
| Max gate range ([1.2.2](#122-the-role-of-configuration-parameters), [2.2.3](#223-maximum-distance-gate-and-unoccupied-duration-parameters-configuration-command-0x0060)) | `1`–`8` in 1.2.2 vs. `2~8` in 2.2.3 | Valid max distance gate range is **`2`–`8`** (`0`–`65535` s unoccupied duration) | ESPHome (`number.py`), `ld2410-configurator` (`index.html`) |
| `0x00A0` ACK frame ([2.2.8](#228-read-firmware-version-command-0x00a0)) | Omitted `A0 01`, printed `00 01` BE firmware type, captioned `V1.02.22062416` | Full `22`-byte frame (`0C 00`): `A0 01` + `00 00` + `01 00` (LE `0x0001`) + `07 01` + `16 15 09 22` = **`V1.07.22091516`** | ESPHome (`ld24xx.h`, `ld2410.cpp`), `ld2410-configurator` (`decode.ts` offsets) |
| `0x00A2` prose ([2.2.10](#2210-restore-factory-settings-0x00a2)) | Mistranslated as `"non-factory values"` | Restores **factory default** parameters; reboot required | ESPHome (`factory_reset`) |
| `0x00A4` BT enable ([2.2.12](#2212-bluetooth-settings-0x00a4)) | Prose wrote `0x0100` while example sent `01 00` | **`0x0001`** (`01 00` LE) = ON, **`0x0000`** (`00 00` LE) = OFF | ESPHome (`ld2410.cpp`), `ld2410-configurator` (`encode.ts`) |
| `0x00A5` MAC query ([2.2.13](#2213-get-mac-address-0x00a5)) | Prose stated `1B fixed (0x00) + 3B MAC` | **`6`-byte big-endian MAC** at offsets `10..15` (`0A 00`, `20` bytes total); returns `08 05 04 03 02 01` when BT is disabled | ESPHome (`ld24xx.h` `NO_MAC`, `ld2410.cpp`), `ld2410-configurator` (`decode.ts`) |
| `0x00A8` / `0x00A9` BT password ([2.2.14](#2214-obtaining-bluetooth-permissions-0x00a8), [2.2.15](#2215-setting-bluetooth-password-0x00a9)) | Extra trailing `48 69` in tables; `"small end order"` prose | Exact **6 ASCII bytes** in normal order (`48 69 4C 69 6E 6B` for `"HiLink"`), matching `08 00` (`18` bytes total) | `ld2410-configurator` (`0x00A8` `encode.ts`), ESPHome (`0x00A9` `set_bluetooth_password`) |
| `0x00AA` resolution ([2.2.16](#2216-distance-resolution-setting-0x00aa)) | Text claimed `0x0001 = 0.75m`; ACK table printed `A1 01` | **`0x0000` = `0.75m`** (default), **`0x0001` = `0.2m`**; ACK word is **`AA 01`** | ESPHome (`ld2410.h`, `ld2410.cpp`) |
| `0x00AD` heading ([2.2.18](#2218-auxiliary-control-function-settings-0x00ad)) | Body heading misprinted `Query distance resolution setting` | Auxiliary control (`4B`: `{light_function, light_threshold, out_pin_level, 0x00}`) | ESPHome (`ld2410.cpp`, `select.py`, `number.py`) |
| Engineering frame ([2.3.2](#232-target-data-composition)) | Page 24 omitted 1 byte per 9-gate list and printed `60`/`01` vs. raw `03`/`05` | `45`-byte frame (`23 00`): `[17..18]` max gates, `[19..27]` 9 motion energies, `[28..36]` 9 still energies, `[37]` light, `[38]` `OUT` pin (`0x01` = active) | ESPHome (`ld2410.cpp`: `ENGINEERING_FRAME_MIN = 45`) |

#### BLE GATT Profile (Undocumented in Source PDF)

From `ld2410-configurator` ([`bluetooth.ts`](../../references/ld2410-configurator/src/communication/bluetooth.ts), [`client.ts`](../../references/ld2410-configurator/src/client.ts)):

| Attribute | Value | Notes |
|---|---|---|
| Advertised name prefix | `HLK-LD2410` | Web Bluetooth discovery filter |
| Primary GATT service | `0xFFF0` | `0xAE00` also listed in `optionalServices` |
| RX / Notify characteristic | `0xFFF1` | Subscribed via `startNotifications()` (`characteristicvaluechanged`) |
| TX / Write characteristic | `0xFFF2` | Written via `writeValue()` (rate-limited at `200 ms`) |
| BLE auth command (`0x00A8`) | Sent on connect | `client.ts` sends `0x00A8` immediately before `0x00FF` |

#### Differing Interpretations & Implementation Bugs

| Topic | Source PDF | ESPHome (`ld2410` / `ld24xx`) | `ld2410-configurator` |
|---|---|---|---|
| **Firmware version decoding (`0x00A0`)** | Caption says `V1.02.22062416` for bytes `07 01 16 15 09 22` | **BCD/hex formatting** (`%u.%02X.%02X%02X%02X%02X`) -> `1.07.22091516`, `2.44.24073110` (`version_[0]` holds hex minor, e.g., `0x44`) | **Decimal arithmetic bug** (`vals[13] + vals[12]*1e-2` & `vals[17]*1e6 + ...`): produces `1.07.34092122` for `07 01 16 15 09 22` and `2.68.36074916` for `V2.44.24073110` |
| **Engineering gate offsets (`2.3.2`)** | Table lists 2 max-gate bytes + 9 motion + 9 still + `M` retained; p.24 drops 2 bytes and mismatches `03`/`05` | Reads `[19..27]` motion, `[28..36]` still, `[37]` light, `[38]` `OUT` (`== 0x01`); requires `len >= 45` | **2-byte offset bug (`decode.ts`)**: reads `vals[17 + i]` and `vals[26 + i]`, failing to skip `[17..18]` max gates; ignores `[37..38]` and leaves states `0x04`–`0x06` unmapped |
| **ACK status validation** | Bytes `[8..9]` (`00 00` = success, `01 00` = failure); ACK word `[7]` = `0x01` | Checks `frame[7] == 0x01` and `(frame[8] \|\| frame[9]) == 0` uniformly across all ACKs | **ACK status bug (`decode.ts`)**: `0x0064` & `0x00A3` check `vals[7] === 0x0` (always false on valid `0x01` ACKs -> `"FAILURE"`); `0x00FE`/`0x00A0`/`0x00A5` hardcode `"SUCCESS"` without checking `vals[8..9]`; `0x0060`/`0x0062`/`0x0063`/`0x00A4`/`0x00A8` ACKs return `UNKNOWN` |
| **MAC formatting & BT-off detection (`0x00A5`)** | Big-endian 6-byte MAC | Detects `NO_MAC = 08 05 04 03 02 01` -> BT off (`"unknown"`); allows multicast bit in byte 0 | Uses unpadded `.toString(16).toUpperCase()` (dropping leading zeros like `0F` -> `F`); does not detect `NO_MAC` |
| **Command coverage** | Documents all 21 commands (`0x000B`–`0x00FF`) | Implements all except `0x00A8` (BLE-only auth) | Implements `0x00FF`, `0x00FE`, `0x0060`, `0x0061`, `0x0062`, `0x0063`, `0x0064`, `0x00A0`, `0x00A3`, `0x00A4`, `0x00A5`, `0x00A8`; omits `0x00A1`, `0x00A2`, `0x00A9`, `0x00AA`, `0x00AB`, `0x00AD`, `0x00AE`, `0x000B`, `0x001B` |
| **Gate `0`–`1` still sensitivity** | Table 7 marks gates `0` & `1` static sensitivity `-(not settable)` | Exposes configurable `still_threshold` (`0..100`) for all 9 gates `g0`–`g8` | Disables UI inputs for rest sensitivity on gates `0` and `1` (`sensitivities.ts`) |
| **Reboot after `0x0060` / `0x00AD`** | Reboot documented only for `0x00A1`, `0x00A2`, `0x00A4`, `0x00AA` | Triggers module restart (`0x00A3`) after `0x0060` and `0x00AD` (as well as `0x00A1`, `0x00A2`, `0x00A4`, `0x00AA`) | Does **not** restart after `0x0060` (`numbers.ts`) |
| **`0x00A8` BLE login vs. `0x00FF`** | Section 2.4.1 states `0x00FF` must precede other commands | N/A (UART only) | Sends `0x00A8` immediately upon BLE connect **before** `0x00FF` (`client.ts`) |
| **Background correction (`0x000B`/`0x001B`)** | Lists duration `2B`, `10 s` wait, `0x04`–`0x06` states, `0x00`–`0x02` query status | Enforces **V2.44+** (older firmware silently ignores), `10s..120s` range, polls `0x001B` every `1 s`, treats `0x00` after `0x06` fail frame as done, reads pass/fail only from periodic data, suppresses target sensors while `>= 0x04`, re-queries `0x0061` after finish | Not implemented |
| **Frame sync & pacing** | Not specified | `LengthFrameReader` (header + length + footer validation); `50 ms` delay after commands except `0x00FF`/`0x00FE`; `1000 ms` settle filter on target/OUT binary sensors | Serial uses `3 ms` `bufferDebounce(3)` framing without length/footer resync; `200 ms` TX rate limit on both serial and BLE |

---

## 3. Revision records

| Date *(PDF: Data)* | Version | Modify the content |
|---|---|---|
| 2022-6-24 | 1.01 | Initial version |
| 2022-07-01 | 1.02 | Fix some incorrect descriptions, add restart and factory reset commands |
| 2022-07-19 | 1.03 | Correct the length values of some command instances |
| 2022-08-26 | 1.04 | Instructions for configuring commands to increase distance resolution |
| 2022-09-20 | 1.05 | Add protocols for Bluetooth |
| 2023-02-21 | 1.06 | Add instructions for outputting light sensitivity values and commands for setting auxiliary control functions |
| 2024-08-05 | 1.07 | Command instructions for adding background noise detection and sensitivity automatic configuration related functions |
| 2024-11-22 | 1.08 | Modify some instruction reply errors and add engineering mode data parsing |

---

## 4. Technical support and contact information

**Shenzhen Hi-Link Electronic Co., Ltd**

- **Email:** sales@hlktech.com
- **Website:** www.hlktech.net
