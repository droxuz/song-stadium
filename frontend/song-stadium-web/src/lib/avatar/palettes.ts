import type { AvatarConfig } from "./config";
import { PALETTE_SLOTS } from "./atlas.data";

/** outline, deep shadow, shadow, half shadow, base, light, highlight. Lips: line, upper, lower, light. */
export const SKIN_PALETTES = {
    ivory: { tones: ["#8b3e3d", "#c97366", "#e1947e", "#f1b194", "#fdcfab", "#fdd7b8", "#fedec6"], lips: ["#b2405c", "#eea391", "#de837d", "#de837d"] },
    peach: { tones: ["#7b2c22", "#ba5b47", "#df876a", "#f5ab87", "#fec89f", "#fed1ae", "#fedabe"], lips: ["#ea6855", "#ea846c", "#e7826a", "#fa9779"] },
    rose: { tones: ["#623c33", "#914c37", "#ca7256", "#f0a27e", "#fec397", "#fecda8", "#fed6b8"], lips: ["#b25442", "#d68268", "#e28c72", "#f09678"] },
    tan: { tones: ["#4e201d", "#843e2b", "#b26040", "#d28254", "#e49d68", "#e8ad80", "#edbc98"], lips: ["#94482e", "#aa5537", "#be694b", "#be694b"] },
    bronze: { tones: ["#6d4133", "#914f38", "#b16642", "#cd8153", "#df9662", "#e5a674", "#e9b689"], lips: ["#734232", "#96553a", "#af5f3c", "#af5f3c"] },
    honey: { tones: ["#3e1f1c", "#6b2b24", "#9d4d33", "#bd6a40", "#d4834a", "#da935f", "#e4ae80"], lips: ["#912d1c", "#a03c2d", "#c35a37", "#c85f3c"] },
    umber: { tones: ["#4f2220", "#7d372b", "#934630", "#9b4d36", "#aa5c3c", "#b66846", "#bc6e4e"], lips: ["#6c2420", "#7d2e24", "#be503c", "#be503c"] },
    espresso: { tones: ["#40201b", "#633125", "#7a3e2c", "#874832", "#9b5638", "#ab7158", "#bb8c78"], lips: ["#5c201e", "#6e322a", "#aa624c", "#aa624c"] },
} as const;

/** outline, deep shadow, shadow, base, highlight, shine. Brows: dark, soft. */
export const HAIR_PALETTES = {
    jet: { tones: ["#24151a", "#27171e", "#2c1714", "#2d1a1e", "#3b2526", "#4a2a29"], brow: ["#25161b", "#29171a"] },
    black: { tones: ["#27161b", "#2c1a1e", "#382426", "#412a2c", "#4f3332", "#62423e"], brow: ["#29181c", "#311e21"] },
    espresso: { tones: ["#27181c", "#322024", "#3c292b", "#493233", "#5a3f3e", "#62423e"], brow: ["#2c1c1f", "#362427"] },
    brown: { tones: ["#351c18", "#43231c", "#593022", "#693a28", "#7e482f", "#955939"], brow: ["#3b1f1a", "#4c281f"] },
    ginger: { tones: ["#712a1f", "#863220", "#a04026", "#bb552c", "#d26c32", "#f09046"], brow: ["#7b2e20", "#913822"] },
    blonde: { tones: ["#844b2d", "#995e33", "#b57a41", "#d59a56", "#eebc6b", "#fcda8e"], brow: ["#703e24", "#985a36"] },
    silver: { tones: ["#3b2d2b", "#4b3b38", "#5e4e4a", "#72645f", "#877973", "#a79b94"], brow: ["#423331", "#53433f"] },
    lilac: { tones: ["#64385e", "#7d4e7b", "#9a6695", "#b67fae", "#cd97c2", "#e2b2d8"], brow: ["#341830", "#542e54"] },
} as const;

/** outline, deep shadow, shadow, base, light, highlight. */
export const CLOTHING_PALETTES = {
    olive: ["#2b3024", "#3f4d34", "#4d5c3d", "#667744", "#71804a", "#859455"],
    forest: ["#223c31", "#27523d", "#326949", "#407e55", "#5f9370", "#7da78b"],
    teal: ["#2a3a44", "#30585e", "#386c6e", "#448a85", "#629d99", "#80afac"],
    plum: ["#561a2e", "#6d223a", "#7b2840", "#933349", "#a45466", "#b67483"],
    red: ["#3d171b", "#542122", "#6d2224", "#832727", "#932929", "#b73130"],
    camel: ["#412519", "#5d3521", "#744526", "#8d5930", "#9c6133", "#a26a3c"],
    denim: ["#2e3546", "#374b62", "#415c75", "#4f708a", "#5e7c94", "#6b879d"],
    maroon: ["#471a23", "#551f29", "#63212a", "#7e2e37", "#8d3d47", "#a55a62"],
    charcoal: ["#1b191f", "#28262e", "#35333d", "#45434f", "#5a5866", "#777586"],
    cream: ["#6a5347", "#9a8170", "#bda48f", "#d9c5ae", "#e8d9c4", "#f6ecdc"],
} as const;

/** Second fabric: inner tee, grey hood, shirt under a vest, drawstrings. outline to light. */
export const INNER_PALETTES = {
    charcoal: ["#262525", "#2a262a", "#2f2832", "#312e37", "#3a3942"],
    grey: ["#453e42", "#5a565a", "#767676", "#958f8a", "#b6b2aa"],
    cream: ["#795845", "#95725b", "#a78469", "#ba987c", "#cfb093"],
    white: ["#7d7480", "#a59ca6", "#c9c1c8", "#e2dcdf", "#f7f1ee"],
} as const;

