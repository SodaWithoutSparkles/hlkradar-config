# HLK-LD2450 Motion Target Detection and Tracking Module — Serial Communication Protocol

- **Manufacturer:** Shenzhen Hi-Link Electronic Co., Ltd.
- **Model:** HLK-LD2450
- **Document Version:** V1.03
- **Revised Date:** 2023-10-17
- **Source:** [LD2450 serial port communication protocol V1.03.pdf](./LD2450%20serial%20port%20communication%20protocol%20V1.03.pdf)
- **Companion Parsing Example:** [2450 serial port parsing code representation.md](./2450%20serial%20port%20parsing%20code%20representation.md) (transcribed from [2450 serial port parsing code representation.pdf](./2450%20serial%20port%20parsing%20code%20representation.pdf))
- **Cross-Checked Against:** ESPHome `ld2450` & `ld24xx` (`esphome/components/ld2450/`, `esphome/components/ld24xx/`, plus shared `0x00A0`–`0x00A5` conventions in `ld2410` and `ld2410s` comparison) and [esp32-radar-tracker](../../references/esp32-radar-tracker/README.md) (`arduino/HLK_LD2450.h`, `circuitpython/ld2450.py`, `docs/index.html`)

---

## Table of Contents

- [1. Communication Interface Introduction](#1-communication-interface-introduction)
  - [1.1. Pin definitions](#11-pin-definitions)
  - [1.2. Use and configuration](#12-use-and-configuration)
    - [1.2.1. Typical application circuit](#121-typical-application-circuit)
    - [1.2.2. Visualization upper tool description](#122-visualization-upper-tool-description)
- [2. Communications Protocol](#2-communications-protocol)
  - [Configuration Command Sequence](#configuration-command-sequence)
  - [Quick Reference (Summary)](#quick-reference-summary)
  - [2.1. Protocol format](#21-protocol-format)
    - [2.1.1. Protocol data format](#211-protocol-data-format)
    - [2.1.2. Command protocol frame format](#212-command-protocol-frame-format)
  - [2.2. Send Command with ACK](#22-send-command-with-ack)
    - [2.2.1. Enable configuration commands (`0x00FF`)](#221-enable-configuration-commands-0x00ff)
    - [2.2.2. End configuration commands (`0x00FE`)](#222-end-configuration-commands-0x00fe)
    - [2.2.3. Single target tracking (`0x0080`)](#223-single-target-tracking-0x0080)
    - [2.2.4. Multi target tracking (`0x0090`)](#224-multi-target-tracking-0x0090)
    - [2.2.5. Query target tracking mode (`0x0091`)](#225-query-target-tracking-mode-0x0091)
    - [2.2.6. Read firmware version command (`0x00A0`)](#226-read-firmware-version-command-0x00a0)
    - [2.2.7. Setting the serial port baud rate (`0x00A1`)](#227-setting-the-serial-port-baud-rate-0x00a1)
    - [2.2.8. Restore factory setting (`0x00A2`)](#228-restore-factory-setting-0x00a2)
    - [2.2.9. Restart module (`0x00A3`)](#229-restart-module-0x00a3)
    - [2.2.10. Bluetooth setup (`0x00A4`)](#2210-bluetooth-setup-0x00a4)
    - [2.2.11. Get mac address (`0x00A5`)](#2211-get-mac-address-0x00a5)
    - [2.2.12. Query the current zone filtering configuration (`0x00C1`)](#2212-query-the-current-zone-filtering-configuration-0x00c1)
    - [2.2.13. Setting up regional filtering configurations (`0x00C2`)](#2213-setting-up-regional-filtering-configurations-0x00c2)
  - [2.3. Radar data output protocol](#23-radar-data-output-protocol)
  - [2.4. Radar command configuration method](#24-radar-command-configuration-method)
  - [Implementation Cross-Check (ESPHome & esp32-radar-tracker)](#implementation-cross-check-esphome--esp32-radar-tracker)
- [3. Revision History](#3-revision-history)
- [4. Technical Support and Contact](#4-technical-support-and-contact)

---

## 1. Communication Interface Introduction

### 1.1. Pin definitions

**Figure 1 Module Pin Definition Diagram** *(back-of-PCB illustration in source PDF)*:

- **Left 4-pin connector (top-to-bottom):** `5V`, `Rx`, `Tx`, `GND`
- **Right breakout pads (top-to-bottom callouts):** `5V`, `Rx`, `Tx`, `GND` *(alongside bottom-edge PCB test-pad silkscreen `GND`, `PA9`, `RX`, `TX`, `DP`, `DM`)*

#### Table 1: Pin Definition

| Pin | Function |
|---|---|
| `5V` | Power supply input 5V |
| `GND` | Power ground |
| `Tx` | Serial port Tx pin |
| `Rx` | Serial port Rx pin |

---

### 1.2. Use and configuration

#### 1.2.1. Typical application circuit

The LD2450 module outputs detection results directly through the serial port in accordance with the prescribed protocol. The serial port output data contains up to three targets' position, speed, and related information, allowing flexible integration across application scenarios.

- **Supply voltage:** `5V`
- **Power supply capacity:** Required to be greater than `200mA`
- **IO output level:** `3.3 V`
- **Default serial baud rate:** `256000`, `1` stop bit, no parity bit *(8 data bits standard)*

#### 1.2.2. Visualization upper tool description

Hi-Link provides the LD2450 upper computer visualization demonstration software (`ICLM_MTT.exe`), which allows users to view target positioning and tracking in real time.

**How to use the upper tool:**

1. Use a USB-to-Serial adapter to connect the module serial port correctly (refer to [Table 1](#table-1-pin-definition) for the module pin description).
2. Open the `ICLM_MTT.exe` PC tool software and click the **Detect Device** (`检测设备`) button. The PC software automatically searches for the LD2410 module through the serial port; after the module is detected, a confirmation prompt appears (`检测到串口设备`).
   > **Note (source PDF discrepancy):** Step 2 on page 5 of the source PDF literally reads *"automatically searches for the LD2410 module"*, which is a typographical carryover from LD2410 documentation; the software and screenshots are for the **LD2450**.
3. Click the **Start** (`开始`) button. The upper computer software receives the detection data reported by the LD2450 module and displays it in real time.

The display includes the real-time positions of up to three targets on a sector map, with **distance** (m), **angle** (°), and **speed** (m/s) shown for each target (`目标 1 信息`, `目标 2 信息`, `目标 3 信息`).

---

## 2. Communications Protocol

This communication protocol is mainly for users who need to do secondary development away from the visualization tool. The LD2450 communicates with the outside world through a serial port (**TTL level**, 3.3V IO). Radar data output and parameter configuration commands are carried out under this protocol.

- **Default baud rate:** `256000`
- **Framing:** `1` stop bit, no parity bit *(8 data bits)*
- **Byte order:** Little-endian (`"little-end format"` in the manual)
- **Data representation:** All frame bytes in the tables below are hexadecimal.

### Configuration Command Sequence

> **Transcriber note:** Summarized from [Section 2.2.1](#221-enable-configuration-commands-0x00ff), [Section 2.2.2](#222-end-configuration-commands-0x00fe), and [Section 2.4](#24-radar-command-configuration-method).

1. **Enter command mode** — Send [Enable configuration commands (`0x00FF`)](#221-enable-configuration-commands-0x00ff). Any other command issued to the radar must be sent after this command; otherwise it is invalid.
2. **Send configuration/query commands** — Execute one or more commands within the configuration window and verify each command's ACK.
3. **Exit command mode** — Send [End configuration commands (`0x00FE`)](#222-end-configuration-commands-0x00fe) to restore normal radar working mode.

### Quick Reference (Summary)

> **Transcriber note:** This summary section aggregates framing constants, command words, target data encoding, and BLE details documented across Section 2 for quick implementation reference.

#### Frame Delimiters

| Frame Category | Header | End of Frame | Length / Payload Structure |
|---|---|---|---|
| Command / ACK frames | `FD FC FB FA` | `04 03 02 01` | 2-byte little-endian `In-frame data length` (bytes between length field and end of frame) |
| Radar target data output frame | `AA FF 03 00` | `55 CC` | Fixed 24-byte `In-frame data` (3 targets × 8 bytes each); total frame = 30 bytes, 10 fps |

#### Command Word Summary

| Command Word (16-bit) | Wire Bytes (LE) | ACK Word (LE) | Description | Persistence / Effect Timing | Section |
|---|---|---|---|---|---|
| `0x0080` | `80 00` | `80 01` | Set single-target tracking mode | Effective immediately without reboot (ESPHome); power-off persistence not specified in PDF | [2.2.3](#223-single-target-tracking-0x0080) |
| `0x0090` | `90 00` | `90 01` | Set multi-target tracking mode *(default)* | Effective immediately without reboot (ESPHome); power-off persistence not specified in PDF | [2.2.4](#224-multi-target-tracking-0x0090) |
| `0x0091` | `91 00` | `91 01` | Query target tracking mode | Read-only | [2.2.5](#225-query-target-tracking-mode-0x0091) |
| `0x00A0` | `A0 00` | `A0 01` | Read firmware version | Read-only | [2.2.6](#226-read-firmware-version-command-0x00a0) |
| `0x00A1` | `A1 00` | `A1 01` | Set serial port baud rate *(default index `0x0007` = `256000`)* | Saved across power-off; effective after restart | [2.2.7](#227-setting-the-serial-port-baud-rate-0x00a1) |
| `0x00A2` | `A2 00` | `A2 01` | Restore factory settings | Effective after reboot | [2.2.8](#228-restore-factory-setting-0x00a2) |
| `0x00A3` | `A3 00` | `A3 01` | Restart module | Automatic reboot after ACK is sent | [2.2.9](#229-restart-module-0x00a3) |
| `0x00A4` | `A4 00` | `A4 01` | Bluetooth setup (on/off) | Saved across power-off; effective after restart | [2.2.10](#2210-bluetooth-setup-0x00a4) |
| `0x00A5` | `A5 00` | `A5 01` | Get MAC address | Read-only | [2.2.11](#2211-get-mac-address-0x00a5) |
| `0x00C1` | `C1 00` | `C1 01` | Query current zone filtering configuration | Read-only | [2.2.12](#2212-query-the-current-zone-filtering-configuration-0x00c1) |
| `0x00C2` | `C2 00` | `C2 01` | Set regional filtering configuration | Saved across power-off; effective immediately | [2.2.13](#2213-setting-up-regional-filtering-configurations-0x00c2) |
| `0x00FE` | `FE 00` | `FE 01` | End configuration mode | Immediate | [2.2.2](#222-end-configuration-commands-0x00fe) |
| `0x00FF` | `FF 00` | `FF 01` | Enable configuration mode | Immediate | [2.2.1](#221-enable-configuration-commands-0x00ff) |

#### Built-in BLE Capabilities Summary

> **Transcriber note:** Summary of Bluetooth/BLE details present in V1.03 of the manual, updated with ESPHome (`ld2450`, `ld2410`, `ld24xx`) findings:
>
> - **Default state:** Bluetooth is **Turn on** at the factory ([Table 7](#table-7-factory-default-configuration-values)).
> - **Enable/Disable:** Controlled over UART via [Bluetooth setup (`0x00A4`)](#2210-bluetooth-setup-0x00a4); persisted across power cycles and applied after module restart (`0x00A3`). Confirmed by ESPHome to use little-endian `0x0001` (`01 00` on wire) for ON and `0x0000` (`00 00` on wire) for OFF (clearing up the PDF prose `0x0100` typo).
> - **MAC query & disabled sentinel:** Module MAC address is queried over UART via [Get mac address (`0x00A5`)](#2211-get-mac-address-0x00a5), returning a 6-byte big-endian MAC address (`0A 00` length; clearing up the PDF prose `1 + 3` bytes typo). Per ESPHome (`ld24xx::NO_MAC`), when Bluetooth is disabled the module returns ACK status `00 00` with the sentinel MAC `08 05 04 03 02 01`. Radar Bluetooth MACs may also have the multicast bit set.
> - **No BLE password/auth commands in V1.03:** Unlike LD2410 (`0x00A8` permission / `0x00A9` password), LD2450 V1.03 and ESPHome `ld2450` document only `0x00A4` and `0x00A5`.
> - **Scope gap in source PDF:** `LD2450 serial port communication protocol V1.03.pdf` does **not** document BLE GATT service/characteristic UUIDs, BLE advertising payload/name format, or over-the-air BLE configuration/notification framing.

---

### 2.1. Protocol format

#### 2.1.1. Protocol data format

The LD2450's serial data communication uses the **little-endian** format (`"little-end format"`), and all data in the following tables are in hexadecimal.

#### 2.1.2. Command protocol frame format

The protocol-defined radar configuration commands and ACK command formats are shown in Tables 2 through 5 below.

> **Note (source PDF discrepancy):** The introductory sentence in the source PDF refers to *"Tables 1 through 4"*, whereas the tables immediately below are numbered **Table 2 through Table 5** (Table 1 is the Pin Definition table in [Section 1.1](#11-pin-definitions)).

##### Table 2: Send command protocol frame format

| Header | In-frame data length | In-frame data | End of frame |
|---|---|---|---|
| `FD FC FB FA` | 2 bytes | See [Table 3](#table-3-transmit-in-frame-data-format) | `04 03 02 01` |

##### Table 3: Transmit in-frame data format

| Command word (2 bytes) | Command value (N bytes) |
|---|---|

##### Table 4: ACK command protocol frame format

| Header | In-frame data length | In-frame data | End of frame |
|---|---|---|---|
| `FD FC FB FA` | 2 bytes | See [Table 5](#table-5-ack-intra-frame-data-format) | `04 03 02 01` |

##### Table 5: ACK intra-frame data format

| Send Command Word \| `0x0100` (2 bytes) | Return value (N bytes) |
|---|---|

---

### 2.2. Send Command with ACK

All command and ACK frames follow:

```text
[Header: FD FC FB FA] [In-frame data length: 2B LE] [In-frame data...] [End of frame: 04 03 02 01]
```

- ACK command word: `Send Command Word | 0x0100` (e.g., `FF 00` request -> `FF 01` ACK; ESPHome checks byte index 7 == `0x01`).
- ACK status values: `00 00` (`0`) = success, `01 00` (`1`) = failure (ESPHome checks `frame[8] || frame[9]`).

---

#### 2.2.1. Enable configuration commands (`0x00FF`)

Any other commands issued to the radar must be issued after this command, or they are invalid.

- **Command word:** `0x00FF`
- **Command value:** `0x0001`
- **Return value:** `2 bytes ACK status (0 success, 1 failure)` + `2 bytes protocol version (0x0001)` + `2 bytes buffer size (0x0040)`

**Send data:**

| Header | In-frame data length | Command word | Command value | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `FF 00` | `01 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 FF 00 01 00 04 03 02 01`

**Radar ACK (success):**

| Header | In-frame data length | Command ACK | ACK status | Protocol version | Buffer size | End of frame |
|---|---|---|---|---|---|---|
| `FD FC FB FA` | `08 00` | `FF 01` | `00 00` | `01 00` | `40 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 08 00 FF 01 00 00 01 00 40 00 04 03 02 01`

> **Transcriber note:** `40 00` (little-endian `0x0040`) equals a 64-byte command buffer size.

---

#### 2.2.2. End configuration commands (`0x00FE`)

End Configuration command: the radar restores normal working mode after execution. If you need to issue other commands again, you must send the enable configuration command first.

- **Command word:** `0x00FE`
- **Command value:** none
- **Return value:** `2 byte ACK status (0 success, 1 failure)`

**Send data:**

| Header | In-frame data length | Command word | End of frame |
|---|---|---|---|
| `FD FC FB FA` | `02 00` | `FE 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 02 00 FE 00 04 03 02 01`

**Radar ACK (success):**

| Header | In-frame data length | Command ACK | ACK status | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `FE 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 FE 01 00 00 04 03 02 01`

---

#### 2.2.3. Single target tracking (`0x0080`)

Set the radar to single-target tracking mode.

- **Command word:** `0x0080`
- **Command value:** none
- **Return value:** `2 byte ACK status (0 success, 1 failure)`

**Send data:**

| Header | In-frame data length | Command word | End of frame |
|---|---|---|---|
| `FD FC FB FA` | `02 00` | `80 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 02 00 80 00 04 03 02 01`

**Radar ACK (success):**

| Header | In-frame data length | Command ACK | ACK status | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `80 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 80 01 00 00 04 03 02 01`

---

#### 2.2.4. Multi target tracking (`0x0090`)

Set the radar to multi-target tracking mode.

- **Command word:** `0x0090`
- **Command value:** none
- **Return value:** `2 byte ACK status (0 success, 1 failure)`

**Send data:**

| Header | In-frame data length | Command word | End of frame |
|---|---|---|---|
| `FD FC FB FA` | `02 00` | `90 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 02 00 90 00 04 03 02 01`

**Radar ACK (success):**

| Header | In-frame data length | Command ACK | ACK status | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `90 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 90 01 00 00 04 03 02 01`

---

#### 2.2.5. Query target tracking mode (`0x0091`)

Queries the current target tracking mode of the module; the default value is multi-target tracking.

- **Command word:** `0x0091`
- **Command value:** none
- **Return value:** `2 bytes ACK status (0 success, 1 failure)` + `2 bytes tracking mode value` (`0x0001` single target tracking, `0x0002` multi-target tracking)

**Send data:**

| Header | In-frame data length | Command word | End of frame |
|---|---|---|---|
| `FD FC FB FA` | `02 00` | `91 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 02 00 91 00 04 03 02 01`

**Radar ACK (success — single-target tracking mode):**

| Header | In-frame data length | Command ACK | ACK status | Tracking mode | End of frame |
|---|---|---|---|---|---|
| `FD FC FB FA` | `06 00` | `91 01` | `00 00` | `01 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 06 00 91 01 00 00 01 00 04 03 02 01`

The return value `0x0001` means that it is currently in single-target tracking mode.

**Radar ACK (success — multi-target tracking mode):**

| Header | In-frame data length | Command ACK | ACK status | Tracking mode | End of frame |
|---|---|---|---|---|---|
| `FD FC FB FA` | `06 00` | `91 01` | `00 00` | `02 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 06 00 91 01 00 00 02 00 04 03 02 01`

The return value `0x0002` means that it is currently in multi-target tracking mode.

---

#### 2.2.6. Read firmware version command (`0x00A0`)

This command reads the radar firmware version information.

- **Command word:** `0x00A0`
- **Command value:** none
- **Return value:** `2 bytes ACK status (0 success, 1 failure)` + `2 bytes firmware type (0x0000)` + `2 bytes major version number` + `4 bytes minor version number`

**Send data:**

| Header | In-frame data length | Command word | End of frame |
|---|---|---|---|
| `FD FC FB FA` | `02 00` | `A0 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 02 00 A0 00 04 03 02 01`

**Radar ACK (success):**

| Header | In-frame data length | Command ACK | ACK status | Firmware type | Major version | Minor version | End of frame |
|---|---|---|---|---|---|---|---|
| `FD FC FB FA` | `0C 00` | `A0 01` | `00 00` | `00 00` | `02 01` | `16 24 06 22` | `04 03 02 01` |

Full frame: `FD FC FB FA 0C 00 A0 01 00 00 00 00 02 01 16 24 06 22 04 03 02 01`

The corresponding version number is `V1.02.22062416`.

> **Transcriber note & ESPHome cross-check (`ld24xx::format_version_str`):**
> - In the ACK example, bytes `10..11` (`00 00`) hold the firmware type (`0x0000` on LD2450 vs. `0x0001` on LD2410), and bytes `12..17` (`02 01 16 24 06 22`) hold the 6-byte version payload.
> - ESPHome (`ld2450.cpp` & `ld2410.cpp`, via `ld24xx::format_version_str`) skips the 2-byte firmware type and formats `version[0..5]` as `"%u.%02X.%02X%02X%02X%02X"` using `(version[1], version[0], version[5], version[4], version[3], version[2])`. Thus `02 01 16 24 06 22` formats as **`"1.02.22062416"`** (without the PDF's `"V"` prefix).
> - Notice that `version[0]` (minor byte) and `version[2..5]` (build/date bytes, little-endian reversed) are decoded as 2-digit BCD/hex pairs (`%02X`), while `version[1]` (major byte) is decimal (`%u`). By contrast, ESPHome's `ld2410s` uses command `0x0000` with a 4-byte device type and three 16-bit LE decimal words (`"%u.%u.%u"`).

---

#### 2.2.7. Setting the serial port baud rate (`0x00A1`)

This command sets the serial port baud rate of the module. The configured value is **not lost when power down**, and **takes effect after restarting the module**.

- **Command word:** `0x00A1`
- **Command value:** `2-byte baud rate selection index`
- **Return value:** `2 bytes ACK status (0 success, 1 failure)`

##### Table 6: Serial baud rate selection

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

The factory default value is `0x0007`, which is `256000`.

**Send data (Example: `0x0007` = `256000`):**

| Header | In-frame data length | Command word | Baud rate index | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `A1 00` | `07 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 A1 00 07 00 04 03 02 01`

**Radar ACK (success):**

| Header | In-frame data length | Command ACK | ACK status | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `A1 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 A1 01 00 00 04 03 02 01`

> **Implementation note (ESPHome `ld2450.cpp`):** Confirms all 8 indices (`0x0001`–`0x0008`), delays `200 ms` after sending `0x00A1`, and then sends `0x00A3` to restart the module. Because the LD2450 protocol has no baud-rate query command, ESPHome reports the host UART's configured baud rate rather than querying the module.

---

#### 2.2.8. Restore factory setting (`0x00A2`)

This command restores all configuration values to factory default values (*"unfactory values"* in the source PDF), and the configuration values **take effect after rebooting the module**.

- **Command word:** `0x00A2`
- **Command value:** none
- **Return value:** `2 byte ACK status (0 success, 1 failure)`

**Send data:**

| Header | In-frame data length | Command word | End of frame |
|---|---|---|---|
| `FD FC FB FA` | `02 00` | `A2 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 02 00 A2 00 04 03 02 01`

**Radar ACK (success):**

| Header | In-frame data length | Command ACK | ACK status | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `A2 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 A2 01 00 00 04 03 02 01`

The factory default configuration values are as follows:

##### Table 7: Factory default configuration values

| Configuration item | Default value |
|---|---|
| Serial port baud rate | `256000` |
| Bluetooth switch | `Turn on` |
| Tracking mode | `Multi-target tracking` |
| Area filtering function | `Turn off` |

---

#### 2.2.9. Restart module (`0x00A3`)

When the module receives this command, it sends the ACK response and **automatically reboots after the answer is sent**.

- **Command word:** `0x00A3`
- **Command value:** none
- **Return value:** `2 bytes ACK status (0 success, 1 failure)`

**Send data:**

| Header | In-frame data length | Command word | End of frame |
|---|---|---|---|
| `FD FC FB FA` | `02 00` | `A3 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 02 00 A3 00 04 03 02 01`

**Radar ACK (success):**

| Header | In-frame data length | Command ACK | ACK status | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `A3 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 A3 01 00 00 04 03 02 01`

> **Implementation note (ESPHome `ld2450.h` / `ld2450.cpp`):** Notes that a module restart takes approximately `2.3 s`; after sending `0x00A3`, ESPHome opens a `5 s` link-grace window (`LINK_GRACE_MS = 5000`, capped at `15 s`) and waits `1500 ms` (`1000 ms` in `ld2410`) before re-querying module configuration.

---

#### 2.2.10. Bluetooth setup (`0x00A4`)

This command is used to control Bluetooth on or off. The Bluetooth function of the module is **on by default**. The configured value is **not lost when power down**, and **takes effect after restarting the module**.

- **Command word:** `0x00A4`
- **Command value:** `0x0001` (`01 00` LE) turn on Bluetooth; `0x0000` (`00 00` LE) turn off Bluetooth *(cleared up from PDF prose `0x0100`; see discrepancy note below)*
- **Return value:** `2-byte ACK status (0 success, 1 failure)`

**Send data (Turn on Bluetooth — `0x0001` LE):**

| Header | In-frame data length | Command word | Command value | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `A4 00` | `01 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 A4 00 01 00 04 03 02 01`

**Send data (Turn off Bluetooth — `0x0000` LE):**

| Header | In-frame data length | Command word | Command value | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `A4 00` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 A4 00 00 00 04 03 02 01`

> **Cleared-up discrepancy (Source PDF vs. Wire / ESPHome):**
> - **Original PDF text:** Literally states `Command value: 0x0100 turn on bluetooth 0x0000 turn off bluetooth`, while the Send data table right below puts `01 00` on the wire with the caption *"Indicates Bluetooth is turned on."*
> - **Resolved behavior:** Under the little-endian protocol ([Section 2.1.1](#211-protocol-data-format)), wire bytes `01 00` represent `0x0001` (not `0x0100`, which would be `00 01`). Both ESPHome (`ld2450.cpp` and `ld2410.cpp`, sending `{enable ? 0x01 : 0x00, 0x00}`) and `ld2410-configurator` (`encode.ts`) confirm **`01 00` (`0x0001`) turns Bluetooth on** and **`00 00` (`0x0000`) turns Bluetooth off**. ESPHome waits `200 ms` after `0x00A4` and then restarts the module (`0x00A3`) and re-queries `0x00A5` to confirm the new Bluetooth state.

**Radar ACK (success):**

| Header | In-frame data length | Command ACK | ACK status | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `A4 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 A4 01 00 00 04 03 02 01`

---

#### 2.2.11. Get mac address (`0x00A5`)

This command is used to query the MAC address.

- **Command word:** `0x00A5`
- **Command value:** `0x0001` (`01 00` LE)
- **Return value:** `2 bytes` ACK status (`0` success, `1` failure) + `6 bytes` MAC address (big-endian; sentinel `08 05 04 03 02 01` when Bluetooth is disabled) *(cleared up from PDF prose; see discrepancy & implementation notes below)*

**Send data:**

| Header | In-frame data length | Command word | Command value | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `A5 00` | `01 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 A5 00 01 00 04 03 02 01`

**Radar ACK (success — Bluetooth enabled):**

| Header | In-frame data length | Command ACK | ACK status | MAC byte 0–1 | MAC byte 2–3 | MAC byte 4–5 | End of frame |
|---|---|---|---|---|---|---|---|
| `FD FC FB FA` | `0A 00` | `A5 01` | `00 00` | `8F 27` | `2E B8` | `0F 65` | `04 03 02 01` |

Full frame: `FD FC FB FA 0A 00 A5 01 00 00 8F 27 2E B8 0F 65 04 03 02 01`

The queried MAC address is: `8F 27 2E B8 0F 65`.

**Radar ACK (success — Bluetooth disabled, ESPHome `ld24xx::NO_MAC` sentinel):**

```text
FD FC FB FA 0A 00 A5 01 00 00 08 05 04 03 02 01 04 03 02 01
```

> **Cleared-up discrepancy & BLE state detection (Source PDF vs. ESPHome):**
> - **Original PDF text:** Return-value prose literally states `1 byte fixed type (0x00) + 3 bytes MAC address (big end sequence)` (which would total 8 intra-frame bytes `08 00`), whereas the PDF's own ACK example has `In-frame data length` = `0A 00` (10 bytes: `A5 01` + `00 00` + **6 bytes** `8F 27 2E B8 0F 65`) with no `0x00` fixed type byte.
> - **Resolved format:** ESPHome (`ld2450.cpp` & `ld2410.cpp`, checking `len >= 20` and reading `&frame[10]`) and `ld2410-configurator` (`decode.ts`) confirm all **6 bytes** at payload offset `10..15` are the big-endian 48-bit MAC address.
> - **Disabled-Bluetooth sentinel (`ld24xx::NO_MAC`):** Because the protocol has no dedicated "query Bluetooth status" command, ESPHome uses `0x00A5` to infer whether Bluetooth is enabled. When Bluetooth is turned off, the radar still returns ACK status `00 00` with the dummy MAC `08 05 04 03 02 01`; `ld24xx::store_mac()` treats this sentinel as Bluetooth OFF and clears the MAC to `"unknown"`.
> - **Multicast bit note:** `ld24xx::format_mac_str()` notes that radar Bluetooth MACs may have the multicast bit set (so standard MAC validators rejecting multicast addresses fail); only all-`00` and all-`FF` are treated as invalid/unknown.

---

#### 2.2.12. Query the current zone filtering configuration (`0x00C1`)

This command queries the current zone filtering configuration of the module.

- **Command word:** `0x00C1`
- **Command value:** none
- **Return value:** `2 bytes ACK status (0 success, 1 failure)` + `2 bytes area filter type` + `24 bytes area coordinate configuration`

##### Table 8: Regional filtering configuration value format

| Type of regional filtering | Regional 1-coordinate setting | Regional 2-coordinate setting | Regional 3-coordinate setting |
|---|---|---|---|
| `signed int16` type:<br>`0`: Disable region filtering<br>`1`: Detect only the set region<br>`2`: Do not detect the set area | Setting the coordinate values of the diagonal two vertices of the rectangular region.<br>Each vertex is represented by X and Y coordinates, respectively, and the format of the coordinate values is of type `signed int 16` in `mm`.<br>All coordinate values of `0` means this area is not used. | The format of the setting value is the same as the format of the area 1 setting. | The format of the setting value is the same as the format of the area 1 setting. |

> **Transcriber note & ESPHome cross-check (zone coordinate encoding, bounds & vertex ordering):**
> - **Wire encoding:** Each region uses **8 bytes** (4 × `int16` little-endian): `[X1: 2B LE] [Y1: 2B LE] [X2: 2B LE] [Y2: 2B LE]`. Three regions occupy 3 × 8 = 24 bytes. Unlike the target report output in [Section 2.3](#23-radar-data-output-protocol) (which uses sign-magnitude encoding), ESPHome (`put_le16` on write, `encode_value_le<int16_t>` on read in `ld2450.cpp`) confirms Table 8 uses **standard two's complement `signed int16`** (for example, `-1000` is `18 FC`, i.e., `0xFC18`), and expects a `40`-byte `0x00C1` ACK (`ZONE_ACK_FRAME_SIZE = 40`).
> - **Coordinate bounds in ESPHome:** `number.py` and `polygon.h` constrain zone coordinates to `X ∈ [-4860, 4860]` mm and `Y ∈ [0, 7560]` mm.
> - **Differing vertex-ordering assumption:** The PDF states *"two diagonal vertices"* and its own example puts `X1 = +1000 > X2 = -1000`. ESPHome transmits and parses `(x1, y1, x2, y2)` verbatim over UART without normalizing `min`/`max`, **but** ESPHome's host-side target counter (`count_targets_in_zone_()`) evaluates `target.x > zone.x1 && target.x < zone.x2 && target.y > zone.y1 && target.y < zone.y2` (strict `<`/`>`, no min/max swap, evaluated regardless of `zone_type_`). When using ESPHome's per-zone count sensors, supply normalized corners with `x1 < x2` and `y1 < y2`.

**Send data:**

| Header | In-frame data length | Command word | End of frame |
|---|---|---|---|
| `FD FC FB FA` | `02 00` | `C1 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 02 00 C1 00 04 03 02 01`

**Radar ACK (success):**

| Field | Hex Bytes | Decoded Value |
|---|---|---|
| Header | `FD FC FB FA` | — |
| In-frame data length | `1E 00` | 30 bytes |
| Command ACK | `C1 01` | `0x01C1` |
| ACK status | `00 00` | `0` (success) |
| Type of regional filtering | `01 00` | `1` (Detect only the set region) |
| Regional 1 coordinates | `E8 03 E8 03 18 FC 88 13` | Vertex 1: `(1000, 1000)` mm; Vertex 2: `(-1000, 5000)` mm |
| Regional 2 coordinates | `00 00 00 00 00 00 00 00` | `(0, 0)`, `(0, 0)` (unused) |
| Regional 3 coordinates | `00 00 00 00 00 00 00 00` | `(0, 0)`, `(0, 0)` (unused) |
| End of frame | `04 03 02 01` | — |

Full frame:

```text
FD FC FB FA 1E 00 C1 01 00 00 01 00 E8 03 E8 03 18 FC 88 13 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 04 03 02 01
```

This represents the configuration: **only detect targets** in the rectangular area delineated by two diagonal vertices with coordinates `(1000, 1000)` and `(-1000, 5000)`, corresponding to the red box area in **Figure 3** (`Illustration of the effect of zone filtering configuration`, which plots a red rectangle spanning top-left `(1000,1000)` to top-right `(-1000,1000)` down to bottom-left `(1000,5000)` and bottom-right `(-1000,5000)` on the sector grid).

> **Note (source PDF numbering):** The PDF skips `Figure 2` and labels both the zone filtering illustration on page 11 and the command flow diagram on page 13 as `Figure 3`.

---

#### 2.2.13. Setting up regional filtering configurations (`0x00C2`)

This command sets the region filtering configuration of the module. The configuration value is **not lost when power down**, and it **takes effect immediately after setup**.

- **Command word:** `0x00C2`
- **Command value:** `26 bytes` of region filtering configuration value (see [Table 8](#table-8-regional-filtering-configuration-value-format): 2 bytes filter type + 24 bytes coordinates for regions 1–3)
- **Return value:** `2-byte ACK status (0 success, 1 failure)`

**Send data (Example: Do not detect targets in `(1000, 1000)` to `(-1000, 5000)`):**

| Field | Hex Bytes | Meaning |
|---|---|---|
| Header | `FD FC FB FA` | — |
| In-frame data length | `1C 00` | 28 bytes |
| Command word | `C2 00` | `0x00C2` |
| Type of regional filtering | `02 00` | `2` (Do not detect the set area) |
| Regional 1 coordinates | `E8 03 E8 03 18 FC 88 13` | Vertex 1: `(1000, 1000)` mm; Vertex 2: `(-1000, 5000)` mm |
| Regional 2 coordinates | `00 00 00 00 00 00 00 00` | `(0, 0)`, `(0, 0)` (unused) |
| Regional 3 coordinates | `00 00 00 00 00 00 00 00` | `(0, 0)`, `(0, 0)` (unused) |
| End of frame | `04 03 02 01` | — |

Full frame:

```text
FD FC FB FA 1C 00 C2 00 02 00 E8 03 E8 03 18 FC 88 13 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 04 03 02 01
```

Represents the setting of **not detecting targets** in the rectangular area delimited by the coordinates of the two diagonal vertices `(1000, 1000)` and `(-1000, 5000)`.

**Radar ACK (success):**

| Header | In-frame data length | Command ACK | ACK status | End of frame |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `C2 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 C2 01 00 00 04 03 02 01`

> **Implementation note (ESPHome `ld2450.cpp`):** Upon receiving the `0x00C2` ACK, ESPHome immediately calls `query_zone_info()` (`0x00C1`) to read back and publish the stored zone configuration. ESPHome enum names for Table 8's filter types `0`/`1`/`2` are `ZONE_DISABLED` (`"Disabled"`), `ZONE_DETECTION` (`"Detection"` / `"Area detection"`), and `ZONE_FILTER` (`"Filter"` / `"Area filter"`).

---

### 2.3. Radar data output protocol

The LD2450 module communicates with the outside world through the serial port and outputs information about detected targets, including the X-coordinate, Y-coordinate, velocity, and distance resolution of each target.

- **Default serial configuration:** `256000` baud, `1` stop bit, no parity bit
- **Report rate:** `10` frames per second
- **Total frame size:** `30` bytes (4-byte header + 3 × 8-byte target blocks + 2-byte end of frame)

##### Table 9: Reported data frame format

| Header | In-frame data | End of frame |
|---|---|---|
| `AA FF 03 00` | Goal 1 information (8 bytes) \| Goal 2 information (8 bytes) \| Goal 3 information (8 bytes) | `55 CC` |

The specific fields contained in each 8-byte target block are shown in Table 10:

##### Table 10: In-frame data format

| Target X coordinate (2 bytes) | Target Y coordinate (2 bytes) | Target speed (2 bytes) | Distance resolution (2 bytes) |
|---|---|---|---|
| `signed int 16` type; highest bit `1` corresponds to positive coordinates, `0` corresponds to negative coordinates; unit: `mm` | `signed int 16` type; highest bit `1` corresponds to positive coordinates, `0` corresponds to negative coordinates; unit: `mm` | `signed int 16` type; highest bit `1` corresponds to positive speed, `0` corresponds to negative speed, and the other 15 bits correspond to the speed in `cm/s` | `uint16` type; individual distance gate size in `mm` |

> **Transcriber note & cross-check (target coordinate, speed & derived field decoding):**
> - **Sign-magnitude encoding (not two's complement):** Although Table 10 calls X, Y, and speed `"signed int 16 type"`, the worked example below, [2450 serial port parsing code representation.md](./2450%20serial%20port%20parsing%20code%20representation.md), ESPHome (`decode_coordinate` / `decode_speed` in `ld2450.cpp`), and `esp32-radar-tracker` (`decodeSigned16` in `HLK_LD2450.h`, `decode_signed16` in `ld2450.py`, `docs/index.html`) all confirm **16-bit sign-magnitude encoding**:
>   - Let `raw = byte0 + (byte1 << 8)` (16-bit unsigned little-endian).
>   - **If bit 15 is `1`** (`raw & 0x8000` is non-zero): value is **positive**, equal to `+(raw - 0x8000)` (i.e., `raw & 0x7FFF`).
>   - **If bit 15 is `0`** (`raw & 0x8000 == 0`): value is **negative**, equal to `0 - raw` = `-raw` (and `0` when `raw == 0`).
> - **`0x0000` vs. `0x8000` zero & empty-slot handling:** Both `0x0000` (`-0`) and `0x8000` (`+0`) decode to `0` in ESPHome and `esp32-radar-tracker`. Unoccupied target slots are all `00` bytes; `esp32-radar-tracker` checks `x == 0 && y == 0`, while ESPHome checks `td == 0` where `td = (uint16_t) sqrtf(x^2 + y^2)` (and `x == 0 && y == 0` for `target_xy` / polygon zones). Note that `esp32-radar-tracker` unit-test builders encode `0` in an active target as `0x8000` and empty slots as `0x0000`.
> - **Speed units & direction sign:** Raw speed on the wire is in `cm/s` (kept in `cm/s` by `esp32-radar-tracker`; multiplied by `10` to **`mm/s`** by ESPHome `decode_speed()`). Both ESPHome and `esp32-radar-tracker` interpret negative speed (`< 0`, bit 15 = `0`) as **approaching** and positive speed (`> 0`, bit 15 = `1`) as **moving away / receding**, with `0` as **stationary** (`esp32-radar-tracker`'s Web Serial scope applies a `±5 cm/s` deadband for `STATIC`).
> - **Derived distance & azimuth angle sign difference:**
>   - **Distance:** ESPHome computes `(uint16_t) sqrtf(x^2 + y^2)` in **`mm`**; `esp32-radar-tracker` computes `sqrtf(x^2 + y^2) / 1000.0` in **`m`**.
>   - **Azimuth angle sign differs:** **ESPHome** computes `atan2f(-x, y) * 180 / π` (`+X` -> negative angle, `-X` -> positive angle, consistent with Figure 3's `+X` left / `-X` right plot), whereas **`esp32-radar-tracker`** computes `atan2f(+x, y) * 180 / π` (`-X` -> negative angle, `+X` -> positive angle, matching standard `+X` right screen coordinates).

#### Example of data

```text
AA FF 03 00 0E 03 B1 86 10 00 40 01 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 55 CC
```

| Frame Segment | Hex Bytes | Notes |
|---|---|---|
| Header | `AA FF 03 00` | Fixed 4-byte report header |
| Target 1 (blue in PDF) | `0E 03 B1 86 10 00 40 01` | Tracked target |
| Target 2 (red in PDF) | `00 00 00 00 00 00 00 00` | No target (all `0x00`) |
| Target 3 (black in PDF) | `00 00 00 00 00 00 00 00` | No target (all `0x00`) |
| End of frame | `55 CC` | Fixed 2-byte report footer |

This dataset indicates that the radar is currently tracking **Target 1**, while **Target 2** and **Target 3** do not exist (their 8-byte data segments are `0x00`).

Converting Target 1's bytes (`0E 03 B1 86 10 00 40 01`) into physical values:

- **Target 1 X coordinate (`0E 03`):**
  `0x0E + 0x03 * 256 = 782` (highest bit is `0`) -> `0 - 782 = -782 mm`
- **Target 1 Y coordinate (`B1 86`):**
  `0xB1 + 0x86 * 256 = 34481` (highest bit is `1`) -> `34481 - 2^15 = 1713 mm`
- **Target 1 speed (`10 00`):**
  `0x10 + 0x00 * 256 = 16` (highest bit is `0`) -> `0 - 16 = -16 cm/s`
- **Target 1 distance resolution (`40 01`):**
  `0x40 + 0x01 * 256 = 320 mm`

**Derived values for Target 1 (`tx = -782 mm`, `ty = 1713 mm`, raw speed = `-16 cm/s`):**

- **Distance:** `1883 mm` (`(uint16_t) sqrtf((-782)^2 + 1713^2)` in ESPHome; `1.883 m` in `esp32-radar-tracker`)
- **Speed / Direction:** `-160 mm/s` (`"Approaching"` in ESPHome) vs. `-16 cm/s` (`"APPROACHING"` in `esp32-radar-tracker`)
- **Azimuth angle:** `+24.54°` in ESPHome (`atan2f(-(-782), 1713)`) vs. `-24.54°` in `esp32-radar-tracker` (`atan2f(-782, 1713)`)

> **See also:** [2450 serial port parsing code representation.md](./2450%20serial%20port%20parsing%20code%20representation.md) for the vendor's reference C UART parsing code snippet.

---

### 2.4. Radar command configuration method

The process of the LD2450 radar executing a configuration command consists of two parts: the host/upper computer **"sends command"** and the radar **"replies to command ACK"**. If the radar does not reply with ACK or fails to reply with ACK, it means the radar failed to execute the configuration command.

As stated above, before sending any other commands to the radar, the developer must send the **"Enable Configuration"** command first, and then send the configuration command within the specified time. After command configuration is completed, send the **"End Configuration"** command to inform the radar that configuration has finished.

For example, if you want to read the radar configuration parameters: first, the host computer sends the `"enable configuration"` command; after receiving the radar ACK successfully, it sends the `"read parameters"` command; after receiving the radar ACK successfully, it sends the `"end configuration"` command at last. After receiving the successful radar ACK, then send the `"read parameters"` command; after receiving the successful radar ACK, finally send the `"end configuration"` command; after the successful radar ACK, it indicates that the complete action of reading parameters is finished.

> **Note (source PDF discrepancy):** The example paragraph above in Section 2.4 of the source PDF contains a duplicated sequence of the `"read parameters"` and `"end configuration"` steps. The intended single-pass command sequence is shown in Figure 3 below.

#### Figure 3: Radar command configuration flow

```mermaid
flowchart TD
    Start(["Start"]) --> Enable["Send the 'Enable Command Configuration' command"]
    Enable --> Ack1{"Successfully received radar ACK"}
    Ack1 -- NO --> End(["End"])
    Ack1 -- YES --> Cmd["Send command (multiple)"]
    Cmd --> Ack2{"Successfully received radar ACK"}
    Ack2 -- NO --> End
    Ack2 -- YES --> EndCfg["Send the 'end command configuration' command"]
    EndCfg --> Ack3{"Successfully received radar ACK"}
    Ack3 -- NO --> End
    Ack3 -- YES --> End
```

> **Implementation note (ESPHome command pacing):** `ld2450.cpp` inserts a `50 ms` delay after sending commands other than `0x00FF` (Enable) and `0x00FE` (End), parses incoming ACKs asynchronously in `loop()`, waits `200 ms` before issuing `0x00A3` (Restart) after baud rate / Bluetooth / factory-reset changes (without sending `0x00FE` first), and waits `1500 ms` after restart before issuing `read_all_info()`.

---

### Implementation Cross-Check (ESPHome & esp32-radar-tracker)

Cross-checking the V1.03 PDF specification against ESPHome's `ld2450` + `ld24xx` component (`ld2450.h`, `ld2450.cpp`, `__init__.py`, `number.py`, `select.py`, `sensor.py`, `switch.py`, `button.py`, `binary_sensor.py`, `text.py`, `text_sensor.py`, `polygon.h`, `ld24xx.h`), ESPHome's sibling `ld2410` / `ld2410s` components, and `references/esp32-radar-tracker` (`arduino/HLK_LD2450.h`, `circuitpython/ld2450.py`, `docs/index.html`, `tests/`):

| Topic | Source PDF (V1.03) | ESPHome (`ld2450` + `ld24xx`) | `esp32-radar-tracker` | Resolution / Where Interpretations Differ |
|---|---|---|---|---|
| **UART & framing** | `256000` baud, 8N1; `FD FC FB FA ... 04 03 02 01` cmds; `AA FF 03 00 ... 55 CC` (30B) data | `parity="NONE"`, `stop_bits=1`; `MAX_LINE_LENGTH = 45`; `CmdFrameFormat` + `PeriodicFrameFormat` (30B fixed) | `256000` baud `8N1`; 30B `AA FF 03 00 ... 55 CC` parser only (no config cmds) | Confirmed. Note `ld2450` shares `ld24xx` `FD FC FB FA` command framing with `ld2410`/`ld2410s`, but uses its own 30B periodic data frame instead of `F4 F3 F2 F1`. |
| **ACK header & status** | `cmd \| 0x0100` (2B LE) + `2B` status (`0` success, `1` fail) | Checks `frame[7] == 0x01` and `frame[8] == 0 && frame[9] == 0` | N/A | Confirmed (identical in `ld2410`; `ld2410s` checks full 16-bit `(command \| 0x0100)`). |
| **`0x00A0` Firmware version** | `0C 00` (12B): `A0 01` + `00 00` + `00 00` type + `02 01` + `16 24 06 22` -> `V1.02.22062416` | Skips `frame[10..11]`; `ld24xx::format_version_str` formats `version[0..5]` as `"%u.%02X.%02X%02X%02X%02X"` -> `"1.02.22062416"` | N/A | **Cleared up** — `version[0]` and `version[2..5]` are BCD hex (`%02X`), no `"V"` prefix in ESPHome. Shared with `ld2410` (unlike `ld2410s` `0x0000` with 4B type + `%u.%u.%u`). |
| **`0x00A1` Baud rate** | Indices `0x0001`–`0x0008` (`9600`–`460800`, default `0x0007` = `256000`) | Same `BAUD_RATES[]` indices `1`–`8`; `200 ms` delay then `0x00A3` restart; selects value from host UART baud | Hardcoded `256000` | Confirmed; no protocol query exists for baud rate. |
| **`0x00A2` / `0x00A3` Reset / Restart** | `0x00A2` restores defaults after reboot; `0x00A3` ACKs then reboots | `0x00A2` waits `200 ms` then `0x00A3`; `0x00A3` waits `~2.3 s` (queries after `1500 ms`, `5 s` link grace) | N/A | Confirmed (`ld2410` waits `1000 ms` after `0x00A3`). |
| **`0x00A4` Bluetooth setup** | Prose: `0x0100` ON / `0x0000` OFF; Wire table: `01 00` ON | Sends `{0x01, 0x00}` (`0x0001` LE) ON, `{0x00, 0x00}` (`0x0000` LE) OFF; `200 ms` delay then restart | N/A | **Cleared up** — `0x0001` (`01 00` LE) = ON, `0x0000` = OFF; PDF `0x0100` prose was a byte-order typo (also confirmed by `ld2410.cpp` & `ld2410-configurator`). |
| **`0x00A5` Get MAC address** | Prose: `1B` type (`0x00`) + `3B` MAC; Example (`0A 00`): `6B` MAC `8F 27 2E B8 0F 65` | Requires `len >= 20`; reads 6B big-endian MAC at `&frame[10]`; treats `NO_MAC` (`08 05 04 03 02 01`) as BT OFF (`"unknown"`); allows multicast bit | N/A | **Cleared up + sentinel behavior** — MAC is 6 bytes big-endian (`0A 00`); `NO_MAC` sentinel (`08 05 04 03 02 01`) indicates Bluetooth disabled (shared with `ld2410`). |
| **`0x0080`/`0x0090`/`0x0091` Tracking mode** | `0x0080` single, `0x0090` multi, `0x0091` query (`0x0001` single / `0x0002` multi) | Wraps `0x0080`/`0x0090` in config mode (no reboot); `0x0091` checks `len >= 15` and `frame[10] == 0x02` | Assumes 3-target frames (multi-target default) | Confirmed; `0x0080`/`0x0090` take effect without reboot in ESPHome. |
| **`0x00C1`/`0x00C2` Zone filtering** | `0` disable, `1` detect only, `2` do not detect; two's complement `int16` mm; arbitrary diagonal vertices (e.g. `X1=1000, X2=-1000`) | `ZONE_ACK_FRAME_SIZE = 40`; `int16_t` LE; `X ∈ [-4860, 4860]`, `Y ∈ [0, 7560]` mm; `count_targets_in_zone_()` requires `x1 < x < x2` & `y1 < y < y2`; re-queries `0x00C1` after `0x00C2` | N/A | **Interpretations differ on corner order** — wire protocol accepts any two diagonal corners, but ESPHome's local zone counters assume `x1 < x2`, `y1 < y2` (strict interior). |
| **Target X, Y, Speed encoding (`2.3`)** | Prose says `"signed int 16"`; example uses bit 15 = `1` positive, `0` negative (sign-magnitude) | `decode_coordinate()` / `decode_speed()`: `(hi & 0x7F) << 8 \| lo`, negated if `(hi & 0x80) == 0`; `0x0000` & `0x8000` both -> `0` | `decodeSigned16()` / `decode_signed16()`: `(raw & 0x8000) ? (raw - 0x8000) : (raw == 0 ? 0 : -raw)` | **Cleared up** — sign-magnitude, not two's complement (unlike `0x00C1`/`0x00C2` zones, and correcting the vendor C snippet's missing negation for negative `X` and `y - 0x8000` underflow). |
| **Empty slot detection** | All 8 bytes `0x00` | `td == 0` where `td = (uint16_t) sqrtf(x^2 + y^2)` (and `x == 0 && y == 0` for `target_xy` / polygon zones) | `x == 0 && y == 0` | **Minor difference** — both treat `(0, 0)` as untracked; ESPHome also drops `(x, y)` whose integer truncated Euclidean distance is `0 mm`. |
| **Speed units & direction** | Wire unit `cm/s`; direction polarity not stated in prose | Publishes **`mm/s`** (`raw_cm_s * 10`); `< 0` = `"Approaching"`, `> 0` = `"Moving away"`, `0` = `"Stationary"` | Keeps **`cm/s`**; Web scope: `< -5` = `APPROACHING`, `> 5` = `RECEDING`, else `STATIC` | **Unit & threshold differ** — ESPHome scales to `mm/s` without deadband; `esp32-radar-tracker` uses `cm/s` (with `±5 cm/s` deadband in Web scope). |
| **Derived distance & angle** | Upper tool plots `+X` left, `-X` right (Figure 3), shows distance (m) & angle (°) | Distance = `(uint16_t) sqrtf(x^2 + y^2)` (`mm`); Angle = **`atan2f(-x, y)`** (`+X` -> `-deg`, `-X` -> `+deg`) | Distance = `sqrtf(x^2 + y^2) / 1000` (`m`); Angle = **`atan2f(+x, y)`** (`-X` -> `-deg`, `+X` -> `+deg`) | **Angle sign differs** — ESPHome negates `X` (`atan2(-x, y)`), matching Figure 3's `+X` left layout; `esp32-radar-tracker` uses `atan2(+x, y)` for `+X` right plotting. |

---

## 3. Revision History

| Data *(Date)* | Version | Contents of the modification |
|---|---|---|
| `2023-8-2` | `1.01` | Initial version |
| `2023-9-7` | `1.02` | Configuration commands related to adding zone filtering |
| `2023-10-17` | `1.03` | Add tracking mode query command; Optimize default value description |

---

## 4. Technical Support and Contact

**Shenzhen Hi-Link Electronic Co.,Ltd**

- **Add:** 301, Building 1, 1970 Science and Technology Park, Minzhi Community, Minzhi Street, Longhua District, Shenzhen
- **Tel:** 0755-23152658/83575155
- **Email:** sales@hlktech.com
- **Web:** https://www.hlktech.net/ *(printed as `www.hlktech.net` in source PDF)*
