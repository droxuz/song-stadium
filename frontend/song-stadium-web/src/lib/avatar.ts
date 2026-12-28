// Pixel-art avatars. An avatar is one option index per part; it is saved and sent
// to opponents as a short code such as "2-1-0-0-3-1-4".

type Tone = keyof typeof FIXED_TONES | "skin" | "skinShade" | "hair" | "hairShade" | "top" | "topShade";
type Rect = [x: number, y: number, width: number, height: number, tone: Tone];
/** A one-pixel-tall strip of a single colour. */
export interface AvatarRun { x: number; y: number; width: number; fill: string }
interface ColorOption { name: string; colors: [base: string, shade: string] }
/** `behind` is drawn before the body, `front` after the head. */
interface ShapeOption { name: string; behind?: Rect[]; front: Rect[] }

export const AVATAR_WIDTH = 24;
export const AVATAR_HEIGHT = 34;

const FIXED_TONES = {
    ink: "#241a42", white: "#fff6ea", grey: "#c9bfe0", pants: "#3a4590", pantsShade: "#2b3470",
    red: "#f0386f", redShade: "#b01f50", blue: "#3f6fe0", blueShade: "#2a4bb0",
    amber: "#ffc66e", tongue: "#ff7a9c",
};

const SMILE: Rect[] = [[10, 16, 1, 1, "ink"], [11, 17, 2, 1, "ink"], [13, 16, 1, 1, "ink"]];
const OPEN_EYES: Rect[] = [
    [8, 12, 2, 3, "ink"], [8, 12, 1, 1, "white"], [14, 12, 2, 3, "ink"], [14, 12, 1, 1, "white"],
];
const HAIRLINE: Rect[] = [[6, 6, 12, 3, "hair"], [5, 8, 14, 2, "hair"], [5, 10, 1, 2, "hair"], [18, 10, 1, 2, "hair"]];

