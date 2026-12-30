import { getSprite } from "./atlas";
import { SPRITE_SIZE } from "./atlas.data";
import type { AvatarConfig } from "./config";
import { resolveLayers, type Layer } from "./layers";
import { buildPalette } from "./palettes";

const HEAD_LAYERS = new Set(["hairBack", "head", "ears", "hairFront"]);

/** Stacks layers into one grid of palette indices. 0 is transparent. */
export function compositeLayers(layers: readonly Layer[]): Uint8Array {
    const size = SPRITE_SIZE, out = new Uint8Array(size * size), headArea = new Uint8Array(size * size);
    for (const layer of layers) {
        const pixels = getSprite(layer.sprite), mask = layer.hiddenBy && getSprite(layer.hiddenBy);
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                const index = pixels[y * size + x];
                const tx = x + layer.offset.x, ty = y + layer.offset.y, target = ty * size + tx;
                if (!index || tx < 0 || ty < 0 || tx >= size || ty >= size) continue;
                if (mask?.[target] || (layer.onHeadOnly && !headArea[target])) continue;
                out[target] = index;
                if (HEAD_LAYERS.has(layer.name)) headArea[target] = 1;
            }
        }
    }
    return out;
}

/** The finished avatar as SPRITE_SIZE x SPRITE_SIZE RGBA. Pure: no canvas, no randomness, works on a server too. */
export function composeAvatar(config: AvatarConfig): Uint8ClampedArray<ArrayBuffer> {
    const indices = compositeLayers(resolveLayers(config)), palette = buildPalette(config);
    const rgba = new Uint8ClampedArray(indices.length * 4);
    indices.forEach((index, i) => rgba.set(palette.subarray(index * 4, index * 4 + 4), i * 4));
    return rgba;
}
