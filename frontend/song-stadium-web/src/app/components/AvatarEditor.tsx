"use client";

import { useEffect, useRef, useState } from "react";
import {
    AVATAR_OPTIONS, avatarCode, CLOTHING_PALETTES, EYE_PALETTES, FACE_PRESETS, GLASSES_PALETTES, HAIR_PALETTES,
    HEADWEAR_PALETTES, INNER_PALETTES, parseAvatar, randomAvatar, SKIN_PALETTES, type AvatarConfig,
} from "@/lib/avatar";
import { saveAvatar } from "@/lib/use-avatar";
import { AvatarSprite } from "./AvatarSprite";

type Crop = "head" | "face" | "eyes" | "mouth" | "top";
type Swatches = Record<string, string>;
type Group = {
    label: string;
    field: keyof AvatarConfig;
    crop?: Crop;
    /** Makes this a colour group. */
    swatches?: Swatches;
    /** Hides colours that would change nothing on this avatar. */
    shown?: (avatar: AvatarConfig) => boolean;
};

const swatches = (palettes: Record<string, readonly string[]>, tone: number): Swatches =>
    Object.fromEntries(Object.entries(palettes).map(([name, tones]) => [name, tones[tone]]));
const tonesOf = (palettes: Record<string, { tones: readonly string[] }>) =>
    Object.fromEntries(Object.entries(palettes).map(([name, { tones }]) => [name, tones]));

/** Shown on a bare head, so hair and gear never hide the part being picked. */
const UNDER_HAIR: readonly string[] = ["faceShape", "eyes", "brows", "nose", "mouth", "facialHair", "freckles", "earrings"];
const HAS_INNER: readonly string[] = ["hoodie", "jacket", "hoodedJacket", "vest"];

const TABS: { name: string; groups: Group[] }[] = [
    { name: "Body", groups: [
        { label: "Body", field: "body" },
        { label: "Face shape", field: "faceShape", crop: "head" },
        { label: "Skin", field: "skin", swatches: swatches(tonesOf(SKIN_PALETTES), 4) },
    ] },
    { name: "Hair", groups: [
        { label: "Hair colour", field: "hairColor", swatches: swatches(tonesOf(HAIR_PALETTES), 3) },
        { label: "Hair", field: "hair", crop: "head" },
    ] },
    { name: "Eyes", groups: [
        { label: "Eyes", field: "eyes", crop: "eyes" },
        { label: "Eye colour", field: "eyeColor", swatches: swatches(EYE_PALETTES, 1) },
        { label: "Brows", field: "brows", crop: "eyes" },
    ] },
    { name: "Face", groups: [
        { label: "Nose", field: "nose", crop: "mouth" },
        { label: "Mouth", field: "mouth", crop: "mouth" },
        { label: "Facial hair", field: "facialHair", crop: "mouth" },
        { label: "Freckles", field: "freckles", crop: "mouth" },
    ] },
    { name: "Gear", groups: [
        { label: "Headwear", field: "headwear", crop: "head" },
        { label: "Headwear colour", field: "headwearColor", swatches: swatches(HEADWEAR_PALETTES, 3), shown: avatar => avatar.headwear !== "none" },
        { label: "Glasses", field: "glasses", crop: "face" },
        { label: "Glasses colour", field: "glassesColor", swatches: swatches(GLASSES_PALETTES, 1), shown: avatar => avatar.glasses !== "none" },
        { label: "Earrings", field: "earrings", crop: "head" },
    ] },
    { name: "Top", groups: [
        { label: "Top", field: "clothing", crop: "top" },
        { label: "Top colour", field: "clothingColor", swatches: swatches(CLOTHING_PALETTES, 3) },
        { label: "Inner colour", field: "innerColor", swatches: swatches(INNER_PALETTES, 3), shown: avatar => HAS_INNER.includes(avatar.clothing) },
    ] },
];

/** "hoodedJacket" -> "Hooded jacket". */
function nameOf(option: string | boolean) {
    if (typeof option === "boolean") return option ? "On" : "Off";
    const words = option.replace(/[A-Z]/g, letter => ` ${letter.toLowerCase()}`);
    return words[0].toUpperCase() + words.slice(1);
}

function thumbnailCode(avatar: AvatarConfig, changes: Partial<AvatarConfig>) {
    const field = Object.keys(changes)[0];
    const bare = UNDER_HAIR.includes(field) ? { hair: "none", headwear: "none", glasses: "none" } as const
        : field === "hair" ? { headwear: "none", glasses: "none" } as const : {};
    return avatarCode({ ...avatar, ...bare, ...changes });
}

/** Every pick saves immediately, so closing the dialog any way keeps it. */
export function AvatarEditor({ code, onClose }: { code: string; onClose: () => void }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [tab, setTab] = useState(TABS[1]);
    const avatar = parseAvatar(code);

    useEffect(() => {
        // Strict Mode runs this twice, and an open dialog cannot be opened again.
        if (!dialog.current?.open) dialog.current?.showModal();
    }, []);

    const pick = (changes: Partial<AvatarConfig>) => saveAvatar(avatarCode({ ...avatar, ...changes }));

    return <dialog ref={dialog} className="lr-editor" aria-label="Customize avatar" onClose={onClose}
        onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}>
        <div className="lr-editor-body">
            <div className="lr-editor-preview">
                <AvatarSprite code={code} />
                <button type="button" className="lr-secondary" onClick={() => saveAvatar(avatarCode(randomAvatar()))}>Shuffle</button>
            </div>
            <div className="lr-editor-options">
                <div className="lr-editor-tabs">
                    {TABS.map(option => <button key={option.name} type="button" aria-pressed={option === tab}
                        onClick={() => setTab(option)}>{option.name}</button>)}
                </div>
                <div className="lr-editor-groups" key={tab.name}>
                    {tab.groups.filter(({ shown }) => !shown || shown(avatar)).map(({ label, field, crop, swatches: colors }) =>
                        <div key={field} role="group" aria-label={label}>
                            <p className="lr-editor-label" aria-hidden="true">{label}</p>
                            <div className={colors ? "lr-editor-colors" : "lr-editor-shapes"}>
                                {/* Players always wear a top. */}
                                {AVATAR_OPTIONS[field].filter(option => field !== "clothing" || option !== "none").map(option =>
                                    <button key={String(option)} type="button" aria-label={nameOf(option)} title={nameOf(option)}
                                        aria-pressed={avatar[field] === option} style={{ background: colors?.[String(option)] }}
                                        onClick={() => pick({ [field]: option })}>
                                        {!colors && <AvatarSprite code={thumbnailCode(avatar, { [field]: option })} crop={crop} />}
                                    </button>)}
                            </div>
                        </div>)}
                    {tab.name === "Face" && <div role="group" aria-label="Whole face">
                        <p className="lr-editor-label" aria-hidden="true">Whole face</p>
                        <div className="lr-editor-shapes">
                            {Object.entries(FACE_PRESETS).map(([name, preset]) => <button key={name} type="button"
                                aria-label={nameOf(name)} title={nameOf(name)} onClick={() => pick(preset)}>
                                <AvatarSprite code={thumbnailCode(avatar, preset)} crop="face" />
                            </button>)}
                        </div>
                    </div>}
                </div>
                <button type="button" className="lr-primary" onClick={() => dialog.current?.close()}>Done</button>
            </div>
        </div>
    </dialog>;
}
