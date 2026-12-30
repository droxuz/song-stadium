import { MAX_MATCH_POINTS, TOTAL_ROUNDS } from "@/lib/points";

/** Both scores race toward the clock in the middle. You are always on the left. */
export function Scoreboard({ myScore, rivalScore, secondsLeft, low, roundNumber }: {
    myScore: number;
    rivalScore: number;
    /** Null while no round is being played. */
    secondsLeft: number | null;
    /** Time is about to run out. */
    low: boolean;
    roundNumber: number;
}) {
    return <div className="lr-scoreboard">
        <Side name="You" score={myScore} leading={myScore > rivalScore} />
        <div className="lr-clock" data-low={low || undefined}>
            <b role="timer" aria-label="Seconds left">{secondsLeft ?? "–"}</b>
            <span className="lr-rounds" role="img" aria-label={`Round ${roundNumber} of ${TOTAL_ROUNDS}`}>
                {Array.from({ length: TOTAL_ROUNDS }, (_, i) => <i key={i} data-on={i < roundNumber || undefined} />)}
            </span>
        </div>
        <Side name="Rival" score={rivalScore} leading={rivalScore > myScore} />
    </div>;
}

function Side({ name, score, leading }: { name: string; score: number; leading: boolean }) {
    return <section className="lr-side" aria-label={name} data-leading={leading || undefined}>
        <span className="lr-side-name">{name}</span>
        <strong className="lr-side-score" aria-label={`${score} points`}>{score.toLocaleString()}</strong>
        <div className="lr-side-bar" aria-hidden="true"><i style={{ width: `${Math.min(100, score / MAX_MATCH_POINTS * 100)}%` }} /></div>
    </section>;
}
