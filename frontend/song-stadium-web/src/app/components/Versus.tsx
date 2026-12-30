/** Full-width match-up: you in blue on the left, your rival in red on the right. */
export function Versus({ you, rival, open = false }: {
    you: string;
    rival: string;
    /** The rival's side is still empty. */
    open?: boolean;
}) {
    return <div className="lr-versus" aria-hidden="true">
        <b className="lr-versus-you">{you}</b>
        {/* Keyed so a rival who has just been found slams in. */}
        <div key={rival} className="lr-versus-rival" data-open={open || undefined}><b>{rival}</b></div>
        <b className="lr-versus-mark">VS</b>
    </div>;
}
