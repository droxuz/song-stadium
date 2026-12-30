import { AVATAR_FIELDS, AVATAR_OPTIONS, type AvatarConfig } from "./config";

/** Starting points for the face. Players can still change every part afterwards. */
export const FACE_PRESETS = {
    feminine: { faceShape: "oval", eyes: "round", brows: "soft", nose: "button", mouth: "smile" },
    masculine: { faceShape: "square", eyes: "relaxed", brows: "straight", nose: "straight", mouth: "neutral" },
} as const satisfies Record<string, Partial<AvatarConfig>>;

export type Mood = "happy" | "sad";

const MOOD_FACES = {
    happy: { eyes: "happy", mouth: "grin" },
    sad: { eyes: "round", brows: "worried", mouth: "frown" },
} as const satisfies Record<Mood, Partial<AvatarConfig>>;

/** The same character reacting to a round. */
export function withMood(config: AvatarConfig, mood: Mood): AvatarConfig {
    return { ...config, ...MOOD_FACES[mood] };
}

/** A random-looking avatar that is always the same for the same seed. */
export function shuffledAvatar(seed: number): AvatarConfig {
    let state = seed >>> 0;
    const next = () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = Math.imul(state ^ (state >>> 15), state | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const picked: Record<string, unknown> = {};
    for (const field of AVATAR_FIELDS) {
        const options: readonly unknown[] = AVATAR_OPTIONS[field];
        picked[field] = options[Math.floor(next() * options.length)];
    }
    // Shuffling should give a dressed, mostly unadorned character.
    if (picked.clothing === "none") picked.clothing = "tee";
    for (const field of ["facialHair", "glasses", "earrings", "headwear"]) if (next() < 0.5) picked[field] = "none";
    return picked as unknown as AvatarConfig;
}

export function randomAvatar(): AvatarConfig {
    return shuffledAvatar(Math.floor(Math.random() * 2 ** 32));
}
