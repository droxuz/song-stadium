// Pixel-art avatars, drawn from the head down to the elbows. An avatar is one option index per part;
// it is saved and sent to opponents as a short code such as "2-1-0-0-3-1-4-1".

import { BODIES, FACES, GEAR, HAIR, HEADS, TOPS, type Layer } from "./avatar-art";

/** A one-pixel-tall strip of a single colour. */
export interface AvatarRun { x: number; y: number; width: number; fill: string }
interface ColorOption { name: string; colors: [base: string, shade: string, light: string, deep: string, outline: string, shine: string] }
/** `behind` is drawn before the body, `front` after the head. A `hat` presses down the hair above its brim. */
interface ShapeOption { name: string; behind?: Layer; front?: Layer; hat?: boolean }
interface TopOption { name: string; fit: [typeA: Layer, typeB: Layer] }
interface BodyOption { name: string; body: Layer; head: Layer }

export const AVATAR_WIDTH = 48;
export const AVATAR_HEIGHT = 64;

export const AVATAR_PARTS = {
    skin: [
        { name: "Porcelain", colors: ["#ffdcc2", "#e8b296", "#fff0e0", "#c07a68", "#6e2f34", "#fffaf2"] },
        { name: "Peach", colors: ["#f5bf96", "#d6956c", "#ffdcbc", "#ab5f48", "#5e2430", "#fff0d8"] },
        { name: "Honey", colors: ["#dc9f68", "#b87a48", "#f2c08c", "#8d4c32", "#4a1e28", "#ffdcae"] },
        { name: "Bronze", colors: ["#b87547", "#925631", "#d49766", "#6c3526", "#381520", "#ecb98a"] },
        { name: "Umber", colors: ["#8a5234", "#683a24", "#ab7150", "#48221c", "#260e18", "#c99070"] },
        { name: "Espresso", colors: ["#6b4031", "#4c2c22", "#8c5a47", "#331a1a", "#1a0a14", "#a87460"] },
    ],
    hair: [
        { name: "Fade", front: HAIR.fade },
        { name: "Afro", behind: HAIR.afroBehind, front: HAIR.afro },
        { name: "Curls", behind: HAIR.curlsBehind, front: HAIR.curls },
        { name: "Long", behind: HAIR.longBehind, front: HAIR.long },
        { name: "Bun", front: HAIR.bun },
        { name: "Braids", behind: HAIR.braidsBehind, front: HAIR.braids },
        { name: "Bald", front: HAIR.bald },
    ],
    hairColor: [
        { name: "Black", colors: ["#3a3252", "#28213c", "#5c5280", "#17122a", "#0b0818", "#8a84b4"] },
        { name: "Brown", colors: ["#6e4030", "#4d2a22", "#9a6446", "#331620", "#1c0a16", "#c8946a"] },
        { name: "Ginger", colors: ["#d2602c", "#a04420", "#f08c44", "#6c2420", "#38101c", "#ffc27a"] },
        { name: "Blonde", colors: ["#f5cd6e", "#cf9c42", "#ffe99a", "#9c5e24", "#5a2a1c", "#fffbd8"] },
        { name: "Silver", colors: ["#d8d4e8", "#a8a2c4", "#f0eefa", "#746c9a", "#3a3360", "#ffffff"] },
        { name: "Pink", colors: ["#ff6a9d", "#cc3f74", "#ff9fc2", "#8a2458", "#4a1038", "#ffd6e6"] },
        { name: "Blue", colors: ["#4fb4ff", "#2c7fd0", "#8fdcff", "#1c4a96", "#101f52", "#d8f6ff"] },
        { name: "Green", colors: ["#53cf8e", "#2f9a66", "#98eeb0", "#1a6450", "#0c3034", "#dcffd8"] },
    ],
    face: [
        { name: "Smile", front: FACES.smile },
        { name: "Grin", front: FACES.grin },
        { name: "Wink", front: FACES.wink },
        { name: "Chill", front: FACES.chill },
        { name: "Singing", front: FACES.singing },
    ],
    gear: [
        { name: "None" },
        { name: "Headphones", front: GEAR.headphones },
        { name: "Toque", front: GEAR.toque, hat: true },
        { name: "Cap", front: GEAR.cap, hat: true },
        { name: "Shades", front: GEAR.shades },
        { name: "Glasses", front: GEAR.glasses },
    ],
    top: [
        { name: "Tee", fit: [TOPS.teeA, TOPS.teeB] },
        { name: "Hoodie", fit: [TOPS.hoodieA, TOPS.hoodieB] },
        { name: "Jersey", fit: [TOPS.jerseyA, TOPS.jerseyB] },
        { name: "Puffer", fit: [TOPS.pufferA, TOPS.pufferB] },
    ],
    topColor: [
        { name: "Red", colors: ["#e23b5a", "#a82245", "#ff7480", "#70143c", "#360a26", "#ffb4a8"] },
        { name: "Amber", colors: ["#ffb648", "#d0822c", "#ffd978", "#945020", "#4c2216", "#fff2b8"] },
        { name: "Teal", colors: ["#2fbfae", "#1c8a84", "#74e6cc", "#125a66", "#0a2a3c", "#c4fbe4"] },
        { name: "Blue", colors: ["#3f8bf0", "#2a60ba", "#7cbcff", "#1e3c86", "#101c4c", "#c4e6ff"] },
        { name: "Violet", colors: ["#9a63e0", "#6e40ae", "#c296fa", "#48287e", "#220f48", "#e8d0ff"] },
        { name: "Black", colors: ["#453b66", "#2f284a", "#6a5e96", "#1e1834", "#0d0a1e", "#9c92c8"] },
        { name: "Cream", colors: ["#f2e4d0", "#cbb49c", "#fffaf0", "#94786a", "#4a3438", "#ffffff"] },
    ],
    // Last, so codes saved before there were body types still parse, as type A.
    body: [
        { name: "Type A", body: BODIES.typeA, head: HEADS.typeA },
        { name: "Type B", body: BODIES.typeB, head: HEADS.typeB },
    ],
} satisfies Record<string, ColorOption[] | ShapeOption[] | TopOption[] | BodyOption[]>;