// [x,y,w,h] []
export const AVATAR_PARTS = {
    skin: [
        { name: "Porcelain", colors: ["#ffdcc2", "#e8b296"] },
        { name: "Peach", colors: ["#f5bf96", "#d6956c"] },
        { name: "Honey", colors: ["#dc9f68", "#b87a48"] },
        { name: "Bronze", colors: ["#b87547", "#925631"] },
        { name: "Umber", colors: ["#8a5234", "#683a24"] },
        { name: "Espresso", colors: ["#6b4031", "#4c2c22"] },
    ],
    hair: [
        { name: "Fade", front: [[6, 6, 12, 2, "hair"], [5, 8, 14, 1, "hair"], [5, 9, 14, 1, "hairShade"], [5, 10, 1, 2, "hairShade"], [18, 10, 1, 2, "hairShade"]] },
        { name: "Afro", behind: [[6, 1, 12, 16, "hair"], [4, 3, 16, 13, "hair"], [3, 5, 18, 9, "hair"], [3, 14, 18, 1, "hairShade"], [4, 15, 16, 1, "hairShade"]], front: [[5, 7, 14, 3, "hair"], [8, 4, 2, 1, "hairShade"], [14, 3, 2, 1, "hairShade"], [11, 6, 2, 1, "hairShade"]] },
        { name: "Curls", front: [[5, 5, 4, 4, "hair"], [8, 3, 4, 4, "hair"], [12, 4, 4, 4, "hair"], [15, 5, 4, 5, "hair"], [4, 7, 3, 5, "hair"], [17, 8, 3, 4, "hair"], [6, 6, 12, 4, "hair"], [9, 6, 2, 1, "hairShade"], [14, 7, 2, 1, "hairShade"], [6, 8, 2, 1, "hairShade"], [10, 9, 2, 1, "hairShade"]] },
        { name: "Long", behind: [[4, 8, 16, 16, "hairShade"]], front: [...HAIRLINE, [7, 5, 10, 1, "hair"], [4, 9, 2, 14, "hair"], [18, 9, 2, 14, "hair"], [6, 10, 5, 1, "hair"], [6, 11, 2, 1, "hair"], [11, 6, 1, 3, "hairShade"]] },
        { name: "Bun", front: [[9, 1, 6, 4, "hair"], [10, 4, 4, 1, "hairShade"], [7, 5, 10, 1, "hair"], ...HAIRLINE] },
        { name: "Braids", front: [...HAIRLINE, [7, 5, 10, 1, "hair"], [11, 5, 1, 4, "hairShade"], [4, 11, 2, 12, "hair"], [18, 11, 2, 12, "hair"], [4, 13, 2, 1, "hairShade"], [4, 16, 2, 1, "hairShade"], [4, 19, 2, 1, "hairShade"], [18, 13, 2, 1, "hairShade"], [18, 16, 2, 1, "hairShade"], [18, 19, 2, 1, "hairShade"], [4, 22, 2, 1, "amber"], [18, 22, 2, 1, "amber"]] },
        { name: "Bald", front: [[8, 9, 3, 1, "white"]] },
    ],
    hairColor: [
        { name: "Black", colors: ["#3a3252", "#28213c"] },
        { name: "Brown", colors: ["#6e4030", "#4d2a22"] },
        { name: "Ginger", colors: ["#d2602c", "#a04420"] },
        { name: "Blonde", colors: ["#f5cd6e", "#cf9c42"] },
        { name: "Silver", colors: ["#d8d4e8", "#a8a2c4"] },
        { name: "Pink", colors: ["#ff6a9d", "#cc3f74"] },
        { name: "Blue", colors: ["#4fb4ff", "#2c7fd0"] },
        { name: "Green", colors: ["#53cf8e", "#2f9a66"] },
    ],
    face: [
        { name: "Smile", front: [...OPEN_EYES, ...SMILE] },
        { name: "Grin", front: [...OPEN_EYES, [9, 16, 6, 1, "white"], [10, 17, 4, 1, "white"]] },
        { name: "Wink", front: [[8, 12, 2, 3, "ink"], [8, 12, 1, 1, "white"], [13, 13, 4, 1, "ink"], ...SMILE] },
        { name: "Chill", front: [[7, 12, 4, 1, "ink"], [8, 13, 2, 1, "ink"], [13, 12, 4, 1, "ink"], [14, 13, 2, 1, "ink"], [10, 17, 4, 1, "ink"]] },
        { name: "Singing", front: [[7, 13, 1, 1, "ink"], [8, 12, 2, 1, "ink"], [10, 13, 1, 1, "ink"], [13, 13, 1, 1, "ink"], [14, 12, 2, 1, "ink"], [16, 13, 1, 1, "ink"], [10, 15, 4, 3, "ink"], [11, 17, 2, 1, "tongue"]] },
    ],
    gear: [
        { name: "None", front: [] },
        { name: "Headphones", front: [[7, 3, 10, 2, "red"], [5, 4, 3, 2, "red"], [16, 4, 3, 2, "red"], [4, 5, 2, 6, "red"], [18, 5, 2, 6, "red"], [2, 10, 3, 6, "redShade"], [19, 10, 3, 6, "redShade"], [2, 11, 1, 4, "red"], [21, 11, 1, 4, "red"]] },
        { name: "Toque", front: [[7, 3, 10, 2, "red"], [5, 5, 14, 3, "red"], [4, 7, 16, 3, "white"], [6, 7, 1, 3, "grey"], [9, 7, 1, 3, "grey"], [12, 7, 1, 3, "grey"], [15, 7, 1, 3, "grey"], [18, 7, 1, 3, "grey"], [10, 1, 4, 3, "white"], [10, 3, 4, 1, "grey"]] },
        { name: "Cap", front: [[7, 3, 10, 2, "blue"], [5, 5, 14, 4, "blue"], [5, 8, 14, 1, "blueShade"], [12, 9, 10, 1, "blue"], [13, 10, 9, 1, "blueShade"], [11, 2, 2, 1, "white"], [10, 5, 4, 2, "white"]] },
        { name: "Shades", front: [[5, 12, 14, 1, "ink"], [7, 12, 4, 3, "ink"], [13, 12, 4, 3, "ink"], [8, 13, 1, 1, "grey"], [14, 13, 1, 1, "grey"]] },
        { name: "Glasses", front: [[7, 11, 4, 1, "blue"], [7, 15, 4, 1, "blue"], [6, 12, 1, 3, "blue"], [11, 12, 2, 1, "blue"], [11, 13, 1, 2, "blue"], [12, 13, 1, 2, "blue"], [13, 11, 4, 1, "blue"], [13, 15, 4, 1, "blue"], [17, 12, 1, 3, "blue"]] },
    ],
    top: [
        { name: "Tee", front: [[10, 20, 4, 1, "skinShade"], [5, 24, 2, 3, "skin"], [17, 24, 2, 3, "skin"]] },
        { name: "Hoodie", front: [[8, 19, 8, 2, "topShade"], [10, 19, 4, 1, "skinShade"], [10, 21, 1, 3, "white"], [13, 21, 1, 3, "white"], [9, 25, 6, 2, "topShade"]] },
        { name: "Jersey", front: [[10, 20, 4, 1, "white"], [5, 24, 2, 1, "white"], [17, 24, 2, 1, "white"], [7, 27, 10, 1, "white"], [11, 21, 3, 1, "white"], [11, 22, 1, 4, "white"], [12, 23, 2, 1, "white"], [13, 24, 1, 1, "white"], [12, 25, 2, 1, "white"]] },
        { name: "Puffer", front: [[8, 19, 8, 1, "top"], [5, 22, 14, 1, "topShade"], [5, 25, 14, 1, "topShade"], [11, 20, 1, 8, "ink"]] },
    ],
    topColor: [
        { name: "Red", colors: ["#e23b5a", "#a82245"] },
        { name: "Amber", colors: ["#ffb648", "#d0822c"] },
        { name: "Teal", colors: ["#2fbfae", "#1c8a84"] },
        { name: "Blue", colors: ["#3f8bf0", "#2a60ba"] },
        { name: "Violet", colors: ["#9a63e0", "#6e40ae"] },
        { name: "Black", colors: ["#453b66", "#2f284a"] },
        { name: "Cream", colors: ["#f2e4d0", "#cbb49c"] },
    ],
} satisfies Record<string, ColorOption[] | ShapeOption[]>;

