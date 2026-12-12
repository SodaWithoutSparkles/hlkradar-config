# HLK-LD2410S Low Power Human Presence Sensor Module — Serial Communication Protocol

- **Manufacturer:** Shenzhen Hi-Link Electronic Co., Ltd.
- **Model:** HLK-LD2410S
- **Document Version:** V1.00
- **Revised Date:** 2024-08-23
- **Source:** [HLK-LD2410S serial communication protocol-V1.00.pdf](./HLK-LD2410S%20serial%20communication%20protocol-V1.00.pdf)
- **Cross-Checked Against:** ESPHome `ld2410s` & `ld24xx` (`esphome/components/ld2410s/`, `esphome/components/ld24xx/`)

---

## Table of Contents

- [HLK-LD2410S Low Power Human Presence Sensor Module — Serial Communication Protocol](#hlk-ld2410s-low-power-human-presence-sensor-module--serial-communication-protocol)
  - [Table of Contents](#table-of-contents)
  - [1. Hardware description](#1-hardware-description)
    - [1.1. Hardware LD2410S](#11-hardware-ld2410s)
      - [Table 1-1: J1 pin description](#table-1-1-j1-pin-description)
      - [Table 1-2: J2 pin description](#table-1-2-j2-pin-description)
  - [2. Communication protocol](#2-communication-protocol)
    - [Configuration Command Sequence](#configuration-command-sequence)
    - [Quick Reference (Summary)](#quick-reference-summary)
      - [Frame Delimiters](#frame-delimiters)
      - [Command Word Summary](#command-word-summary)
    - [2.1. Format of reported data](#21-format-of-reported-data)
      - [Table 2-1: Reported data formats](#table-2-1-reported-data-formats)
        - [1. Minimal data](#1-minimal-data)
        - [2. Standard data](#2-standard-data)
        - [3. Automatic threshold progress data](#3-automatic-threshold-progress-data)
    - [2.2. Send commands and ACK](#22-send-commands-and-ack)
      - [2.2.1. Switch the module output mode (`0x007A`)](#221-switch-the-module-output-mode-0x007a)
      - [2.2.2. Read the firmware version command (`0x0000`)](#222-read-the-firmware-version-command-0x0000)
      - [2.2.3. Enable configuration command (`0x00FF`)](#223-enable-configuration-command-0x00ff)
      - [2.2.4. End configuration command (`0x00FE`)](#224-end-configuration-command-0x00fe)
      - [2.2.5. Write Serial number command (`0x0010`)](#225-write-serial-number-command-0x0010)
      - [2.2.6. Read serial number command (`0x0011`)](#226-read-serial-number-command-0x0011)
      - [2.2.7. Write generic parameter commands (`0x0070`)](#227-write-generic-parameter-commands-0x0070)
        - [Table 2-2: The definition of Parameter word and value range of the common parameter](#table-2-2-the-definition-of-parameter-word-and-value-range-of-the-common-parameter)
      - [2.2.8. Read common parameter commands (`0x0071`)](#228-read-common-parameter-commands-0x0071)
      - [2.2.9. Automatically update the threshold command (`0x0009`)](#229-automatically-update-the-threshold-command-0x0009)
      - [2.2.10. Write the trigger threshold parameter command (`0x0072`)](#2210-write-the-trigger-threshold-parameter-command-0x0072)
      - [2.2.11. Read trigger threshold parameter command (`0x0073`)](#2211-read-trigger-threshold-parameter-command-0x0073)
      - [2.2.12. Write the hold threshold command (`0x0076`)](#2212-write-the-hold-threshold-command-0x0076)
      - [2.2.13. Read the hold threshold parameter command (`0x0077`)](#2213-read-the-hold-threshold-parameter-command-0x0077)
    - [Implementation Cross-Check (ESPHome)](#implementation-cross-check-esphome)
  - [3. Version history](#3-version-history)
  - [Technical support and contact information](#technical-support-and-contact-information)

---

## 1. Hardware description

### 1.1. Hardware LD2410S

The hardware LD2410S reserves five pin holes (factory-supplied pins) called **J2** for power supply and communication. **J1** is the SWD interface for burning and debugging MCU programs.

- **Front (J2, pins 1–5 bottom-to-top in Figure 1-1a):** `3V3`, `GND`, `OT1`, `RX`, `OT2`
- **Back (J1, pins 1–4 bottom-to-top in Figure 1-1b):** `GND`, `DIO`, `CLK`, `3V3`

#### Table 1-1: J1 pin description

| J#PIN# | Name | Function | Remark |
|---|---|---|---|
| J1Pin1 | GND | Grounding | - |
| J1Pin2 | DIO | SWD interface data cable | 0~3.3V |
| J1Pin3 | CLK | SWD interface clock line | 0~3.3V |
| J1Pin4 | 3V3 | Power input | 3.0V~3.6V, Typ. 3.3V |

#### Table 1-2: J2 pin description

| J#PIN# | Name | Function | Remark |
|---|---|---|---|
| J1Pin1 *(J2 Pin 1)* | 3V3 | Power input | 3.0V~3.6V, Typ. 3.3V |
| J1Pin2 *(J2 Pin 2)* | GND | Grounding | - |
| J1Pin3 *(J2 Pin 3)* | OT1 | `UART_TX` | 0~3.3V |
| J1Pin4 *(J2 Pin 4)* | RX | `UART_RX` | 0~3.3V |
| J1Pin5 *(J2 Pin 5)* | OT2 | IO, which is used to report the detection status: high level is manned, low level is unmanned | 0~3.3V |

> **Note (source PDF typo):** In Table 1-2 of the source PDF, the `J#PIN#` column is literally printed as `J1Pin1`–`J1Pin5` instead of `J2Pin1`–`J2Pin5`. Figure 1-1 confirms these pins belong to header **J2**.

---

## 2. Communication protocol

This communication protocol is mainly used by users who need to do secondary development without visual tools. The HLK-LD2410S battery-powered ultra-low-power human presence millimeter-wave sensor communicates with the outside world through a serial port (**TTL level**, 0~3.3V). Sensor data output and parameter configuration commands are carried out under this protocol.

- **Default baud rate:** `115200`
- **Framing:** 1 stop bit, no parity bit *(8 data bits standard)*
- **Byte order:** Little-endian ("small-endian format" in the manual)
- **Data representation:** All frame bytes in the tables below are hexadecimal.

### Configuration Command Sequence

The basic process for parameter configuration using commands is as follows:

1. **Enter command mode** — Send [Enable configuration command (`0x00FF`)](#223-enable-configuration-command-0x00ff). Any other command sent to the sensor can be executed only after this command is sent; otherwise, it is invalid.
2. **Set or obtain parameters** — Send parameter read/write or control commands.
3. **Exit command mode** — Send [End configuration command (`0x00FE`)](#224-end-configuration-command-0x00fe) to resume normal working mode.

### Quick Reference (Summary)

> **Transcriber note:** This summary section aggregates framing constants and command words documented across Section 2 for quick implementation reference.

#### Frame Delimiters

| Frame Category | Frame Head | Frame End | Length Field |
|---|---|---|---|
| Command / ACK frames | `FD FC FB FA` | `04 03 02 01` | 2-byte little-endian `Intra-frame data length` (bytes after length field and before frame end) |
| Standard report & progress frames | `F4 F3 F2 F1` | `F8 F7 F6 F5` | 2-byte little-endian `Intra-frame data length` (bytes after length field and before frame end) |
| Minimal report frame | `6E` | `62` | None (fixed 5-byte frame: 1B head + 1B state + 2B distance + 1B end) |

#### Command Word Summary

| Command Word (16-bit) | Wire Bytes (LE) | ACK Word (LE) | Description | Section |
|---|---|---|---|---|
| `0x0000` | `00 00` | `00 01` | Read firmware version | [2.2.2](#222-read-the-firmware-version-command-0x0000) |
| `0x0009` | `09 00` | *(Data frame `0x03`)* | Automatically update threshold | [2.2.9](#229-automatically-update-the-threshold-command-0x0009) |
| `0x0010` | `10 00` | `10 01` | Write serial number | [2.2.5](#225-write-serial-number-command-0x0010) |
| `0x0011` | `11 00` | `11 01` | Read serial number | [2.2.6](#226-read-serial-number-command-0x0011) |
| `0x0070` | `70 00` | `70 01` | Write generic parameters | [2.2.7](#227-write-generic-parameter-commands-0x0070) |
| `0x0071` | `71 00` | `71 01` | Read common parameters | [2.2.8](#228-read-common-parameter-commands-0x0071) |
| `0x0072` | `72 00` | `72 01` | Write trigger threshold (gates 0–15) | [2.2.10](#2210-write-the-trigger-threshold-parameter-command-0x0072) |
| `0x0073` | `73 00` | `73 01` | Read trigger threshold (gates 0–15) | [2.2.11](#2211-read-trigger-threshold-parameter-command-0x0073) |
| `0x0076` | `76 00` | `76 01` | Write hold threshold (gates 0–15) | [2.2.12](#2212-write-the-hold-threshold-command-0x0076) |
| `0x0077` | `77 00` | `77 01` | Read hold threshold (gates 0–15) | [2.2.13](#2213-read-the-hold-threshold-parameter-command-0x0077) |
| `0x007A` | `7A 00` | `7A 01` | Switch module output mode | [2.2.1](#221-switch-the-module-output-mode-0x007a) |
| `0x00FE` | `FE 00` | `FE 01` | End configuration mode | [2.2.4](#224-end-configuration-command-0x00fe) |
| `0x00FF` | `FF 00` | `FF 01` | Enable configuration mode | [2.2.3](#223-enable-configuration-command-0x00ff) |

---

### 2.1. Format of reported data

Table 2-1 describes the three types of data reported by the HLK-LD2410S:

1. **Minimal data report format** (default output format)
2. **Standard data report format** (used to match the upper computer / host tools)
3. **Automatic threshold progress report data format** (used only when automatic thresholds are generated)

#### Table 2-1: Reported data formats

##### 1. Minimal data

| Field | Size / Value | Notes |
|---|---|---|
| Frame head | `6E` | 1 byte |
| Target state | 1 byte | `0`/`1` indicates no one; `2`/`3` indicates someone |
| Object distance | 2 bytes | Unit: `cm` (little-endian) |
| Frame end | `62` | 1 byte |

##### 2. Standard data

| Field | Size / Value | Notes |
|---|---|---|
| Frame head | `F4 F3 F2 F1` | 4 bytes |
| Intra-frame data length | 2 bytes | Payload length |
| Data type | `0x01` | 1 byte |
| Target state | 1 byte | `0`/`1` indicates no one; `2`/`3` indicates someone |
| Object distance | 2 bytes | Unit: `cm` (little-endian) |
| Reserved Bits | 2 bytes | Reserved |
| Energy values for each distance gate | 64 bytes | Energy values for distance gates *(transcriber note: gates 0–15 = 16 gates × 4 bytes each = 64 bytes; payload = 70 bytes = `46 00` LE; total frame = 80 bytes)* |
| Frame end | `F8 F7 F6 F5` | 4 bytes |

##### 3. Automatic threshold progress data

| Field | Size / Value | Notes |
|---|---|---|
| Frame head | `F4 F3 F2 F1` | 4 bytes |
| Intra-frame data length | 2 bytes | Payload length *(transcriber note: 1B data type + 2B progress = 3 bytes = `03 00` LE; total frame = 13 bytes)* |
| Data type | `0x03` | 1 byte |
| Threshold generation progress | 2 bytes | `progress * 100` |
| Frame end | `F8 F7 F6 F5` | 4 bytes |

> **Implementation note (ESPHome `ld2410s.cpp`):**
> - Confirms the 5-byte minimal frame (`6E <state:1B> <dist_lo> <dist_hi> 62`) and standard data frame (`F4 F3 F2 F1 ... 01 <state:1B> <dist_lo> <dist_hi> ... F8 F7 F6 F5`, `RX_BUFFER_SIZE = 96`).
> - Notes a firmware behavior quirk: *"The module keeps reporting the last distance after the target left"* — ESPHome reports `0` when `state <= 1` (`0` or `1` = no target, `2` or `3` = target; `state > 3` is dropped as line noise).
> - Standard frames whose data type is not `0x01` (such as `0x03` automatic threshold progress frames) are ignored by ESPHome.

---

### 2.2. Send commands and ACK

All command and ACK frames follow the structure:

```text
[Frame head: FD FC FB FA] [Intra-frame length: 2B LE] [Command word: 2B LE] [Payload...] [Frame end: 04 03 02 01]
```

- Request command words have high byte `0x00` (e.g., `0x007A` -> `7A 00`).
- ACK command words have high byte `0x01` (e.g., `0x017A` -> `7A 01`).
- ACK status values: `00 00` (`0`) = succeeded, `01 00` (`1`) = failed.

---

#### 2.2.1. Switch the module output mode (`0x007A`)

This command is used to switch the module output mode.

- **Command word:** `0x007A`
- **Command value:**
  - `00 00 00 01 00 00` — Standard data output mode *(listed in manual prose; see note below)*
  - `00 00 00 00 00 00` — Minimal data output mode
- **Returned value:** `00 00` (successfully set)

**Send data (Standard data output mode example):**

| Frame head | Intra-frame data length | Command word | Parameter values | Frame end |
|---|---|---|---|---|
| `FD FC FB FA` | `08 00` | `7A 00` | `00 00 01 00 00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 08 00 7A 00 00 00 01 00 00 00 04 03 02 01`

**ACK (Success):**

| Frame head | Intra-frame data length | Command word | Parameter values | Frame end |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `7A 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 7A 01 00 00 04 03 02 01`

> **Note (source PDF discrepancy & ESPHome):** The manual text specifies `00 00 00 01 00 00` (byte index 3 = `01`) for Standard data output mode, whereas the Send data table right below it puts `00 00 01 00 00 00` (byte index 2 = `01`, consistent with a 2-byte parameter word `00 00` followed by a 4-byte little-endian integer `01 00 00 00` = `1`). ESPHome (`ld2410s.cpp`) confirms sending six zero bytes (`00 00 00 00 00 00`) selects **Minimal** output mode (`OUTPUT_MODE_MINIMAL_SIZE = 6`), and never sends the Standard output mode command (`00 00 01 00 00 00`). Verify Standard mode bytes on hardware if needed.

---

#### 2.2.2. Read the firmware version command (`0x0000`)

This command reads the sensor firmware version.

- **Command word:** `0x0000`
- **Command value:** None
- **Returned value (differing interpretations — see below):**
  - **Source PDF:** `2 bytes major version number + 2 bytes minor version number + 2 bytes patch version number` (8 intra-frame bytes total)
  - **ESPHome (`ld2410s.cpp`):** `2-byte ACK status (0x0000)` + `4-byte device type` + `2-byte major` + `2-byte minor` + `2-byte patch` (`14` intra-frame bytes total, `0E 00`)

**Send data:**

| Frame head | Intra-frame data length | Command word | Frame end |
|---|---|---|---|
| `FD FC FB FA` | `02 00` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 02 00 00 00 04 03 02 01`

**ACK (Success — Cleared-up layout per ESPHome `ld2410s.cpp`):**

| Frame head | Intra-frame data length | Command word | ACK status | Device type | Major version | Minor version | Patch version | Frame end |
|---|---|---|---|---|---|---|---|---|
| `FD FC FB FA` | `0E 00` | `00 01` | `00 00` | `4 bytes` | `2 bytes LE` | `2 bytes LE` | `2 bytes LE` | `04 03 02 01` |

**ACK (Success — Verbatim from source PDF table):**

| Frame head | Intra-frame data length | Command word | Major version | Minor version | Patch version | Frame end |
|---|---|---|---|---|---|---|
| `FD FC FB FA` | `08 00` | `00 01` | `0x100` *(2 bytes)* | `0x 00` *(2 bytes)* | `0x 00` *(2 bytes)* | `04 03 02 01` |

> **Footnote 1 (from manual):** *"In this table, `x` represents the version number."*  
> **Where interpretations differ (Source PDF vs. ESPHome):**
> - The source PDF prints an `08 00` (8-byte) ACK frame omitting both the 2-byte `ACK status` (`00 00`) and any device-type prefix, and uses ambiguous `0x100` / `0x 00` cell notation.
> - ESPHome's `handle_command_ack_()` + `handle_version_()` (`ld2410s.cpp`) require **every** ACK to start with `2B command_word` + `2B ack_status`, followed by `VERSION_SIZE = 10` bytes: `VERSION_TYPE_SIZE` (**4 bytes** device type) + three **2-byte little-endian** `uint16` version fields (`major`, `minor`, `patch`), formatted as `"%u.%u.%u"`. That gives `2 + 2 + 4 + 6 = 14` intra-frame bytes (`0E 00`).

---

#### 2.2.3. Enable configuration command (`0x00FF`)

Any other command sent to the sensor can be executed only after this command is sent. Otherwise, it is invalid.

- **Command word:** `0x00FF`
- **Command value:** `0x0001`
- **Return value:** 2-byte protocol version (`0x0001`) *(see note on ACK table fields below)*

**Send data:**

| Frame head | Intra-frame data length | Command word | Command value | Frame end |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `FF 00` | `01 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 FF 00 01 00 04 03 02 01`

**ACK (Success):**

| Frame head | Intra-frame data length | Command word | Enable | Protocol version number | Buffer size | Frame end |
|---|---|---|---|---|---|---|
| `FD FC FB FA` | `08 00` | `FF 01` | `00 00` | `03 00` | `80 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 08 00 FF 01 00 00 03 00 80 00 04 03 02 01`

> **Note (PDF discrepancy & ESPHome):** While the text mentions only `Return value: 2-byte protocol version (0x0001)`, the ACK example table contains 6 payload bytes after `FF 01`: `Enable` (`00 00`), `Protocol version number` (`03 00`, i.e. `0x0003` LE), and `buffer size` (`80 00`, i.e. `0x0080` LE = 128). ESPHome (`ld2410s.cpp`) inspects only the first 4 intra-frame bytes (`FF 01` + `00 00` ACK status) and ignores any trailing protocol-version/buffer-size fields.

---

#### 2.2.4. End configuration command (`0x00FE`)

This command enables the sensor to stop parameter configuration mode and resume working mode. If you want to run other commands again, you need to send the enable configuration command first.

- **Command word:** `0x00FE`
- **Command value:** None
- **Return value:** 2-byte ACK status (`0` succeeded, `1` failed)

**Send data:**

| Frame head | Intra-frame data length | Command word | Frame end |
|---|---|---|---|
| `FD FC FB FA` | `02 00` | `FE 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 02 00 FE 00 04 03 02 01`

**ACK (Success):**

| Frame head | Intra-frame data length | Command word | ACK | Frame end |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `FE 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 FE 01 00 00 04 03 02 01`

---

#### 2.2.5. Write Serial number command (`0x0010`)

This command writes the sensor serial number.

- **Command word:** `0x0010`
- **Command value:** 2 bytes serial number length + 8 bytes serial number
- **Return value:** 2-byte ACK status (`0` succeeded, `1` failed)

**Send data (Example: SN is `"12345678"`):**

| Frame head | Intra-frame data length | Command word | Serial number length | Serial number | Frame end |
|---|---|---|---|---|---|
| `FD FC FB FA` | `0C 00` | `10 00` | `08 00` | `31 32 33 34 35 36 37 38` | `04 03 02 01` |

Full frame: `FD FC FB FA 0C 00 10 00 08 00 31 32 33 34 35 36 37 38 04 03 02 01`

**ACK (Success):**

| Frame head | Intra-frame data length | Command word | ACK | Frame end |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `10 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 10 01 00 00 04 03 02 01`

---

#### 2.2.6. Read serial number command (`0x0011`)

This command reads the sensor serial number.

- **Command word:** `0x0011`
- **Command value:** None
- **Return value:** 2-byte ACK status (`0` succeeded, `1` failed) + 2-byte serial number length + 8-byte serial number

**Send data:**

| Frame head | Intra-frame data length | Command word | Frame end |
|---|---|---|---|
| `FD FC FB FA` | `02 00` | `11 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 02 00 11 00 04 03 02 01`

**Sensor ACK (Success, serial number: `"12345678"`):**

| Frame head | Intra-frame data length | Command word | ACK | Serial number length | Serial number | Frame end |
|---|---|---|---|---|---|---|
| `FD FC FB FA` | `0E 00` | `11 01` | `00 00` | `08 00` | `31 32 33 34 35 36 37 38` | `04 03 02 01` |

Full frame: `FD FC FB FA 0E 00 11 01 00 00 08 00 31 32 33 34 35 36 37 38 04 03 02 01`

---

#### 2.2.7. Write generic parameter commands (`0x0070`)

This command is used to set the general parameters of a sensor.

- **Command word:** `0x0070`
- **Command value:** `(2-byte parameter word + 4-byte parameter value) * N`
- **Return value:** 2-byte ACK status (`0` succeeded, `1` failed)

##### Table 2-2: The definition of Parameter word and value range of the common parameter

| Name of parameter | Parameter word | Range of value | Unit |
|---|---|---|---|
| Detect the farthest distance gate | `05` | `1~16` | `-` |
| Detect the nearest distance gate | `0A` | `0~16` | `-` |
| Unmanned delay time | `06` | `10~120` | `s` |
| Frequency of status reporting | `02` | `0.5~8 (0.5 step)` | `Hz` |
| Frequency of distance reporting | `0C` | `0.5~8 (0.5 step)` | `Hz` |
| Response speed | `0B` | `5(Normal)/10(Fast)` | `-` |

> **Transcriber & ESPHome notes (wire encoding & differing bounds):**
> - **Wire encoding (confirmed by ESPHome `ld2410s.cpp` & `number.py`):** Each parameter key is sent as a 2-byte little-endian value (`05 00`, `0A 00`, `06 00`, `02 00`, `0C 00`, `0B 00`), and each parameter value is a 4-byte little-endian `uint32`.
> - **Physical gate width (added by ESPHome):** `ld2410s/number.py` (`GATE_WIDTH_M = 0.7`) and `ld2410s.cpp` (`PARAMETER_SCALES`) specify that each distance gate (`0`–`16`) equals **`0.7 m`** (`0–11.2 m`), a scaling factor omitted from the PDF.
> - **Frequency scaling (confirmed by ESPHome):** `0.5 Hz` steps (`0x0002`, `0x000C`) are encoded in tenths of a hertz (`FREQUENCY_SCALE = 0.1`, i.e. `Hz * 10`, so `0.5 Hz` = `5` = `05 00 00 00`).
> - **Where interpretations differ (`0x0006` Unmanned delay time):** Table 2-2 specifies `10~120 s`, whereas ESPHome (`number.py`) exposes `min_value=1, max_value=120, step=1` (allowing `1–120 s`).
> - **ESPHome implementation constraints:** ESPHome always reads/writes all 6 keys together in key order `{0x0005, 0x000A, 0x0006, 0x0002, 0x000C, 0x000B}`, and rejects any parameter response whose upper 3 bytes (`v[1] | v[2] | v[3]`) are non-zero (`parameters_` stores `uint8_t`). Note also minor naming variations across the PDF examples: *"Unmanned delay time"* / *"No one delay time (seconds)"* / *"Unattended delay time (s)"*, *"Frequency of distance(s) reporting"*, and *"Response speed"* / *"Respond speed"*.

**Send data example:**
- Detect farthest distance gate = `12` (`0x0C`)
- Detect nearest distance gate = `0` (`0x00`)
- No one delay time (seconds) / Unattended delay time = `40` (`0x28`)
- Status reporting frequency = `0.5 Hz` (encoded as `5` = `0x05`)
- Distance reporting frequency = `0.5 Hz` (encoded as `5` = `0x05`)
- Response speed = `Normal` (`5` = `0x05`)

| Field | Hex Bytes |
|---|---|
| Frame head | `FD FC FB FA` |
| Intra-frame data length | `26 00` |
| Command word | `70 00` |
| Detect the farthest distance gate | `05 00 0C 00 00 00` |
| Detect the nearest distance gate | `0A 00 00 00 00 00` |
| Unattended delay time (s) | `06 00 28 00 00 00` |
| Frequency of status reporting | `02 00 05 00 00 00` |
| Frequency of distances reporting | `0C 00 05 00 00 00` |
| Respond speed | `0B 00 05 00 00 00` |
| Frame end | `04 03 02 01` |

Full frame:
```text
FD FC FB FA 26 00 70 00 05 00 0C 00 00 00 0A 00 00 00 00 00 06 00 28 00 00 00 02 00 05 00 00 00 0C 00 05 00 00 00 0B 00 05 00 00 00 04 03 02 01
```

**ACK (Success):**

| Frame head | Intra-frame data length | Command word | ACK | Frame end |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `70 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 70 01 00 00 04 03 02 01`

---

#### 2.2.8. Read common parameter commands (`0x0071`)

This command reads the configuration parameters of the sensor.

- **Command word:** `0x0071`
- **Command value:** `(2 bytes parameter word) * N`
- **Return value:** `2-byte ACK status` + `(4-byte parameter value) * N` *(the manual text writes `(4bytes parameter word)*N`)*

**Send data:**

| Field | Hex Bytes |
|---|---|
| Frame head | `FD FC FB FA` |
| Intra-frame data length | `0E 00` |
| Command word | `71 00` |
| Detect the farthest distance gate | `05 00` |
| Detect the nearest distance gate | `0A 00` |
| Unattended delay time (s) | `06 00` |
| Frequency of status reporting | `02 00` |
| Frequency of distances reporting | `0C 00` |
| Respond speed | `0B 00` |
| Frame end | `04 03 02 01` |

Full frame:
```text
FD FC FB FA 0E 00 71 00 05 00 0A 00 06 00 02 00 0C 00 0B 00 04 03 02 01
```

**ACK (Successful example: farthest gate = 12, nearest gate = 0, delay = 40 s, status freq = 0.5 Hz, distance freq = 0.5 Hz, response speed = Normal):**

| Field | Hex Bytes |
|---|---|
| Frame header | `FD FC FB FA` |
| Intra-frame data length | `1A 00` |
| Command word | `71 01` |
| ACK | `00 00` |
| Detects the farthest distance gate | `0C 00 00 00` |
| Detects the nearest distance gate | `00 00 00 00` |
| Unattended delay time (s) | `28 00 00 00` |
| Frequency of status reporting | `05 00 00 00` |
| Frequency of distances reporting | `05 00 00 00` |
| Respond speed | `05 00 00 00` |
| Frame end | `04 03 02 01` |

Full frame:
```text
FD FC FB FA 1A 00 71 01 00 00 0C 00 00 00 00 00 00 00 28 00 00 00 05 00 00 00 05 00 00 00 05 00 00 00 04 03 02 01
```

---

#### 2.2.9. Automatically update the threshold command (`0x0009`)

This command is used to automatically update the threshold.

- **Command word:** `0x0009`
- **Command value:**
  - `00 02` (`0x0002`, wire `02 00`) — Trigger factor
  - `00 01` (`0x0001`, wire `01 00`) — Retention factor
  - `00 78` (`0x0078` = 120, wire `78 00`) — Scanning time
- **Return value:** `2 bytes (progress * 100)`

**Send data:**

| Frame header | Intra-frame data length | Command word | Trigger factor | Retention factor | Scanning time | Frame end |
|---|---|---|---|---|---|---|
| `FD FC FB FA` | `08 00` | `09 00` | `02 00` | `01 00` | `78 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 08 00 09 00 02 00 01 00 78 00 04 03 02 01`

**ACK (Success — Automatic threshold progress data):**

| Frame head | Intra-frame data length | Data type | Threshold generation progress | Frame end |
|---|---|---|---|---|
| `F4 F3 F2 F1` | 2 bytes *(length field)* | `0x03` | 2 bytes (`progress * 100`) | `F8 F7 F6 F5` |

---

#### 2.2.10. Write the trigger threshold parameter command (`0x0072`)

This command is used to set the triggering threshold for distance gates `0` to `15` of a sensor.

- **Command word:** `0x0072`
- **Command value:** `(2-byte parameter word + 4-byte parameter value) * N`
- **Return value:** 2-byte ACK status (`0` succeeded, `1` failed)

**Send data:**
- Manual example caption: `Trigger threshold = [50, 46, 34, 32, 32, 32, 32, 32, 50, 46, 34, 32, 32, 32, 32, 32]`

| Field / Distance Gate | Parameter Word (2B LE) | Parameter Value (4B LE) | Combined Hex Bytes in Table | Decimal Value of Table Hex |
|---|---|---|---|---|
| Frame head | — | — | `FD FC FB FA` | — |
| Intra-frame data length | — | — | `62 00` | 98 bytes |
| Command word | — | — | `72 00` | `0x0072` |
| Gate 0 trigger threshold | `00 00` | `32 00 00 00` | `00 00 32 00 00 00` | 50 |
| Gate 1 trigger threshold | `01 00` | `2E 00 00 00` | `01 00 2E 00 00 00` | 46 |
| Gate 2 trigger threshold | `02 00` | `2E 00 00 00` | `02 00 2E 00 00 00` | 46 *(caption says 34)* |
| Gate 3 trigger threshold | `03 00` | `20 00 00 00` | `03 00 20 00 00 00` | 32 |
| Gate 4 trigger threshold | `04 00` | `20 00 00 00` | `04 00 20 00 00 00` | 32 |
| Gate 5 trigger threshold | `05 00` | `20 00 00 00` | `05 00 20 00 00 00` | 32 |
| Gate 6 trigger threshold | `06 00` | `20 00 00 00` | `06 00 20 00 00 00` | 32 |
| Gate 7 trigger threshold | `07 00` | `20 00 00 00` | `07 00 20 00 00 00` | 32 |
| Gate 8 trigger threshold | `08 00` | `32 00 00 00` | `08 00 32 00 00 00` | 50 |
| Gate 9 trigger threshold | `09 00` | `2E 00 00 00` | `09 00 2E 00 00 00` | 46 |
| Gate 10 trigger threshold | `0A 00` | `20 00 00 00` | `0A 00 20 00 00 00` | 32 *(caption says 34)* |
| Gate 11 trigger threshold | `0B 00` | `1E 00 00 00` | `0B 00 1E 00 00 00` | 30 *(caption says 32)* |
| Gate 12 trigger threshold | `0C 00` | `1E 00 00 00` | `0C 00 1E 00 00 00` | 30 *(caption says 32)* |
| Gate 13 trigger threshold | `0D 00` | `1E 00 00 00` | `0D 00 1E 00 00 00` | 30 *(caption says 32)* |
| Gate 14 trigger threshold | `0E 00` | `1E 00 00 00` | `0E 00 1E 00 00 00` | 30 *(caption says 32)* |
| Gate 15 trigger threshold | `0F 00` | `1E 00 00 00` | `0F 00 1E 00 00 00` | 30 *(caption says 32)* |
| Frame end | — | — | `04 03 02 01` | — |

> **Note (source PDF discrepancy):** The example caption lists `[50, 46, 34, 32, 32, 32, 32, 32, 50, 46, 34, 32, 32, 32, 32, 32]`, whereas the hex values printed in the PDF table encode `[50, 46, 46, 32, 32, 32, 32, 32, 50, 46, 32, 30, 30, 30, 30, 30]` (notice `0x22` = 34, `0x2E` = 46, `0x20` = 32, `0x1E` = 30).

**ACK (Success):**

| Frame head | Intra-frame data length | Command word | ACK | Frame end |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `72 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 72 01 00 00 04 03 02 01`

---

#### 2.2.11. Read trigger threshold parameter command (`0x0073`)

This command is used to read the trigger threshold parameters of distance gates `0` to `15` of a sensor.

- **Command word:** `0x0073`
- **Command value:** `(2-byte parameter word) * N`
- **Return value:** `2-byte ACK status` + `(4-byte parameter value) * N` *(the manual text writes `Ruturn value: (4-byte parameter value) * N`)*

**Send data:**

| Field | Hex Bytes |
|---|---|
| Frame head | `FD FC FB FA` |
| Intra-frame data length | `22 00` |
| Command word | `73 00` |
| Distance gates 0–15 parameter words | `00 00 01 00 02 00 03 00 04 00 05 00 06 00 07 00 08 00 09 00 0A 00 0B 00 0C 00 0D 00 0E 00 0F 00` |
| Frame end | `04 03 02 01` |

Full frame:
```text
FD FC FB FA 22 00 73 00 00 00 01 00 02 00 03 00 04 00 05 00 06 00 07 00 08 00 09 00 0A 00 0B 00 0C 00 0D 00 0E 00 0F 00 04 03 02 01
```

**ACK (Success):**
- Manual example caption: `Trigger threshold = [50, 46, 34, 32, 32, 32, 32, 32, 50, 46, 34, 32, 32, 32, 32, 32]`

| Field / Distance Gate | Hex Bytes in Table | Decimal Value of Table Hex |
|---|---|---|
| Frame head | `FD FC FB FA` | — |
| Intra-frame data length | `44 00` | 68 bytes |
| Command word | `73 01` | `0x0173` |
| ACK | `00 00` | `0` (Success) |
| Gate 0 trigger threshold | `32 00 00 00` | 50 |
| Gate 1 trigger threshold | `2E 00 00 00` | 46 |
| Gate 2 trigger threshold | `22 00 00 00` | 34 |
| Gate 3 trigger threshold | `20 00 00 00` | 32 |
| Gate 4 trigger threshold | `20 00 00 00` | 32 |
| Gate 5 trigger threshold | `20 00 00 00` | 32 |
| Gate 6 trigger threshold | `20 00 00 00` | 32 |
| Gate 7 trigger threshold | `20 00 00 00` | 32 |
| Gate 8 trigger threshold | `32 00 00 00` | 50 |
| Gate 9 trigger threshold | `2E 00 00 00` | 46 |
| Gate 10 trigger threshold | `20 00 00 00` | 32 *(caption says 34)* |
| Gate 11 trigger threshold | `1E 00 00 00` | 30 *(caption says 32)* |
| Gate 12 trigger threshold | `1E 00 00 00` | 30 *(caption says 32)* |
| Gate 13 trigger threshold | `1E 00 00 00` | 30 *(caption says 32)* |
| Gate 14 trigger threshold | `1E 00 00 00` | 30 *(caption says 32)* |
| Gate 15 trigger threshold | `1E 00 00 00` | 30 *(caption says 32)* |
| Frame end | `04 03 02 01` | — |

> **Note (source PDF discrepancy):** Unlike Section 2.2.10, Gate 2 here is `22 00 00 00` (34), matching the caption; however, Gates 10–15 in the PDF table remain `20 00 00 00` (32) and `1E 00 00 00` (30) rather than 34 and 32.

---

#### 2.2.12. Write the hold threshold command (`0x0076`)

This command is used to write the hold threshold of distance gates `0` to `15` of a sensor.

- **Command word:** `0x0076`
- **Command value:** `(2-byte parameter word + 4-byte parameter value) * N`
- **Return value:** 2-byte ACK status (`0` succeeded, `1` failed)

**Send data (example: Holding threshold = `[15, 15, 15, 15, 15, 15, 15, 15, 09, 09, 09, 09, 09, 09, 09, 09]`):**

| Field / Distance Gate | Parameter Word (2B LE) | Parameter Value (4B LE) | Combined Hex Bytes in Table | Decimal Value |
|---|---|---|---|---|
| Frame head | — | — | `FD FC FB FA` | — |
| Intra-frame data length | — | — | `62 00` | 98 bytes |
| Command word | — | — | `76 00` | `0x0076` |
| Gate 0 holding threshold | `00 00` | `0F 00 00 00` | `00 00 0F 00 00 00` | 15 |
| Gate 1 holding threshold | `01 00` | `0F 00 00 00` | `01 00 0F 00 00 00` | 15 |
| Gate 2 holding threshold | `02 00` | `0F 00 00 00` | `02 00 0F 00 00 00` | 15 |
| Gate 3 holding threshold | `03 00` | `0F 00 00 00` | `03 00 0F 00 00 00` | 15 |
| Gate 4 holding threshold | `04 00` | `0F 00 00 00` | `04 00 0F 00 00 00` | 15 |
| Gate 5 holding threshold | `05 00` | `0F 00 00 00` | `05 00 0F 00 00 00` | 15 |
| Gate 6 holding threshold | `06 00` | `0F 00 00 00` | `06 00 0F 00 00 00` | 15 |
| Gate 7 holding threshold | `07 00` | `0F 00 00 00` | `07 00 0F 00 00 00` | 15 |
| Gate 8 holding threshold | `08 00` | `09 00 00 00` | `08 00 09 00 00 00` | 9 |
| Gate 9 holding threshold | `09 00` | `09 00 00 00` | `09 00 09 00 00 00` | 9 |
| Gate 10 holding threshold | `0A 00` | `09 00 00 00` | `0A 00 09 00 00 00` | 9 |
| Gate 11 holding threshold | `0B 00` | `09 00 00 00` | `0B 00 09 00 00 00` | 9 |
| Gate 12 holding threshold | `0C 00` | `09 00 00 00` | `0C 00 09 00 00 00` | 9 |
| Gate 13 holding threshold | `0D 00` | `09 00 00 00` | `0D 00 09 00 00 00` | 9 |
| Gate 14 holding threshold | `0E 00` | `09 00 00 00` | `0E 00 09 00 00 00` | 9 |
| Gate 15 holding threshold | `0F 00` | `09 00 00 00` | `0F 00 09 00 00 00` | 9 |
| Frame end | — | — | `04 03 02 01` | — |

**ACK (Success):**

| Frame head | Intra-frame data length | Command word | ACK | Frame end |
|---|---|---|---|---|
| `FD FC FB FA` | `04 00` | `76 01` | `00 00` | `04 03 02 01` |

Full frame: `FD FC FB FA 04 00 76 01 00 00 04 03 02 01`

---

#### 2.2.13. Read the hold threshold parameter command (`0x0077`)

This command is used to read the hold threshold parameters of distance gates `0` to `15` of a sensor.

- **Command word:** `0x0077`
- **Command value:** `(2-byte parameter word) * N`
- **Return value:** `2-byte ACK status` + `(4-byte parameter value) * N`

**Send data:**

| Field | Hex Bytes |
|---|---|
| Frame head | `FD FC FB FA` |
| Intra-frame data length | `22 00` |
| Command word | `77 00` |
| Distance gates 0–15 parameter words | `00 00 01 00 02 00 03 00 04 00 05 00 06 00 07 00 08 00 09 00 0A 00 0B 00 0C 00 0D 00 0E 00 0F 00` |
| Frame end | `04 03 02 01` |

Full frame:
```text
FD FC FB FA 22 00 77 00 00 00 01 00 02 00 03 00 04 00 05 00 06 00 07 00 08 00 09 00 0A 00 0B 00 0C 00 0D 00 0E 00 0F 00 04 03 02 01
```

**ACK (Success, Example: Holding threshold = `[15, 15, 15, 15, 15, 15, 15, 15, 09, 09, 09, 09, 09, 09, 09, 09]`):**

| Field / Distance Gate | Hex Bytes | Decimal Value |
|---|---|---|
| Frame head | `FD FC FB FA` | — |
| Intra-frame data length | `44 00` | 68 bytes |
| Command word | `77 01` | `0x0177` |
| ACK | `00 00` | `0` (Success) |
| Gates 0–7 holding thresholds (8 × 4B) | `0F 00 00 00` (each) | 15 (each) |
| Gates 8–15 holding thresholds (8 × 4B) | `09 00 00 00` (each) | 9 (each) |
| Frame end | `04 03 02 01` | — |

Full frame:
```text
FD FC FB FA 44 00 77 01 00 00 0F 00 00 00 0F 00 00 00 0F 00 00 00 0F 00 00 00 0F 00 00 00 0F 00 00 00 0F 00 00 00 0F 00 00 00 09 00 00 00 09 00 00 00 09 00 00 00 09 00 00 00 09 00 00 00 09 00 00 00 09 00 00 00 09 00 00 00 04 03 02 01
```

---

### Implementation Cross-Check (ESPHome)

Cross-checking against ESPHome's `ld2410s` + `ld24xx` component (`ld2410s.h`, `ld2410s.cpp`, `__init__.py`, `number.py`, `select.py`):

| Topic | Source PDF (V1.00) | ESPHome (`ld2410s`) | Resolution / Note |
|---|---|---|---|
| **UART settings** | `115200` baud, 1 stop bit, no parity | `baud_rate=115200`, `parity="NONE"`, `stop_bits=1` | Confirmed (`__init__.py`). |
| **`0x0000` Firmware version ACK** | `08 00` (8B): `00 01` + `0x100` / `0x 00` / `0x 00` (no ACK status, no type field) | `0E 00` (14B): `00 01` + `00 00` ACK + 4B device type + 3×2B LE `major.minor.patch` | **Interpretations differ** — real firmware in ESPHome expects the 2B ACK + 4B type prefix (`VERSION_TYPE_SIZE = 4`). |
| **`0x007A` Output mode** | Standard mode: `00 00 00 01 00 00` (prose) vs. `00 00 01 00 00 00` (table); Minimal: `00 00 00 00 00 00` | Always sends 6 zero bytes (`00 00 00 00 00 00`) for Minimal mode | Minimal mode confirmed; Standard mode not used by ESPHome. |
| **Distance gate scaling** | Gates `1~16` / `0~16` with unit `-` | `0.7 m` per gate (`0–11.2 m`) | **Cleared up** by `GATE_WIDTH_M = 0.7` (`number.py` / `ld2410s.cpp`). |
| **Frequency scaling** | `0.5~8 (0.5 step) Hz` in table; `5` in example | `0.1 Hz` (`dHz`) per unit (`Hz * 10`) | **Cleared up** by `FREQUENCY_SCALE = 0.1`. |
| **`0x0006` Delay range** | `10~120 s` (Table 2-2) | `1~120 s` (`number.py`) | **Interpretations differ** — ESPHome permits `1–9 s` as well. |
| **Unoccupied distance** | Only says 2 bytes (`cm`) | *"module keeps reporting the last distance after the target left"* | ESPHome forces published distance to `0` when `state <= 1`. |
| **Timing & unimplemented cmds** | Not specified | `300 ms` ACK timeout (max 2 retries), `300 ms` command gap, `5 s` link silence timeout | ESPHome does not implement `0x0010`/`0x0011` (SN), `0x0009` (auto-threshold), `0x0072`/`0x0073` (trigger), or `0x0076`/`0x0077` (hold). |

---

## 3. Version history

| Version | Time | Modification |
|---|---|---|
| 1.00 | 2024/8/23 | First edition |

---

## Technical support and contact information

**Shenzhen Hi-Link Electronic Co., Ltd**

- **Address:** 17F Building E, Xinghe WORLD, Minzhi Street, Long Hua district, Shenzhen 518131
- **Phone:** 0755-23152658 / 83575155
- **Email:** sales@hlktech.com
- **Website:** https://www.hlktech.net/
