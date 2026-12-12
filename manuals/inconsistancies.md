# Protocol Inconsistencies & Open Questions to Resolve

Tracking document for protocol ambiguities, cross-model conflicts, missing specifications, and differing implementation interpretations across the **HLK-LD2410S**, **HLK-LD2410C**, and **HLK-LD2450** manuals, ESPHome (`ld2410`, `ld2410s`, `ld2450`, `ld24xx`), reference repositories (`ld2410-configurator`, `esp32-radar-tracker`), and the current `hlkradar-config` transport layer (`src/core/transport/lib/`).

**Sources referenced:**
- [HLK-LD2410S serial communication protocol-V1.00.md](./ld2410s/HLK-LD2410S%20serial%20communication%20protocol-V1.00.md)
- [HLK-LD2410C Serial communication protocol V1.07.md](./ld2410c/HLK-LD2410C%20Serial%20communication%20protocol%20V1.07.md)
- [LD2450 serial port communication protocol V1.03.md](./ld2450/LD2450%20serial%20port%20communication%20protocol%20V1.03.md)
- [2450 serial port parsing code representation.md](./ld2450/2450%20serial%20port%20parsing%20code%20representation.md)
- Current transport layer: [lib/types.ts](../src/core/transport/lib/types.ts), [lib/ble-connection.ts](../src/core/transport/lib/ble-connection.ts)

