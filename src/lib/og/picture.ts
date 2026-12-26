import { readFile } from "fs/promises";
import path from "path";

import { publicImageSize } from "@/lib/imageSize";

/** The most room a picture gets on a share card. */
const ROOM = { width: 500, height: 430 };

/** A picture under /public as a data URL at the size it is drawn, since Satori cannot read a path. */
export async function ogPicture(src: string) {
  const size = publicImageSize(src);
  if (!size) return null;
  const data = await readFile(path.join(process.cwd(), "public", src));
  const fit = Math.min(ROOM.width / size.width, ROOM.height / size.height);
  return {
    url: `data:image/${/\.png$/i.test(src) ? "png" : "jpeg"};base64,${data.toString("base64")}`,
    width: Math.round(size.width * fit),
    height: Math.round(size.height * fit),
  };
}