const AfroAlt: ShapeOption = {
    name: "AfroAlt", behind: [[4, 9, 16, 7, "hair"], [3, 10, 18, 6, "hair"], [2, 11, 20, 4, "hair"], [2, 14, 20, 1, "hairShade"], [3, 15, 18, 1, "hairShade"]],
    front: [[5, 9, 14, 1, "hair"]],
};

export type AvatarPart = keyof typeof AVATAR_PARTS;
export type Avatar = Record<AvatarPart, number>;
/** Overrides the chosen face: how the player just did. */
export type Mood = "happy" | "sad";

const PART_NAMES = Object.keys(AVATAR_PARTS) as AvatarPart[];

const MOOD_FACES: Record<Mood, Rect[]> = {
    happy: AVATAR_PARTS.face[4].front,
    sad: [[8, 13, 2, 2, "ink"], [14, 13, 2, 2, "ink"], [7, 11, 2, 1, "ink"], [15, 11, 2, 1, "ink"], [10, 17, 1, 1, "ink"], [11, 16, 2, 1, "ink"], [13, 17, 1, 1, "ink"]],
};

const LEGS_AND_TORSO: Rect[] = [
    [8, 28, 3, 3, "pants"], [13, 28, 3, 3, "pants"], [10, 28, 1, 3, "pantsShade"], [13, 28, 1, 3, "pantsShade"],
    [7, 31, 4, 2, "white"], [13, 31, 4, 2, "white"], [7, 32, 4, 1, "grey"], [13, 32, 4, 1, "grey"],
    [7, 20, 10, 8, "top"], [5, 21, 2, 6, "top"], [17, 21, 2, 6, "top"],
    [7, 22, 1, 6, "topShade"], [16, 22, 1, 6, "topShade"], [5, 27, 2, 1, "skin"], [17, 27, 2, 1, "skin"],
];
const HEAD: Rect[] = [
    [4, 12, 1, 3, "skinShade"], [19, 12, 1, 3, "skinShade"],
    [6, 7, 12, 12, "skin"], [5, 8, 14, 10, "skin"], [6, 18, 12, 1, "skinShade"],
    [6, 15, 2, 1, "skinShade"], [16, 15, 2, 1, "skinShade"],
];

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

function hairShaping(avatar: Avatar): ShapeOption {
    const hair = AVATAR_PARTS.hair[avatar.hair]
    const clipping = hair.name === "Afro" && ["Toque", "Cap"].includes(AVATAR_PARTS.gear[avatar.gear].name); 
    if (clipping){
        return AfroAlt
    }
    else{
        return hair
    }
}

/** Paints the avatar's layers back to front and outlines the result. */
export function drawAvatar(avatar: Avatar, mood?: Mood): AvatarRun[] {
    const [skin, skinShade] = AVATAR_PARTS.skin[avatar.skin].colors;
    const [hair, hairShade] = AVATAR_PARTS.hairColor[avatar.hairColor].colors;
    const [top, topShade] = AVATAR_PARTS.topColor[avatar.topColor].colors;
    const tones: Record<Tone, string> = { ...FIXED_TONES, skin, skinShade, hair, hairShade, top, topShade };
    const hairShape = hairShaping(avatar);
    const layers: Rect[][] = [
        hairShape.behind ?? [], LEGS_AND_TORSO, AVATAR_PARTS.top[avatar.top].front, HEAD,
        mood ? MOOD_FACES[mood] : AVATAR_PARTS.face[avatar.face].front, hairShape.front, AVATAR_PARTS.gear[avatar.gear].front,
    ];

    const grid = Array.from({ length: AVATAR_HEIGHT }, () => Array<Tone | undefined>(AVATAR_WIDTH).fill(undefined));
    for (const [x, y, width, height, tone] of layers.flat()) {
        for (let row = y; row < y + height; row++) grid[row].fill(tone, x, x + width);
    }

    const runs: AvatarRun[] = [];
    for (let y = 0; y < AVATAR_HEIGHT; y++) {
        for (let x = 0; x < AVATAR_WIDTH; x++) {
            const outlined = grid[y - 1]?.[x] || grid[y + 1]?.[x] || grid[y][x - 1] || grid[y][x + 1];
            const tone = grid[y][x] ?? (outlined ? "ink" : undefined);
            if (!tone) continue;
            const fill = tones[tone];
            const last = runs.at(-1);
            if (last && last.y === y && last.x + last.width === x && last.fill === fill) last.width++;
            else runs.push({ x, y, width: 1, fill });
        }
    }
    return runs;
}
