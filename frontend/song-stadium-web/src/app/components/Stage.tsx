import type { ReactNode } from "react";
import type { Mood } from "@/lib/avatar";
import { AvatarSprite } from "./AvatarSprite";
import { Barge } from "./Barge";
import { DjBooth } from "./DjBooth";

/** The barge where both players stand. You are always on the left, your opponent on the right. */
export function Stage({ me, opponent, children }: { me: ReactNode; opponent?: ReactNode; children: ReactNode }) {
    return <div className="lr-stage">
        <Barge />
        <div className="lr-stage-side">{me}</div>
        <div className="lr-stage-centre">{children}</div>
        <div className="lr-stage-side">{opponent}</div>
    </div>;
}

export function StagePlayer({ name, code, score, mood, shout, unknown = false }: {
    name: string;
    code: string | null;
    score?: number;
    mood?: Mood;
    /** Short reaction over the player's head. */
    shout?: string;
    /** Shows only a silhouette, before the opponent is known. */
    unknown?: boolean;
}) {
    return <section className="lr-stage-player" aria-label={name} data-mood={mood} data-unknown={unknown || undefined}>
        {shout && <span className="lr-shout" aria-hidden="true">{shout}</span>}
        <div className="lr-stage-plate">
            <p className="lr-stage-name">{name}</p>
            {score !== undefined && <strong className="lr-stage-score" aria-label={`${score} points`}>{score.toLocaleString()}</strong>}
        </div>
        <div className="lr-stage-avatar">{code && <AvatarSprite code={code} mood={mood} silhouette={unknown} />}</div>
        <DjBooth />
    </section>;
}
