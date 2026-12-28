"use client";

import { useEffect, useState } from "react";
import { avatarCode, randomAvatar } from "@/lib/avatar";
import { Stage, StagePlayer } from "./Stage";

/** Your avatar waits on the barge while silhouettes flick past, until the opponent steps out. */
export function MatchScreen({ code, opponentCode, onCancel }: {
    code: string | null;
    /** Null while still searching. */
    opponentCode: string | null;
    onCancel: () => void;
}) {
    const [silhouette, setSilhouette] = useState(() => avatarCode(randomAvatar()));
    const [seconds, setSeconds] = useState(0);
    const searching = opponentCode === null;

    useEffect(() => {
        if (!searching) return;
        const clock = setInterval(() => setSeconds(value => value + 1), 1000);
        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const shuffle = still ? undefined : setInterval(() => setSilhouette(avatarCode(randomAvatar())), 220);
        return () => { clearInterval(clock); clearInterval(shuffle); };
    }, [searching]);

    return <Stage
        me={<StagePlayer name="You" code={code} />}
        opponent={searching
            ? <StagePlayer name="???" code={silhouette} unknown />
            : <StagePlayer key="found" name="Rival" code={opponentCode} />}
    >
        <div className="lr-panel lr-match">
            <p className="sr-only" role="status">{searching ? "Finding a rival" : "Rival found"}</p>
            {searching ? <>
                <div className="lr-match-bars" aria-hidden="true"><i /><i /><i /><i /><i /></div>
                <time className="lr-match-time">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</time>
                <button type="button" className="lr-secondary" onClick={onCancel}>Cancel</button>
            </> : <b className="lr-versus" aria-hidden="true">VS</b>}
        </div>
    </Stage>;
}