export type AvatarPart = keyof typeof AVATAR_PARTS;
export type Avatar = Record<AvatarPart, number>;
/** Overrides the chosen face: how the player just did. */
export type Mood = "happy" | "sad";

const PART_NAMES = Object.keys(AVATAR_PARTS) as AvatarPart[];

// Characters of avatar-art.ts that never change colour.
const FIXED_TONES: Record<string, string> = {
    X: "#241a42", M: "#7a1f3d", T: "#ff7a9c", Z: "#8fd8ff", // Lashes, mouth, tongue, tears.
    I: "#3a2f7a", J: "#5f63d8", K: "#9fc0ff", // Iris.
    u: "#5a4f80", v: "#958ab4", w: "#c9bfe0", W: "#fff6ea",
    1: "#4a0c2c", 2: "#7a1238", 3: "#b01f50", 4: "#f0386f", 5: "#ff7d9c", 6: "#ffc8cc",
    7: "#141c50", 8: "#1c3280", 9: "#2a4bb0", 0: "#3f6fe0", "+": "#7a9df5", "*": "#cfe0ff",
    A: "#ffc66e", D: "#d08f3a", // Hair ties.
    Q: "#1c1636", L: "#3d3366", N: "#6f62a8", // Dark lenses.
};
// The characters of each material, in the order of ColorOption's colours.
const SKIN_TONES = "dcebaf";
const HAIR_TONES = "jikhgl";
const TOP_TONES = "poqnmr";
/** Outlines take the darkest tone of the material they surround, listed first here. */
const OUTLINED = ["abcdefB", "ghijkl", "mnopqr", "123456", "7890+*", "uvwW"];