/** Hats and headbands. outline to highlight. */
export const HEADWEAR_PALETTES = {
    mustard: ["#70381a", "#80421b", "#9b561c", "#b56d1f", "#cb8322", "#e19c2b"],
    gold: ["#ad6b28", "#bf7c2f", "#d18f35", "#dea133", "#e6a63a", "#f7bf45"],
    red: ["#4a0f1c", "#651524", "#8a1c2c", "#ad2a37", "#c94045", "#e0675f"],
    navy: ["#141c33", "#1e2a4a", "#2a3b64", "#38507f", "#4c6a9b", "#6f8dba"],
    sage: ["#26362c", "#35493b", "#486350", "#5f7f67", "#7d9c82", "#a3bda3"],
    charcoal: ["#17151b", "#24222a", "#33313b", "#45434f", "#5b5967", "#7a7888"],
} as const;

/** iris dark, iris, iris light. */
export const EYE_PALETTES = {
    teal: ["#26343a", "#42686e", "#96bec6"],
    brown: ["#3a201a", "#70402a", "#ac7a56"],
    dark: ["#241a1c", "#4e4240", "#72625e"],
    violet: ["#483256", "#805888", "#d6b6d8"],
    blue: ["#384258", "#7092ae", "#b2ced6"],
    green: ["#26392c", "#4f7a54", "#a6c79a"],
    hazel: ["#3a2c1a", "#7c6233", "#bfa468"],
} as const;

/** frame dark, mid, glint. */
export const GLASSES_PALETTES = {
    steel: ["#4a3e3a", "#80746c", "#cec4ba"],
    black: ["#1c171c", "#3b343b", "#a39aa0"],
    gold: ["#7a4a1a", "#c78f35", "#f7d489"],
} as const;

const LASH = "#211418";
const EYE_WHITE = "#fff3e6";
const FIXED = { teeth: "#fcf2e6", mouth: "#5c1a22", gold: ["#d18f35", "#dea133", "#e6a63a", "#f7bf45"] } as const;

type RGB = readonly [number, number, number];

function rgb(hex: string): RGB {
    const value = parseInt(hex.slice(1), 16);
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function mix(from: string, to: string, amount: number): RGB {
    const a = rgb(from), b = rgb(to);
    return [0, 1, 2].map((i) => Math.round(a[i] * (1 - amount) + b[i] * amount)) as unknown as RGB;
}

/** Colour table for one avatar: palette index * 4 -> RGBA. Index 0 stays transparent. */
export function buildPalette(config: AvatarConfig): Uint8ClampedArray {
    const table = new Uint8ClampedArray(PALETTE_SLOTS.length * 4);
    const set = (slot: string, colour: string | RGB) => {
        const index = (PALETTE_SLOTS as readonly string[]).indexOf(slot);
        if (index < 1) throw new Error(`Unknown palette slot: ${slot}`);
        table.set([...(typeof colour === "string" ? rgb(colour) : colour), 255], index * 4);
    };
    const ramp = (group: string, names: readonly string[], colours: readonly string[]) =>
        names.forEach((name, i) => set(`${group}.${name}`, colours[i]));

    const skin = SKIN_PALETTES[config.skin];
    const hair = HAIR_PALETTES[config.hairColor];
    const [, deepSkin, , , baseSkin] = skin.tones;
    const hairShade = hair.tones[1];

    ramp("skin", ["outline", "deepShadow", "shadow", "halfShadow", "base", "light", "highlight"], skin.tones);
    ramp("lip", ["line", "upper", "lower", "light"], skin.lips);
    ramp("hair", ["outline", "deepShadow", "shadow", "base", "highlight", "shine"], hair.tones);
    ramp("brow", ["dark", "soft"], hair.brow);
    ramp("cloth", ["outline", "deepShadow", "shadow", "base", "light", "highlight"], CLOTHING_PALETTES[config.clothingColor]);
    ramp("inner", ["outline", "deepShadow", "shadow", "base", "light"], INNER_PALETTES[config.innerColor]);
    ramp("accent", ["outline", "deepShadow", "shadow", "base", "light", "highlight"], HEADWEAR_PALETTES[config.headwearColor]);
    ramp("gold", ["shadow", "base", "light", "highlight"], FIXED.gold);
    ramp("metal", ["dark", "mid", "light"], GLASSES_PALETTES[config.glassesColor]);
    ramp("eye", ["irisDark", "iris", "irisLight"], EYE_PALETTES[config.eyeColor]);
    set("eye.lash", LASH);
    set("eye.lashSoft", mix(LASH, deepSkin, 0.42));
    set("eye.white", EYE_WHITE);
    set("eye.whiteShade", mix("#beb0ae", baseSkin, 0.25));
    set("mouth.teeth", FIXED.teeth);
    set("mouth.inside", FIXED.mouth);
    // Facial hair and clipped sides are thin hair over skin, so both colours decide them.
    set("stubble.light", mix(baseSkin, hairShade, 0.2));
    set("stubble.dark", mix(baseSkin, hairShade, 0.4));
    set("stubble.heavy", mix(baseSkin, hairShade, 0.8));
    set("clipped.light", mix(baseSkin, hairShade, 0.35));
    set("clipped.dark", mix(baseSkin, hairShade, 0.6));
    return table;
}
