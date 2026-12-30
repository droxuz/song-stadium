import { SPRITE_SIZE } from "./atlas.data";
import { composeAvatar } from "./compose";
import { avatarCode, type AvatarConfig } from "./config";

const CACHE_LIMIT = 200;
const bitmaps = new Map<string, HTMLCanvasElement>();

/** The avatar at its native size, built once per distinct config. Least recently used avatars drop out first. */
export function getAvatarBitmap(config: AvatarConfig): HTMLCanvasElement {
    const code = avatarCode(config);
    let bitmap = bitmaps.get(code);
    if (bitmap) {
        bitmaps.delete(code);
    } else {
        bitmap = document.createElement("canvas");
        bitmap.width = bitmap.height = SPRITE_SIZE;
        bitmap.getContext("2d")!.putImageData(new ImageData(composeAvatar(config), SPRITE_SIZE, SPRITE_SIZE), 0, 0);
        if (bitmaps.size >= CACHE_LIMIT) bitmaps.delete(bitmaps.keys().next().value!);
    }
    bitmaps.set(code, bitmap);
    return bitmap;
}
