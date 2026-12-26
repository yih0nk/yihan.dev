import fs from "fs";
import path from "path";

export interface ImageSize {
  width: number;
  height: number;
}

/** The pixel size of a PNG or JPEG under /public, read from its header so next/image can keep the ratio. */
export function publicImageSize(src: string): ImageSize | null {
  const file = path.join(process.cwd(), "public", src);
  if (!fs.existsSync(file)) return null;
  const data = fs.readFileSync(file);

  // PNG: an 8-byte signature, then the IHDR chunk carries both as 32-bit numbers
  if (data.subarray(1, 4).toString("latin1") === "PNG") {
    return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
  }

  // JPEG: walk the segments to the start-of-frame marker
  if (data[0] === 0xff && data[1] === 0xd8) {
    let at = 2;
    while (at + 9 < data.length && data[at] === 0xff) {
      const marker = data[at + 1];
      const frame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
      if (frame) return { width: data.readUInt16BE(at + 7), height: data.readUInt16BE(at + 5) };
      at += 2 + data.readUInt16BE(at + 2);
    }
  }
  return null;
}
