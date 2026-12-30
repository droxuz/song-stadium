import type { AssetId } from "./assets";

export interface Point { readonly x: number; readonly y: number }

export type AnchorName = "eyes" | "brows" | "nose" | "mouth" | "ears" | "jaw" | "crown";

/** Where the atlas draws each feature, in sprite pixels. New sprites must be drawn on these points. */
export const SPRITE_ANCHORS: Readonly<Record<AnchorName, Point>> = {
    eyes: { x: 26, y: 26 },
    brows: { x: 26, y: 21 },
    nose: { x: 24, y: 32 },
    mouth: { x: 26, y: 36 },
    ears: { x: 41, y: 29 },
    jaw: { x: 28, y: 41 },
    crown: { x: 30, y: 8 },
};

/** Where each face shape wants those features. All current shapes share one layout; a longer face would lower its mouth here. */
export const FACE_ANCHORS: Readonly<Record<AssetId<"faceShape">, Readonly<Partial<Record<AnchorName, Point>>>>> = {
    oval: {}, round: {}, heart: {}, square: {}, broad: {},
};

/** Whole-pixel shift that moves a feature from its atlas position to this face. */
export function anchorOffset(face: AssetId<"faceShape">, anchor: AnchorName): Point {
    const from = SPRITE_ANCHORS[anchor], to = FACE_ANCHORS[face][anchor] ?? from;
    return { x: Math.round(to.x - from.x), y: Math.round(to.y - from.y) };
}
