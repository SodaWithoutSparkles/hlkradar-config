# Architecture

The Vue application owns one active device session. Pinia holds the selected module, confirmed settings, draft, latest sample and the last 500 diagnostic events. The theme and last selected model are the only persisted preferences. Vue Router uses hash URLs so hosting requires no route rewrites.

```text
Connection form → transport factory → DeviceConnection
                                       ↓ onData
Monitor ← Sample ← sensor.decode ← Session ← Framer
                                     ↕
Settings → draft → sensor.write → command queue → DeviceConnection.send
                   sensor.read  ← matching ACK
```

## Transport

The original browser library lives in `src/core/transport/lib`. Only the factory knows browser connection options. Both serial and BLE bridge profiles speak the sensor's UART protocol. BLE splits writes into chunks and returns notifications of arbitrary size. Never infer message boundaries from those chunks.

The simulator implements the same connection API and emits framed reports and acknowledgements. ReplayConnection is a developer transport for time-ordered captures, with millisecond offsets and Uint8Array chunks. Use it with Session.connect and the sample hook. Replay is read-only and cannot service the app's initial settings queries.

## Protocol and session

Framer retains incomplete frames and checks headers, sizes and trailers before dispatch. Model modules choose the applicable report envelopes. The queue serializes configuration scopes and commands, matches ACK words and enforces timeouts. Each scope sends enable, executes model operations and attempts exit when the connection is still usable. A transport loss retires the queue. A timeout or partial send requires reconnection. Command success alone does not verify a settings change.

Model code handles payloads and converts distance to cm for presence samples, target coordinates and resolution to mm and speed to mm/s. The SVG plot displays metres with positive X to the left. Telemetry continues during a command if the radar sends reports.

## Editing

Fields define numeric bounds, steps, units, choices and read-only values. Device reads replace the snapshot and draft. Apply validates the draft, writes affected command groups and reads back values. Partial failures leave the draft available for export and block another Apply until a fresh read. The device may have accepted earlier commands. There is no hardware rollback.

Version 1 JSON uses `{ "version": 1, "model": "ld2410c", "settings": { "timeout": 30 } }`. Import overlays supplied fields on the snapshot and checks model, keys, bounds and read-only values. Imported settings only become a draft.

## Hardware acceptance

For each model repeat the simulator workflow using serial and a compatible bridge. Record firmware and bridge profile, compare reports and settings, apply one reversible change, verify after reconnect, restore it, then disconnect during a read to test recovery. Use diagnostic exports to create regression fixtures. Track unresolved behavior in the manual notes. Native BLE needs a separately verified profile and handshake before it can be exposed.