export function parseAvatar(code: unknown): Avatar {
    const indexes = typeof code === "string" ? code.split("-").map(Number) : [];
    return Object.fromEntries(PART_NAMES.map((part, i) =>
        [part, indexes[i] in AVATAR_PARTS[part] ? indexes[i] : 0])) as Avatar;
}

export function avatarCode(avatar: Avatar): string {
    return PART_NAMES.map(part => avatar[part]).join("-");
}

export function randomAvatar(): Avatar {
    return Object.fromEntries(PART_NAMES.map(part =>
        [part, Math.floor(Math.random() * AVATAR_PARTS[part].length)])) as Avatar;
}

/** Skin with a third of pink in it. */
function blush(skin: string): string {
    const pink = [240, 80, 106];
    return "#" + pink.map((channel, i) =>
        Math.round(parseInt(skin.slice(1 + i * 2, 3 + i * 2), 16) * 0.68 + channel * 0.32).toString(16).padStart(2, "0")).join("");
}

/** The first row where hair shows under a hat. It drops away from the head, so big hair rounds off below the brim. */
function hatLine(x: number): number {
    return 14 + Math.max(0, Math.abs(x - (AVATAR_WIDTH - 1) / 2) - 11) * 0.45;
}

/** Paints the avatar's layers back to front and outlines the result. */
export function drawAvatar(avatar: Avatar, mood?: Mood): AvatarRun[] {
    const skin = AVATAR_PARTS.skin[avatar.skin].colors;
    const fills: Record<string, string> = { ...FIXED_TONES, B: blush(skin[0]) };
    skin.forEach((color, i) => { fills[SKIN_TONES[i]] = color; });
    AVATAR_PARTS.hairColor[avatar.hairColor].colors.forEach((color, i) => { fills[HAIR_TONES[i]] = color; });
    AVATAR_PARTS.topColor[avatar.topColor].colors.forEach((color, i) => { fills[TOP_TONES[i]] = color; });

    const hair: ShapeOption = AVATAR_PARTS.hair[avatar.hair];
    const gear: ShapeOption = AVATAR_PARTS.gear[avatar.gear];
    const { body, head } = AVATAR_PARTS.body[avatar.body];

    const grid = Array.from({ length: AVATAR_HEIGHT }, () => Array<string | undefined>(AVATAR_WIDTH).fill(undefined));
    const paint = (layer: Layer | undefined, underHat = false) => layer?.rows.forEach((row, dy) => {
        for (let dx = 0; dx < row.length; dx++) {
            const x = layer.x + dx;
            const y = layer.y + dy;
            if (row[dx] !== "." && !(underHat && y < hatLine(x))) grid[y][x] = row[dx];
        }
    });
    paint(hair.behind, gear.hat);
    paint(body);
    paint(AVATAR_PARTS.top[avatar.top].fit[avatar.body]);
    paint(head);
    paint(mood ? FACES[mood] : AVATAR_PARTS.face[avatar.face].front);
    paint(hair.front, gear.hat);
    paint(gear.front);

    const runs: AvatarRun[] = [];
    for (let y = 0; y < AVATAR_HEIGHT; y++) {
        for (let x = 0; x < AVATAR_WIDTH; x++) {
            let tone = grid[y][x];
            if (!tone) {
                const neighbour = grid[y + 1]?.[x] ?? grid[y - 1]?.[x] ?? grid[y][x + 1] ?? grid[y][x - 1];
                if (!neighbour) continue;
                tone = OUTLINED.find(tones => tones.includes(neighbour))?.[0] ?? "X";
            }
            const fill = fills[tone];
            const last = runs.at(-1);
            if (last && last.y === y && last.x + last.width === x && last.fill === fill) last.width++;
            else runs.push({ x, y, width: 1, fill });
        }
    }
    return runs;
}
