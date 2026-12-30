import { anchorOffset, type AnchorName, type Point } from "./anchors";
import { hasSprite } from "./atlas";
import type { SpriteId } from "./atlas.data";
import type { AvatarConfig } from "./config";

/** Bottom to top. A layer only ever adds pixels on top; it never edits the ones below. */
export const LAYER_ORDER = [
    "torso",
    "hairBack",
    "clothing",
    "neck",
    "collar", // the part of the garment that folds over the lower neck
    "head",
    "ears",
    "marks",
    "facialHair",
    "brows",
    "eyes",
    "nose",
    "mouth",
    "earrings", // below the front hair, so long hair can cover them
    "hairFront",
    "glasses",
    "headwear",
] as const;

export type LayerName = (typeof LAYER_ORDER)[number];

export interface Layer {
    readonly name: LayerName;
    readonly sprite: SpriteId;
    readonly offset: Point;
    /** Pixels under this mask are skipped while drawing. The sprite itself is untouched. */
    readonly hiddenBy?: SpriteId;
    /** Draw only where the head or hair is, so a headband follows any hairstyle. */
    readonly onHeadOnly?: boolean;
}

const ORIGIN: Point = { x: 0, y: 0 };

/** Picks the sprites for a config, in drawing order. Each layer reads only its own fields. */
export function resolveLayers(config: AvatarConfig): Layer[] {
    const layers: Layer[] = [];
    const add = (name: LayerName, id: string, extra: Partial<Layer> = {}) => {
        if (hasSprite(id)) layers.push({ name, sprite: id, offset: ORIGIN, ...extra });
    };
    const feature = (name: LayerName, id: string, anchor: AnchorName) => add(name, id, { offset: anchorOffset(config.faceShape, anchor) });
    const hatMask = (side: "front" | "back"): Partial<Layer> => {
        const id = `mask/${config.headwear}/${side}`;
        return hasSprite(id) ? { hiddenBy: id } : {};
    };

    add("torso", `torso/${config.body}`);
    add("hairBack", `hairBack/${config.hair}`, hatMask("back"));
    add("clothing", `clothing/${config.clothing}/${config.body}`);
    add("neck", `neck/${config.body}`);
    add("collar", `collar/${config.clothing}/${config.body}`);
    add("head", `head/${config.faceShape}`);
    feature("ears", "ears/default", "ears");
    if (config.freckles) feature("marks", "marks/freckles", "nose");
    feature("facialHair", `facialHair/${config.facialHair}`, "jaw");
    feature("brows", `brows/${config.brows}`, "brows");
    feature("eyes", `eyes/${config.eyes}`, "eyes");
    feature("nose", `nose/${config.nose}`, "nose");
    feature("mouth", `mouth/${config.mouth}`, "mouth");
    feature("earrings", `earrings/${config.earrings}`, "ears");
    add("hairFront", `hairFront/${config.hair}`, hatMask("front"));
    feature("glasses", `glasses/${config.glasses}`, "eyes");
    const bald = `headwear/${config.headwear}@bald`;
    add("headwear", config.hair === "none" && hasSprite(bald) ? bald : `headwear/${config.headwear}`, { onHeadOnly: config.headwear === "headband" });
    return layers;
}
