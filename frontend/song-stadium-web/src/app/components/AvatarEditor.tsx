"use client";

import { useEffect, useRef, useState } from "react";
import { AVATAR_PARTS, avatarCode, parseAvatar, randomAvatar, type AvatarPart } from "@/lib/avatar";
import { saveAvatar } from "@/lib/use-avatar";
import { AvatarSprite } from "./AvatarSprite";

const TABS: { name: string; shape?: AvatarPart; color?: AvatarPart; crop?: "head" | "top" }[] = [
    { name: "Body", shape: "body", color: "skin" },
    { name: "Hair", shape: "hair", color: "hairColor", crop: "head" },
    { name: "Face", shape: "face", crop: "head" },
    { name: "Gear", shape: "gear", crop: "head" },
    { name: "Top", shape: "top", color: "topColor", crop: "top" },
];

/** Every pick saves immediately, so closing the dialog any way keeps it. */
export function AvatarEditor({ code, onClose }: { code: string; onClose: () => void }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [tab, setTab] = useState(TABS[1]);
    const avatar = parseAvatar(code);

    useEffect(() => {
        // Strict Mode runs this twice, and an open dialog cannot be opened again.
        if (!dialog.current?.open) dialog.current?.showModal();
    }, []);

    const pick = (part: AvatarPart, index: number) => saveAvatar(avatarCode({ ...avatar, [part]: index }));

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
                {tab.shape && <div className="lr-editor-shapes" role="group" aria-label={tab.name}>
                    {AVATAR_PARTS[tab.shape].map(({ name }, index) => <button key={name} type="button"
                        aria-label={name} title={name} aria-pressed={avatar[tab.shape!] === index}
                        onClick={() => pick(tab.shape!, index)}>
                        {/* Bare head, so gear never hides the hair or face being picked. */}
                        <AvatarSprite code={avatarCode({ ...avatar, gear: 0, [tab.shape!]: index })} crop={tab.crop} />
                        {tab.shape === "body" && name}
                    </button>)}
                </div>}
                {tab.color && <div className="lr-editor-colors" role="group" aria-label={`${tab.name} colour`}>
                    {AVATAR_PARTS[tab.color].map((option, index) => <button key={option.name} type="button"
                        aria-label={option.name} title={option.name} aria-pressed={avatar[tab.color!] === index}
                        style={{ background: "colors" in option ? option.colors[0] : undefined }}
                        onClick={() => pick(tab.color!, index)} />)}
                </div>}
                <button type="button" className="lr-primary" onClick={() => dialog.current?.close()}>Done</button>
            </div>
        </div>
    </dialog>;
}