**Status Legend:**
- `[ ]` **Open (Hardware / Scan Needed)** — Cannot be confirmed purely from existing docs or reference code; requires testing against physical hardware or BLE sniffing.
- `[~]` **Open (Design Decision)** — Wire behavior is understood, but reference implementations disagree on host-side conventions or edge-case handling; `hlkradar-config` must choose a consistent rule.
- `[!]` **Known Reference Bug / Quirk** — Confirmed error in a vendor snippet or third-party repo that we must explicitly avoid porting.
- `[x]` **Cleared Up** — PDF discrepancy already resolved by cross-checking ESPHome and `references/` (summarized in [Section 5](#5-already-cleared-up-pdf-discrepancies) for reference).

---

## Table of Contents

- [1. Open Questions Requiring Hardware Verification / BLE Capture](#1-open-questions-requiring-hardware-verification--ble-capture)
  - [1.1. BLE GATT & Authentication](#11-ble-gatt--authentication)
  - [1.2. LD2410S Unverified Commands & Conflicting Firmware ACK](#12-ld2410s-unverified-commands--conflicting-firmware-ack)
  - [1.3. LD2410C Firmware Behavior & Undocumented Fields](#13-ld2410c-firmware-behavior--undocumented-fields)
  - [1.4. LD2450 Unverified Persistence & Legacy Framing](#14-ld2450-unverified-persistence--legacy-framing)
- [2. Open Design Decisions for `hlkradar-config`](#2-open-design-decisions-for-hlkradar-config)
- [3. Cross-Model Protocol Conflicts (Shared Parser / Driver Risks)](#3-cross-model-protocol-conflicts-shared-parser--driver-risks)
- [4. Known Bugs in Reference Implementations (Do Not Port)](#4-known-bugs-in-reference-implementations-do-not-port)
- [5. Already Cleared Up (PDF Discrepancies)](#5-already-cleared-up-pdf-discrepancies)

---

## 1. Open Questions Requiring Hardware Verification / BLE Capture

### 1.1. BLE GATT & Authentication

- **[ ] LD2450 BLE GATT Service, Characteristics, and Auth Flow (`LD2450`)**
  - **Gap:** `LD2450 serial port communication protocol V1.03.pdf`, `esp32-radar-tracker`, and ESPHome `ld2450` document only UART commands (`0x00A4` Bluetooth on/off, `0x00A5` MAC query). None specify LD2450's BLE advertised device name prefix, primary service UUID, TX/RX characteristic UUIDs, or whether BLE requires an authentication handshake (`LD2450` omits `0x00A8`/`0x00A9`).
  - **Need to resolve:** Scan a live LD2450 over Web Bluetooth / nRF Connect to confirm whether it shares LD2410's `0xFFF0` / `0xFFF2` (TX) / `0xFFF1` (RX) profile or uses different UUIDs, and whether configuration commands over BLE work without `0x00A8`.

- **[ ] `lib/types.ts` `BLE_PRESETS` Misnamed / Missing `0xFFF0` Hi-Link Service (`hlkradar-config` vs. `ld2410-configurator`)**
  - **Inconsistency:** [lib/types.ts](../src/core/transport/lib/types.ts#L142-L162) previously defined presets named `fff0_1` and `fff0_2`, but their UUID strings actually use **`0000ffe0-...` / `0000ffe1-...` / `0000ffe2-...`** (standard BLE-UART bridge modules), **not** Hi-Link's native **`0000fff0-...` / `0000fff2-...` (TX) / `0000fff1-...` (RX)** used by [bluetooth.ts](../references/ld2410-configurator/src/communication/bluetooth.ts#L27-L79).
  - **Also check `0xAE00`:** `ld2410-configurator` requests `optionalServices: [0xfff0, 0xae00]` when calling `navigator.bluetooth.requestDevice()`. Verify what `0xAE00` is used for on LD2410C (e.g., OTA or alternate BLE chip) and confirm LD2410C's exact GATT characteristics and `writeWithoutResponse` vs. `writeWithResponse` behavior on `0xFFF2`.

- **[ ] LD2410C `0x00A8` Ordering & Channel Behavior (`0x00A8` vs. Section 2.4.1 & UART-to-BLE Dongles)**
  - **Conflict:** Section 2.4.1 of the LD2410C manual states `0x00FF` (Enable configuration) must precede all other commands, whereas `ld2410-configurator` ([client.ts](../references/ld2410-configurator/src/client.ts#L116-L122)) sends `0x00A8` (`BLUETOOTH_LOGIN`) **immediately on BLE connect before `0x00FF`**. Additionally, Section 2.2.14 explicitly notes `0x00A8` *"only answers to Bluetooth, not to the serial port."*
  - **Need to resolve:** Confirm on LD2410C hardware whether `0x00A8` succeeds before `0x00FF`, inside `0x00FF`, or both; and confirm that `hlkradar-config` skips `0x00A8` when talking to an LD2410C over a **UART-to-BLE dongle** (since the radar sees that traffic on its UART pins, not its internal BLE stack).

- **[ ] LD2410C `0x00A9` Password Length Constraints**
  - **Inconsistency:** ESPHome (`set_bluetooth_password`) enforces `password.length() == 6`. Verify whether LD2410C firmware rejects shorter/longer passwords or zero-pads them.

---

### 1.2. LD2410S Verified & Unverified Commands

- **[x] LD2410S `0x0000` Read Firmware Version ACK Layout (`LD2410S 2.2.2` vs. ESPHome `ld2410s.cpp`)**
  - **Verified on hardware (FW `1.1.1`):** Returns `24` bytes (`0E 00` = `14` intra-frame bytes): `00 01` (2B cmd) + `00 00` (2B ACK status) + `00 80 00 00` (4B device type) + `01 00 01 00 01 00` (3 × 2B LE `uint16` `major.minor.patch`), matching ESPHome's `0E 00` layout rather than the PDF's `08 00` table.

- **[x] LD2410S `0x007A` Standard Data Output Mode Bytes (`LD2410S 2.2.1`)**
  - **Verified on hardware:** Send data table bytes `00 00 01 00 00 00` switch to Standard mode (`ACK` `00 00`); after `0x00FE`, the sensor emits `80`-byte `F4 F3 F2 F1 46 00 01 ... F8 F7 F6 F5` frames. Sending `00 00 00 00 00 00` restores `5`-byte Minimal mode (`6E ... 62`).

- **[x] LD2410S `0x0006` Unmanned Delay Minimum (`10 s` vs. `1 s`)**
  - **Verified on hardware:** Writing `5` s via `0x0070` returns `00 00` ACK and reads back `5` via `0x0071`. Firmware accepts values `< 10` s (matching ESPHome `min_value=1`), though PDF Table 2-2 lists `10~120 s`.

- **[x] LD2410S `0x00FF` Enable Config ACK Payload (`LD2410S 2.2.3`)**
  - **Verified on hardware:** Returns `18`-byte ACK (`FD FC FB FA 08 00 FF 01 00 00 03 00 80 00 04 03 02 01`): `00 00` status + `03 00` protocol version (`3`) + `80 00` buffer size (`128` B), matching the PDF ACK table.

- **[x] LD2410S Commands Not Implemented in ESPHome (`0x0009`, `0x0011`, `0x0070`–`0x0077`)**
  - **`0x0009` Auto-threshold (`2.2.9`):** Verified on hardware. Returns an immediate `14`-byte ACK (`FD FC FB FA 04 00 09 01 00 00 04 03 02 01`), and rejects `0x0072`/`0x0076` with status `01 00` while armed. Calibration starts only after `0x00FE` (Exit Config), streaming `13`-byte `F4 F3 F2 F1 03 00 03 <progress:2B LE> F8 F7 F6 F5` frames. **PDF discrepancy:** the 2-byte `progress` field is integer percent `5..100` (`0x0005`..`0x0064`), **not** `progress * 100` (`500..10000`).
  - **`0x0072`/`0x0073` Trigger & `0x0076`/`0x0077` Hold thresholds (`2.2.10`–`2.2.13`):** Verified on hardware. Both full 16-gate and partial (e.g., 1–2 gate) reads/writes succeed (`00 00` ACK) and persist on readback. Threshold values are small integers (e.g., `28`–`45`).
  - **`0x0011` Serial number (`2.2.6`):** Verified on hardware. Returns `24`-byte ACK (`0E 00` = `14` intra-frame bytes): `11 01 00 00` + `08 00` length (`8`) + 8-byte ASCII SN (`"12345678"`). (`0x0010` write SN not tested.)
  - **`2.1` Standard data (`0x01`) energy values (`64` bytes):** Verified on hardware. `80`-byte frame (`46 00` = `70` intra-frame bytes) carries `16 × uint32` LE raw energy values (observed `0`–`72708`, vs. `28`–`45` thresholds). `[10..11]` reserved bytes observed as `00 00` and `46 00`.

---

### 1.3. LD2410C Firmware Behavior & Undocumented Fields

- **[ ] LD2410C Reboot Requirements for `0x0060` and `0x00AD`**
  - **Conflict:** The LD2410C PDF explicitly requires a reboot for `0x00A1`, `0x00A2`, `0x00A4`, and `0x00AA`, and does **not** require a reboot for `0x0060` (max gates/timeout) or `0x00AD` (light/OUT control). `ld2410-configurator` does not reboot after `0x0060`. ESPHome (`ld2410.cpp`) sends `0x00A3` (Restart) after both `0x0060` and `0x00AD`.
  - **Need to resolve:** Test on LD2410C hardware whether `0x0060` and `0x00AD` take effect immediately on `0x00FE` or require a reboot.

- **[ ] LD2410C Gates `0` & `1` Stationary Sensitivity Mutability (`0x0064` & Table 7)**
  - **Conflict:** PDF Table 7 marks stationary sensitivity for gates `0` and `1` as `-(not settable)`, and `ld2410-configurator` disables those two UI fields (`sensitivities.ts`). ESPHome (`number.py`) exposes configurable `0..100` stationary thresholds for all 9 gates `g0`–`g8`.
  - **Need to resolve:** Verify on hardware whether setting gate `0` or `1` stationary sensitivity via `0x0064` is stored/honored or ignored by LD2410C firmware.

- **[ ] LD2410C Background Noise Correction (`0x000B` / `0x001B`) Firmware Gate & Error Handling**
  - **Inconsistency:** The V1.07 PDF documents `0x000B`/`0x001B` with no firmware version caveat. ESPHome restricts them to **V2.44+** (`BG_CORRECTION_MIN_MAJOR = 2, BG_CORRECTION_MIN_MINOR = 0x44`), noting older firmware silently drops `0x000B`/`0x001B` without ACK/NAK, and notes that `0x001B` returns `0x00` both before calibration starts and after emitting a `0x06` fail periodic frame.
  - **Need to resolve:** Confirm exact firmware version threshold (`V2.44` vs. earlier V1.07+ builds — note the PDF cover says `V1.07` `2024-8-5` and Rev `1.08` `2024-11-22`, yet `0x000B`/`0x001B` were added in Rev `1.07`).

- **[ ] LD2410C `0x00AD` / `0x00AE` Reserved 4th Byte**
  - **Gap:** Command value and query ACK carry 4 bytes (`{mode, threshold, out_level, 0x00}`), where byte 4 (`0x00`) is undocumented in Table 9 and ignored by ESPHome (`frame[13]`). Confirm it is always `0x00` / reserved.

- **[ ] LD2410C `0x00A0` Firmware Version Decoding Edge Cases**
  - **Inconsistency:** The PDF itself shows `07 01 16 15 09 22` (`V1.07.22091516`) with a mismatched caption (`V1.02.22062416`), while ESPHome (`ld24xx.h`) confirms BCD/hex formatting (`%u.%02X.%02X%02X%02X%02X`, e.g. `0x44` -> `2.44`). Verify on LD2410C hardware whether `version[1]` (major) is decimal (`%u`) or BCD (`%02X`) and whether `version[0]` (minor) is always BCD (`%02X`).

---

### 1.4. LD2450 Unverified Persistence & Legacy Framing

- **[ ] LD2450 `0x0080` / `0x0090` Power-Off Persistence**
  - **Gap:** ESPHome confirms single-target (`0x0080`) and multi-target (`0x0090`) modes apply immediately without reboot. Unlike `0x00A1`, `0x00A4`, and `0x00C2`, the LD2450 V1.03 PDF does not specify whether `0x0080`/`0x0090` persist across power cycles. Verify on hardware.

- **[ ] LD2450 Legacy `"Advanced Mode"` (`0xAA 0x55`) in `esp32-radar-tracker`**
  - **Inconsistency:** `references/esp32-radar-tracker/circuitpython/legacy/` references an `"Advanced Mode"` `0xAA 0x55` binary frame header alongside `AA FF 03 00`, which does not appear in LD2450 V1.03 or ESPHome `ld2450`. Confirm whether any LD2450 firmware emits `0xAA 0x55` or whether that was an unrelated sensor/experiment in `esp32-radar-tracker`.

---

## 2. Open Design Decisions for `hlkradar-config`

- **[~] LD2450 Azimuth Angle Sign Convention (`atan2(-x, y)` vs. `atan2(+x, y)`)**
  - **Conflict:** ESPHome (`ld2450.cpp`) computes `atan2f(-x, y)` (`+X` -> negative angle, `-X` -> positive angle, matching Hi-Link Figure 3's `+X` left / `-X` right plot). `esp32-radar-tracker` computes `atan2(+x, y)` (`-X` -> negative angle, `+X` -> positive angle, matching standard `+X` right coordinates).
  - **Decision needed:** Standardize coordinate-axis direction and angle sign in `hlkradar-config`'s LD2450 visualizer and API.

- **[~] LD2450 Speed Unit & Stationary Deadband**
  - **Conflict:** Wire protocol and `esp32-radar-tracker` use `cm/s` (with `±5 cm/s` deadband for `STATIC` in `docs/index.html`). ESPHome multiplies by `10` to publish `mm/s` with no deadband (`0` = `"Stationary"`).
  - **Decision needed:** Decide API/display units (`cm/s` vs. `mm/s` vs. `m/s`) and optional stationary deadband.

- **[~] LD2450 Zone Vertex Ordering & Empty-Slot Predicate**
  - **Conflict:** Wire protocol (`0x00C1`/`0x00C2`) accepts any two diagonal corners (PDF example uses `X1 = +1000 > X2 = -1000`), whereas ESPHome's local `count_targets_in_zone_()` requires `x1 < x2 && y1 < y2` (strict `<`). For empty slots, `esp32-radar-tracker` checks `x == 0 && y == 0`, while ESPHome checks `(uint16_t) sqrtf(x^2 + y^2) == 0`.
  - **Decision needed:** Normalize corners `(min, max)` on host-side containment checks/UI, and check `x === 0 && y === 0` (plus `0x0000` vs `0x8000` zero handling) consistently.

- **[~] LD2410C Engineering Mode Pre-V1.06 vs. V1.06+ Frame Length (`43` vs. `45` bytes)**
  - **Conflict:** ESPHome hardcodes `ENGINEERING_FRAME_MIN = 45`, rejecting older pre-V1.06 43-byte frames that lack the `M = 2` retained light/`OUT` bytes (`[37..38]`).
  - **Decision needed:** Parse dynamically using the frame's `Length of data` field (`33` intra-frame bytes -> `43` total without light/`OUT`; `35` intra-frame bytes -> `45` total with `[37]` light and `[38]` `OUT`).

- **[~] LD2410S Unoccupied Distance Display**
  - **Behavior:** LD2410S keeps transmitting the last measured target distance after the target leaves (`state <= 1`). ESPHome replaces the published distance with `0` when `state <= 1`.
  - **Decision needed:** Decide whether `hlkradar-config` masks distance to `0` / `—` when unoccupied or shows the raw last-reported cm alongside target state.

- **[~] Serial Default Baud Rate & Command Pacing Across Models**
  - **Conflict:** `lib/types.ts` defaults `DEFAULT_SERIAL_OPTIONS.baudRate` to `115200` (matches LD2410S, **fails** on LD2410C & LD2450 factory default `256000`). Neither LD2410C nor LD2450 has a baud-rate query command. Command pacing also differs across implementations: `50 ms` (ESPHome LD2410/LD2450), `200 ms` (`ld2410-configurator`), `300 ms` + `300 ms` ACK timeout (ESPHome LD2410S).
  - **Decision needed:** Implement per-model default baud rates (`115200` for LD2410S, `256000` for LD2410C/LD2450) + optional auto-baud probe (`256000` / `115200` / Table 6 rates), and adopt queue-based ACK-driven pacing with per-model timeouts.

- **[~] `0x00A5` MAC Query When Bluetooth Is Off (`NO_MAC` Sentinel)**
  - **Behavior:** Per ESPHome `ld24xx::NO_MAC`, both LD2410C and LD2450 return ACK status `00 00` with dummy MAC `08 05 04 03 02 01` when Bluetooth is disabled, and valid radar BLE MACs may have the multicast bit set.
  - **Decision needed:** Handle `08:05:04:03:02:01` as "Bluetooth disabled" in `hlkradar-config` UI/state (and do not reject multicast-bit MACs).

---

## 3. Cross-Model Protocol Conflicts (Shared Parser / Driver Risks)

Even though all three modules share the `FD FC FB FA <len:2B LE> <cmd:2B LE> ... 04 03 02 01` command wrapper, protocol reuse is **not** uniform:

| Feature / Field | LD2410S (V1.00) | LD2410C (V1.07) | LD2450 (V1.03) | Driver Conflict Risk |
|---|---|---|---|---|
| **Default UART baud** | `115200` (fixed; no `0x00A1`) | `256000` (`9600`–`460800` via `0x00A1`) | `256000` (`9600`–`460800` via `0x00A1`) | Auto-detection must probe `256000` & `115200` |
| **Firmware version cmd** | `0x0000` (`08 00` PDF vs. `0E 00` ESPHome; `%u.%u.%u` LE `uint16`) | `0x00A0` (`0C 00`, type `0x0001`, BCD `%u.%02X.%08X`) | `0x00A0` (`0C 00`, type `0x0000`, BCD `%u.%02X.%08X`) | **Different command word, payload size, & version encoding** |
| **Report frame header/tail** | Minimal: `6E ... 62` (`5B`, default)<br>Standard: `F4 F3 F2 F1 ... F8 F7 F6 F5` | `F4 F3 F2 F1 ... F8 F7 F6 F5` (`02 AA ... 55 00` or `01 AA ... 55 00`) | `AA FF 03 00 ... 55 CC` (`30B`, no length field) | **Data type `0x01` inside `F4 F3 F2 F1` collides:** Standard (`80B`) on LD2410S vs. Engineering (`45B`) on LD2410C |
| **Target state values** | `0`/`1` = no target, `2`/`3` = target | `0` = none, `1` = moving, `2` = still, `3` = both, `4`–`6` = bg noise | Per-target `X, Y, Speed, Res` (empty = all `0`) | **Incompatible state semantics** (`0x01` = no one on LD2410S vs. moving on LD2410C) |
| **Distance gates / range** | `16` gates (`0`–`15` thresholds; `0`–`16` min/max), `0.7 m`/gate | `9` gates (`0`–`8`, max config `2`–`8`), `0.75 m` (`0x0000`) or `0.2 m` (`0x0001`) | Cartesian `X, Y` (`mm`), `uint16` gate resolution (`mm`) | Different gate counts, indexing, & resolution commands |
| **Signed integer encoding** | Unsigned | Unsigned | **Two formats in one chip:** two's complement `int16` (`0x00C1`/`0x00C2` zones) vs. sign-magnitude `bit15=1 -> +` (`2.3` target output) | **High bug risk** if reusing one `readInt16` helper on LD2450 |
| **Config ACK buffer size** | `0x0080` (`128`B) in PDF table | `0x0040` (`64`B) | `0x0040` (`64`B) | Must respect per-device buffer limits |
| **Built-in BLE** | None (UART only) | `0xFFF0`/`0xFFF1`/`0xFFF2`; `0x00A4`/`A5`/`A8`/`A9` | `0x00A4`/`A5`; GATT UUIDs & auth **undocumented** | Cannot share one BLE profile without LD2450 scan |

---

## 4. Known Bugs in Reference Implementations (Do Not Port)

- **[!] `ld2410-configurator` ([decode.ts](../references/ld2410-configurator/src/ld2410/decode.ts)):**
  - **Engineering energy offset bug:** Reads `vals[17 + i]` and `vals[26 + i]` instead of `19 + i` and `28 + i`, misinterpreting the 2 max-gate bytes (`[17..18]`) as motion gates `0`–`1`, dropping still gates `7`–`8`, and ignoring `[37]` (light) & `[38]` (`OUT`).
  - **Firmware version decimal math bug (`0x00A0`):** Multiplies BCD bytes as base-10 (`vals[13] + vals[12]*1e-2` and `vals[17]*1e6 + ...`), corrupting any byte `>= 0x0A` (e.g. `2.44` -> `2.68`, `22091516` -> `34092122`).
  - **ACK status check bug (`0x0064`, `0x00A3`):** Checks `vals[7] === 0x0` (ACK word high byte `0x01`) instead of `vals[8] + vals[9] === 0`, causing valid ACKs to decode as `"FAILURE"`.
  - **Unchecked ACK status (`0x00FE`, `0x00A0`, `0x00A5`):** Hardcodes `status: "SUCCESS"` without inspecting `vals[8..9]`.
  - **MAC formatting & `NO_MAC` omission (`0x00A5`):** Calls `.toString(16).toUpperCase()` without `.padStart(2, "0")` (dropping leading zeros) and does not detect `08:05:04:03:02:01`.
  - **Naive serial framing ([serial.ts](../references/ld2410-configurator/src/communication/serial.ts#L72-L87)):** Relies on `bufferDebounce(3)` timing instead of header/length/footer frame parsing, which will break across fragmented chunks or BLE notifications.

- **[!] Vendor LD2450 C Parsing Snippet ([2450 serial port parsing code representation.md](./ld2450/2450%20serial%20port%20parsing%20code%20representation.md)):**
  - Fails to negate `x_distance` in the `else` (negative `X`) branch.
  - Subtracts `0x8000` unconditionally from `y_distance`, underflowing `0x0000` empty target slots to `0x8000` (`32768`).
  - Has off-by-one array bounds (`rec_buf[i + 1]` unchecked; `i + 6 < ret` before reading `rec_buf[i + 7]`).
  - Checks only `0xAA 0xFF` and reads only Target 1's `X`/`Y`.

- **[!] ESPHome `ld2450` Local Zone Counter (`count_targets_in_zone_` in `ld2450.cpp`):**
  - Evaluates `target.x > zone.x1 && target.x < zone.x2 && target.y > zone.y1 && target.y < zone.y2` without normalizing `(x1, x2)` / `(y1, y2)` and regardless of `zone_type_`.

---

## 5. Already Cleared Up (PDF Discrepancies)

For traceability, these source PDF errors/ambiguities were resolved by cross-checking ESPHome and `references/` and are already updated in the individual manual files:

| Model | PDF Discrepancy | Cleared-Up Resolution |
|---|---|---|
| **LD2410S** | Distance gates `1~16` / `0~16` unit listed as `-`; frequency listed as `0.5~8 Hz` vs. `5` on wire | `0.7 m` per gate (`0–11.2 m`); `0.1 Hz` (`dHz`) wire units |
| **LD2410S** | Table 1-2 prints `J1Pin1`–`J1Pin5` for header `J2` | Copy-paste typo in PDF; belongs to header `J2` |
| **LD2410C** | Section 1.2.2 max gate `1`–`8` vs. Section 2.2.3 `2~8` | Valid configurable max distance gate range is `2~8` |
| **LD2410C** | `0x00A0` ACK table omits `A0 01`, flips `00 01` BE, captions `V1.02.22062416` | Full `22`-byte frame (`0C 00`) with `A0 01`, `01 00` LE, BCD `V1.07.22091516` |
| **LD2410C** | `0x00A2` prose says `"non-factory values"` | Translation error; restores factory defaults |
| **LD2410C** | `0x00A8`/`0x00A9` duplicate `48 69` in Send tables & say `"small end order"` | Exact 6 ASCII bytes in normal order (`48 69 4C 69 6E 6B`), length `08 00` |
| **LD2410C** | `0x00AA` prose says `0x0001 = 0.75m` & ACK table prints `A1 01` | `0x0000 = 0.75m` (default), `0x0001 = 0.2m`, ACK word `AA 01` |
| **LD2410C** | `0x00AD` body heading prints `Query distance resolution setting`; Table 9 duplicated | Copy-paste heading/numbering typos in PDF |
| **LD2410C** | Engineering example p.24 drops 2 gate bytes & prints `60`/`01` vs. raw `03`/`05` | `45`-byte frame (`23 00`): `[17..18]` max gates, `9` motion `[19..27]`, `9` still `[28..36]`, `[37]` light, `[38]` `OUT` |
| **LD2410C & LD2450** | `0x00A4` prose writes `0x0100` for Bluetooth ON while table sends `01 00` | Little-endian `0x0001` (`01 00`) = ON, `0x0000` (`00 00`) = OFF |
| **LD2410C & LD2450** | `0x00A5` prose says `1B (0x00) + 3B MAC` | `0A 00` (`20` bytes total) containing 6-byte big-endian MAC (`08 05 04 03 02 01` when BT off) |
| **LD2450** | Table 10 calls X/Y/speed `"signed int 16"` | 16-bit sign-magnitude (`bit 15 == 1` positive, `0` negative); `0x0000` & `0x8000` both -> `0` |
| **LD2450** | Minor PDF typos (`ICLM_MTT.exe` "LD2410", "Tables 1–4", "unfactory", skipped `Figure 2`, duplicated Section 2.4 prose) | Confirmed typographical carryovers in PDF |
