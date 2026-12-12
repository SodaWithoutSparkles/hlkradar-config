# HLK-LD2450 Serial Port Parsing Code Representation

- **Model:** HLK-LD2450
- **Source:** [2450 serial port parsing code representation.pdf](./2450%20serial%20port%20parsing%20code%20representation.pdf)
- **Related Protocol Specification:** [LD2450 serial port communication protocol V1.03.md](./LD2450%20serial%20port%20communication%20protocol%20V1.03.md) ([Section 2.3 Radar data output protocol](./LD2450%20serial%20port%20communication%20protocol%20V1.03.md#23-radar-data-output-protocol) & [Implementation Cross-Check](./LD2450%20serial%20port%20communication%20protocol%20V1.03.md#implementation-cross-check-esphome--esp32-radar-tracker))

---

## Reference C Parsing Snippet

The source PDF consists of a single page containing the following C snippet (transcribed verbatim from page 1):

```c
ret = tls_uart_read(TLS_UART_1, (u8 *)rec_buf, len); /* 读取串口的数据 存放到
rec_buf*/
if (ret <= 0)
{
    break;
}
// 解析数据 rec_buf       ret=30
for (int i = 0; i < ret; i++)
{
    if (rec_buf[i] == 0xAA && rec_buf[i + 1] == 0xFF)
    {
        if (i + 6 < ret)
        {
            // 解析x和y距离
            u16 x_distance = rec_buf[i + 4] | (rec_buf[i + 5] << 8);
            u16 y_distance = rec_buf[i + 6] | (rec_buf[i + 7] << 8);

            // 检查x_distance的最高位
            if (rec_buf[i + 5] & 0x80)
            {
                // x_distance最高位为1，表示正数，减去最高位的1。y永远为正直接减去0x8000
                x_distance -= 0x8000;
                y_distance -= 0x8000;
                // 输出距离
                printf("x:%d,y:%d\r\n", x_distance, y_distance);
            }
            else // 最高位为0 表示x负距离。y永远为正直接减去0x8000
            {
                y_distance -= 0x8000;
                // 输出距离
                printf("x:%d,y:%d\r\n", x_distance, y_distance);
            }

            // 偏移索引以跳过已处理的数据
            i += 7;
        }
    }
}
```

> **Transcriber note (comment translations):**
> - `/* 读取串口的数据 存放到 rec_buf*/` — Read serial port data and store into `rec_buf`
> - `// 解析数据 rec_buf       ret=30` — Parse data in `rec_buf`, `ret=30` (30-byte target report frame)
> - `// 解析x和y距离` — Parse `x` and `y` distances
> - `// 检查x_distance的最高位` — Check the highest bit (MSB, bit 15) of `x_distance`
> - `// x_distance最高位为1，表示正数，减去最高位的1。y永远为正直接减去0x8000` — When the highest bit of `x_distance` is `1`, it indicates a positive value: subtract the MSB (`0x8000`). `y` is always positive, so directly subtract `0x8000`.
> - `// 输出距离` — Output distance
> - `// 最高位为0 表示x负距离。y永远为正直接减去0x8000` — When the highest bit is `0`, it indicates a negative `x` distance. `y` is always positive, so directly subtract `0x8000`.
> - `// 偏移索引以跳过已处理的数据` — Offset the loop index to skip the processed data

> **Transcriber note (implementation observations in source snippet):** The snippet above is preserved verbatim from the vendor PDF and exhibits several simplifications/bugs if reused directly in production:
> 1. **Negative `x_distance` not negated:** In the `else` branch (highest bit `0`, meaning negative X per [Section 2.3](./LD2450%20serial%20port%20communication%20protocol%20V1.03.md#23-radar-data-output-protocol)), `x_distance` is an unsigned `u16` and is printed directly with `%d` without computing `0 - x_distance` (so `-782 mm` would print as `782`).
> 2. **Bounds checks:** `rec_buf[i + 1]` is read before checking `i + 1 < ret`, and `if (i + 6 < ret)` allows `i + 7 == ret`, which reads one byte past `ret - 1` when accessing `rec_buf[i + 7]`.
> 3. **Empty / non-positive `y_distance`:** `y_distance -= 0x8000` assumes Target 1 is present and has bit 15 set (`>= 0x8000`); an empty target slot (`00 00`) underflows unsigned `u16` to `0x8000` (`32768`).
> 4. **Partial frame parsing:** The snippet checks only the first two header bytes (`0xAA`, `0xFF`) rather than the full 30-byte frame (`AA FF 03 00 ... 55 CC`), and only extracts Target 1's X and Y coordinates (omitting Target 1's speed and distance resolution, as well as Targets 2 and 3).
> 5. **Verified production alternatives:** For full 30-byte frame validation and proper sign-magnitude decoding across all 3 targets (handling negative `X`, `0x0000`/`0x8000` zero encodings, speed, and distance resolution), see ESPHome's `decode_coordinate()` / `decode_speed()` (`ld2450.cpp`) and `esp32-radar-tracker`'s `decodeSigned16()` ([HLK_LD2450.h](../../references/esp32-radar-tracker/arduino/HLK_LD2450.h)) / `decode_signed16()` ([ld2450.py](../../references/esp32-radar-tracker/circuitpython/ld2450.py)), summarized in [Implementation Cross-Check (ESPHome & esp32-radar-tracker)](./LD2450%20serial%20port%20communication%20protocol%20V1.03.md#implementation-cross-check-esphome--esp32-radar-tracker).
