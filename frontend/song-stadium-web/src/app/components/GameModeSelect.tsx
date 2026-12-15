"use client";

import { useEffect, useId, useRef, useState } from "react";

export type GameMode = {
    id: string;
    name: string;
    tagline: string;
    rules: { label: string; value: string }[];
};

export const GAME_MODES: GameMode[] = [
    {
        id: "classic",
        name: "Classic Guess",
        tagline: "Guess the song from the shortest clip you can. Earlier guesses score more.",
        rules: [
            { label: "Players", value: "1 vs 1" },
            { label: "Rounds", value: "2" },
            { label: "Clues", value: "5" },
            { label: "Round", value: "120s" },
        ],
    },
];

/** Compact mode picker: hover or focus shows the rule set, click opens the mode list. */
export function GameModeSelect({ modes, value, onChange, disabled = false }: {
    modes: GameMode[];
    value: string;
    onChange: (id: string) => void;
    disabled?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const [previewId, setPreviewId] = useState<string | null>(null);
    const rootRef = useRef<HTMLDivElement>(null);
    const rulesId = useId();

    const selected = modes.find((mode) => mode.id === value) ?? modes[0];
    const shown = modes.find((mode) => mode.id === previewId) ?? selected;
    const isOpen = open && !disabled;

    useEffect(() => {
        if (!isOpen) return;
        const onPointerDown = (event: PointerEvent) => {
            if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setOpen(false);
        };
        document.addEventListener("pointerdown", onPointerDown);
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [isOpen]);

    const choose = (id: string) => {
        onChange(id);
        setOpen(false);
        setPreviewId(null);
    };

    return <div ref={rootRef} className="lr-mode" data-open={isOpen}>
        <button
            type="button"
            className="lr-mode-trigger"
            aria-expanded={isOpen}
            aria-describedby={rulesId}
            disabled={disabled}
            onClick={() => setOpen((wasOpen) => !wasOpen)}
        >
            <span className="lr-mode-label">Mode</span>
            <span className="lr-mode-name">{selected.name}</span>
            <i aria-hidden="true" />
        </button>

        <div id={rulesId} role="tooltip" className="lr-mode-rules">
            <strong>{shown.name}</strong>
            <p>{shown.tagline}</p>
            <dl>
                {shown.rules.map((rule) => <div key={rule.label}><dt>{rule.label}</dt><dd>{rule.value}</dd></div>)}
            </dl>
        </div>

        {isOpen && <ul className="lr-mode-options" aria-label="Game modes" onPointerLeave={() => setPreviewId(null)}>
            {modes.map((mode) => <li key={mode.id}>
                <button
                    type="button"
                    aria-pressed={mode.id === selected.id}
                    onPointerEnter={() => setPreviewId(mode.id)}
                    onFocus={() => setPreviewId(mode.id)}
                    onClick={() => choose(mode.id)}
                >
                    {mode.name}
                </button>
            </li>)}
        </ul>}
    </div>;
}
