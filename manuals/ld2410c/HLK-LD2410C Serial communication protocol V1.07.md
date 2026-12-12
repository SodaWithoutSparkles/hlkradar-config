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
  - Includes both the farthest distance gate ("door") for motion detection and the farthest distance gate for stationary detection, configurable in the range `1` to `8`. *(Note: [Section 2.2.3](#223-maximum-distance-gate-and-unoccupied-duration-parameters-configuration-command-0x0060) states `2~8`, while energy/sensitivity arrays span gates `0`–`8`.)*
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

- **UART interface:** TTL 3.3V (`UART_Tx`, `UART_Rx`), default `256000` baud (selectable: `9600`, `19200`, `38400`, `57600`, `115200`, `230400`, `256000`, `460800`), `1` stop bit, no parity bit. Baud rate changes persist across power loss and take effect after reboot.
- **Built-in BLE capabilities (documented in Sections 2.2.12–2.2.15):**
  - **Default state:** Bluetooth is **on by default**.
  - **Enable/disable (`0x00A4`):** Can be turned on or off; requires a module reboot to take effect.
  - **MAC query (`0x00A5`):** Returns the 6-byte MAC address in big-endian order.
  - **Authentication (`0x00A8`) & password (`0x00A9`):** Default 6-byte Bluetooth control password is `"HiLink"` (`48 69 4C 69 6E 6B`). Authentication via `0x00A8` is required before reading device info or debugging parameters over the app.
  - **Channel difference (`0x00A8`):** The manual explicitly notes for [`0x00A8`](#2214-obtaining-bluetooth-permissions-0x00a8) that *"This response only answers to Bluetooth, not to the serial port."*
  - **Omission in source PDF:** BLE GATT service UUIDs, characteristic UUIDs, and BLE advertising payload formats are **not** specified in this protocol document.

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

> **Note (source PDF discrepancy):** [Section 1.2.2](#122-the-role-of-configuration-parameters) describes the farthest distance gate range as `1` to `8`, whereas Section 2.2.3 states `2~8`.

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

**Radar ACK (success — verbatim from PDF table):**

| Frame header | Intra-frame data length | *(ACK word omitted in PDF)* / ACK status | Firmware type | Major version | Minor version | End of frame |
|---|---|---|---|---|---|---|
| `FD FC FB FA` | `0C 00` | `00 00` | `00 01` | `07 01` | `16 15 09 22` | `04 03 02 01` |

Caption in PDF: *"The corresponding version number is V1.02.22062416"*

Full frame (verbatim bytes from PDF table): `FD FC FB FA 0C 00 00 00 00 01 07 01 16 15 09 22 04 03 02 01`

> **Note (source PDF discrepancy):**
> 1. The `Intra-frame data length` is `0C 00` (12 bytes), which expects a 2-byte ACK command word (`A0 01`) before the 2-byte ACK status (`00 00`), but the `A0 01` cell is omitted in the PDF table, leaving only 10 intra-frame bytes (`00 00 00 01 07 01 16 15 09 22`).
> 2. Firmware type is printed as `00 01` (big-endian) rather than `01 00` (little-endian `0x0001`).
> 3. The printed version bytes (`07 01` = `V1.07` LE, `16 15 09 22` = `22091516` LE) do not match the caption below the table (`V1.02.22062416`).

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

Restores all configuration values to their factory default values *(the PDF text reads "to their non-factory values", an apparent translation error)*, taking effect after rebooting the module.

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

---

#### 2.2.12. Bluetooth settings (`0x00A4`)

Controls whether Bluetooth is on or off. The Bluetooth function of the module is **on by default**. After receiving this command, a **reboot is required** for the setting to take effect.

- **Command word:** `0x00A4`
- **Command value:** `0x0100` Turn on bluetooth, `0x0000` Turn off bluetooth *(see byte-order note below)*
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

> **Note (source PDF discrepancy):** The prose states `0x0100 Turn on bluetooth`, while the Send data example puts `01 00` on the wire (which represents `0x0001` as a 16-bit little-endian integer, not `0x0100`). That is, the manual wrote the literal wire byte sequence `01 00` in `0x0100` notation.

---

#### 2.2.13. Get mac address (`0x00A5`)

Queries the module's MAC address.

- **Command word:** `0x00A5`
- **Command value:** `0x0001`
- **Return value:** `2-byte` ACK status (`0` success, `1` failure) + `1 byte` fixed type (`0x00`) + `3 bytes` MAC address (`address is in big terminal order`, i.e., big-endian) *(see discrepancy note below)*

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

> **Note (source PDF discrepancy):** The return-value description states `1 byte fixed type (0x00) + 3 bytes MAC address`, which would total 4 bytes after ACK status (8 intra-frame bytes), whereas the ACK table has `0A 00` (10 intra-frame bytes) containing a full **6-byte** MAC address (`8F 27 2E B8 0F 65`) in big-endian ("big terminal") order and no `0x00` fixed type byte.

---

#### 2.2.14. Obtaining bluetooth permissions (`0x00A8`)

Used to obtain Bluetooth permission (authenticate a Bluetooth connection) so that an app can query device information and debug/configure parameters over Bluetooth after successful acquisition.

- **Command word:** `0x00A8`
- **Command value:** `6 bytes` of password value (`every 2 bytes in small end order` in PDF text; see note below)
- **Return value:** `2-byte` ACK status (`0` success, `1` failure)
- **Default password:** `"HiLink"` — represented in the manual as `0x4869` (`Hi`), `0x4c69` (`Li`), `0x6e6b` (`nk`).

**Send data (verbatim from PDF table):**

| Frame header | Intra-frame data length | Command word | Password bytes 1–2 | Password bytes 3–4 | Password bytes 5–6 | Extra bytes in PDF table | End of frame |
|---|---|---|---|---|---|---|---|
| `FD FC FB FA` | `08 00` | `A8 00` | `48 69` | `4c 69` | `6e 6b` | `48 69` | `04 03 02 01` |

Full frame (verbatim bytes from PDF table):

```text
FD FC FB FA 08 00 A8 00 48 69 4c 69 6e 6b 48 69 04 03 02 01
```

**Radar ACK (success):**

| Frame header | Intra-frame data length | Command word | ACK status | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `A8 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 A8 01 00 00 04 03 02 01`

> **Note (channel behavior):** The PDF explicitly states: *"Note: This response only answers to Bluetooth, not to the serial port."*

> **Note (source PDF discrepancy):**
> 1. `Intra-frame data length` is `08 00` (8 bytes = 2-byte command word `A8 00` + 6-byte password), but the example table includes a fourth 2-byte cell (`48 69`, duplicating the first password pair), resulting in 8 password bytes (`10` intra-frame bytes) in the printed row. For the 6-byte `"HiLink"` password matching `08 00`, the 6 ASCII bytes are `48 69 4C 69 6E 6B` (`FD FC FB FA 08 00 A8 00 48 69 4C 69 6E 6B 04 03 02 01`).
> 2. Although the prose says `every 2 bytes in small end order`, the example places `"HiLink"` in standard big-endian ASCII byte order (`48 69` = `"Hi"`, `4C 69` = `"Li"`, `6E 6B` = `"nk"`).

---

#### 2.2.15. Setting Bluetooth password (`0x00A9`)

Sets the password used for Bluetooth control.

- **Command word:** `0x00A9`
- **Command value:** `6 bytes` of password value (`each byte is in small end order` in PDF text; see note below)
- **Return value:** `2-byte` ACK status (`0` success, `1` failure)

**Send data (verbatim from PDF table):**

| Frame header | Intra-frame data length | Command word | Password bytes 1–2 | Password bytes 3–4 | Password bytes 5–6 | Extra bytes in PDF table | End of frame |
|---|---|---|---|---|---|---|---|
| `FD FC FB FA` | `08 00` | `A9 00` | `48 69` | `4c 69` | `6e 6b` | `48 69` | `04 03 02 01` |

Full frame (verbatim bytes from PDF table):

```text
FD FC FB FA 08 00 A9 00 48 69 4c 69 6e 6b 48 69 04 03 02 01
```

**Radar ACK (success):**

| Frame header | Intra-frame data length | Command word | ACK status | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `A9 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 A9 01 00 00 04 03 02 01`

> **Note (source PDF discrepancy):** Just as in [Section 2.2.14](#2214-obtaining-bluetooth-permissions-0x00a8), `Intra-frame data length` is `08 00` (2B command + 6B password), while the printed table duplicates the trailing `48 69` cell (giving 8 password bytes). The prose phrase `"each byte is in small end order"` is also a mistranslation; the example transmits the 6 ASCII bytes of `"HiLink"` (`48 69 4C 69 6E 6B`) in normal order.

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

PDF text below Table 8: *"Factory default value is `0x0001`, which is `0.75m`."* *(See discrepancy note below.)*

**Send data (`0.2m` resolution example):**

| Frame header | Intra-frame data length | Command word | Resolution index | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `AA 00` | `01 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 AA 00 01 00 04 03 02 01`

**Radar ACK (success — verbatim from PDF table):**

| Frame header | Intra-frame data length | Command word *(typo in PDF)* | ACK status | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `A1 01` | `00 00` | `04 03 02 01` |

Full frame (verbatim bytes from PDF table): `FD FC FB FA 04 00 A1 01 00 00 04 03 02 01`

> **Note (source PDF discrepancy):**
> 1. The sentence below Table 8 states `"Factory default value is 0x0001, which is 0.75m"`, which contradicts Table 8 (`0x0000` = `0.75m`, `0x0001` = `0.2m`), [Table 7](#table-7-factory-default-configuration-values) (`0.75m` default), and [Section 2.2.17](#2217-query-distance-resolution-setting-0x00ab) (`01 00` = `0.2m`).
> 2. The Radar ACK table prints `A1 01` (copied from [Section 2.2.9](#229-set-serial-port-baud-rate-0x00a1)) instead of `AA 01` (`0x01AA`).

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

Add the following data after the target basic information data in Table 12 (Chart Index Table 13):

| `...` | Maximum movement distance door `N` | Maximum resting distance door `N` | Movement distance gate `0` energy value | `...` | Movement distance gate `N` energy value | Stationary distance gate `0` energy value | `...` | Stationary distance gate `N` energy value | Retain data, store additional information |
|---|---|---|---|---|---|---|---|---|---|
| `...` | `1 byte` | `1 byte` | `1 byte` | `...` | `1 byte` | `1 byte` | `...` | `1 byte` | `M byte` |

#### Example of reported data

**1. Data reported in normal operating mode:**

| Frame header | Length of data in frame | Intra-frame data | End of frame |
|---|---|---|---|
| `F4 F3 F2 F1` | `0D 00` | `02 AA 02 51 00 00 00 00 3B 00 00 55 00` | `F8 F7 F6 F5` |

Full frame: `F4 F3 F2 F1 0D 00 02 AA 02 51 00 00 00 00 3B 00 00 55 00 F8 F7 F6 F5`

> **Transcriber note (field breakdown):** `02` (basic data) + `AA` (head) + `02` (stationary target) + `51 00` (movement distance = `81 cm`) + `00` (movement energy = `0`) + `00 00` (stationary distance = `0 cm`) + `3B` (stationary energy = `59`) + `00 00` (detection distance = `0 cm`) + `55` (tail) + `00` (calibration). Total intra-frame length = `13` bytes (`0D 00`).

**2. Data reported in engineering mode:**

| Frame header | Length of data in frame | Intra-frame data | End of frame |
|---|---|---|---|
| `F4 F3 F2 F1` | `23 00` | `01 AA 03 1E 00 3C 00 00 39 00 00 08 08 3C 22 05 03 03 04 03 06 05 00 00 39 10 13 06 06 08 04 03 05 55 00` | `F8 F7 F6 F5` |

Full frame:

```text
F4 F3 F2 F1 23 00 01 AA 03 1E 00 3C 00 00 39 00 00 08 08 3C 22 05 03 03 04 03 06 05 00 00 39 10 13 06 06 08 04 03 05 55 00 F8 F7 F6 F5
```

**Example analysis (from page 24 of the PDF):**

- `F4 F3 F2 F1`: Frame Head
- `23 00`: Frame Data Length (`35` bytes)
- `01`: Engineering Mode
- `AA`: Frame data header
- `03`: Target state value (`Campaign & Stationary target`)
- `1E 00`: Moving target distance (`30 cm`)
- `3C`: Moving target energy value (`60`)
- `00 00`: Static target distance (`0 cm`)
- `39`: Static target energy value (`57`)
- `00 00`: Detection distance (`0 cm`)
- `08 08`: Maximum Motion Distance Door (`8`), Maximum Static Distance Door (`8`)
- `3C 22 05 03 03 04 06 05`: Motion distance door energy values (`9` gates) *(see discrepancy note below)*
- `00 00 39 10 13 06 08 04`: Static distance door energy values (`9` gates) *(see discrepancy note below)*
- `60`: Photosensitive *(light-sensing value; see discrepancy note below)*
- `01`: `OUT` status *(see discrepancy note below)*
- `55 00`: Tail verification
- `F8 F7 F6 F5`: End of frame

> **Note (source PDF discrepancy):** Page 23's raw hex frame has `23 00` = `35` intra-frame bytes, containing `9` motion energy bytes (`3C 22 05 03 03 04 03 06 05`), `9` static energy bytes (`00 00 39 10 13 06 06 08 04`), and `2` retained additional bytes (`03 05`) before `55 00`. Page 24's breakdown accidentally omits one byte from each 9-byte gate list (printing 8 bytes each: `03` is missing from the motion list and one `06` from the static list) and lists `60 photosensitive` / `01 out status` instead of the `03` and `05` bytes present in the page 23 frame. Notably, the analysis confirms that the `M = 2` retained bytes in engineering mode represent **photosensitive value (`1 byte`)** and **`OUT` pin status (`1 byte`)**.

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
