import { ASSETS, type AssetId } from "./assets";
import { CLOTHING_PALETTES, EYE_PALETTES, GLASSES_PALETTES, HAIR_PALETTES, HEADWEAR_PALETTES, INNER_PALETTES, SKIN_PALETTES } from "./palettes";

/** Everything needed to draw one avatar. */
export interface AvatarConfig {
    body: AssetId<"body">;
    faceShape: AssetId<"faceShape">;
    skin: keyof typeof SKIN_PALETTES;
    eyes: AssetId<"eyes">;
    eyeColor: keyof typeof EYE_PALETTES;
    brows: AssetId<"brows">;
    nose: AssetId<"nose">;
    mouth: AssetId<"mouth">;
    freckles: boolean;
    facialHair: AssetId<"facialHair">;
    hair: AssetId<"hair">;
    hairColor: keyof typeof HAIR_PALETTES;
    clothing: AssetId<"clothing">;
    clothingColor: keyof typeof CLOTHING_PALETTES;
    innerColor: keyof typeof INNER_PALETTES;
    glasses: AssetId<"glasses">;
    glassesColor: keyof typeof GLASSES_PALETTES;
    earrings: AssetId<"earrings">;
    headwear: AssetId<"headwear">;
    headwearColor: keyof typeof HEADWEAR_PALETTES;
}

const keys = <T extends object>(table: T) => Object.keys(table) as (keyof T)[];

/** Allowed values for every field, in display order. Saved codes hold positions in these lists, so add new values at the end. */
export const AVATAR_OPTIONS: { readonly [K in keyof AvatarConfig]: readonly AvatarConfig[K][] } = {
    body: ASSETS.body,
    faceShape: ASSETS.faceShape,
    skin: keys(SKIN_PALETTES),
    eyes: ASSETS.eyes,
    eyeColor: keys(EYE_PALETTES),
    brows: ASSETS.brows,
    nose: ASSETS.nose,
    mouth: ASSETS.mouth,
    freckles: [false, true],
    facialHair: ASSETS.facialHair,
    hair: ASSETS.hair,
    hairColor: keys(HAIR_PALETTES),
    clothing: ASSETS.clothing,
    clothingColor: keys(CLOTHING_PALETTES),
    innerColor: keys(INNER_PALETTES),
    glasses: ASSETS.glasses,
    glassesColor: keys(GLASSES_PALETTES),
    earrings: ASSETS.earrings,
    headwear: ASSETS.headwear,
    headwearColor: keys(HEADWEAR_PALETTES),
};

export const AVATAR_FIELDS = keys(AVATAR_OPTIONS);

/** The first character built and validated: the ginger reference portrait. */
export const DEFAULT_AVATAR: AvatarConfig = {
    body: "feminine", faceShape: "oval", skin: "peach",
    eyes: "round", eyeColor: "teal", brows: "soft", nose: "button", mouth: "smile", freckles: true, facialHair: "none",
    hair: "wavy", hairColor: "ginger",
    clothing: "sweater", clothingColor: "forest", innerColor: "cream",
    glasses: "none", glassesColor: "steel", earrings: "none", headwear: "none", headwearColor: "gold",
};

/** An avatar as option numbers in field order, e.g. "0-0-1-0-0-0-0-0-1-0-5-4-2-1-2-0-0-0-0-1". This is what is saved and sent to other players. */
export function avatarCode(config: AvatarConfig): string {
    return AVATAR_FIELDS.map((field) => AVATAR_OPTIONS[field].indexOf(config[field] as never)).join("-");
}

export function isAvatarCode(code: unknown): code is string {
    return typeof code === "string" && code.split("-").length === AVATAR_FIELDS.length;
}

/** Reads a code from anywhere. Numbers that match no option, and anything that is not a code, fall back to the default avatar. */
export function parseAvatar(code: unknown): AvatarConfig {
    const indexes = isAvatarCode(code) ? code.split("-").map(Number) : [];
    return Object.fromEntries(AVATAR_FIELDS.map((field, i) =>
        [field, AVATAR_OPTIONS[field][indexes[i]] ?? DEFAULT_AVATAR[field]])) as unknown as AvatarConfig;
}
