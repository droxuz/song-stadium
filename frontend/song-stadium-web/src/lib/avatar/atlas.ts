import { SPRITES, SPRITE_SIZE, type SpriteId } from "./atlas.data";

const decoded = new Map<SpriteId, Uint8Array>();

export function hasSprite(id: string): id is SpriteId {
    return Object.hasOwn(SPRITES, id);
}

/** Palette indices for one sprite, SPRITE_SIZE squared, row by row. Decoded once, then shared: treat it as read-only. */
export function getSprite(id: SpriteId): Uint8Array {
    const cached = decoded.get(id);
    if (cached) return cached;
    const bytes = atob(SPRITES[id]);
    const pixels = new Uint8Array(SPRITE_SIZE * SPRITE_SIZE);
    for (let i = 0, at = 0; i < bytes.length; i += 2) {
        const run = bytes.charCodeAt(i);
        pixels.fill(bytes.charCodeAt(i + 1), at, at + run);
        at += run;
    }
    decoded.set(id, pixels);
    return pixels;
}
