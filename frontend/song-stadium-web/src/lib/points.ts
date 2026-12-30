/** Each clue's length and the share of the points it still pays. Mirrors CLUES in backend/src/game.ts. */
export const CLUES = [
    { seconds: 0.1, multiplier: 1 },
    { seconds: 0.2, multiplier: 0.8 },
    { seconds: 0.5, multiplier: 0.6 },
    { seconds: 1, multiplier: 0.4 },
    { seconds: 5, multiplier: 0.2 },
];
export const TOTAL_ROUNDS = 2;
/** An instant guess on the first clue, every round. */
export const MAX_MATCH_POINTS = 1000 * TOTAL_ROUNDS;

/** What a correct guess pays right now. For display only: the server scores every guess itself, in submitGuess. */
export function pointsNow(clueIndex: number, roundStartsAt: number, roundEndsAt: number, now: number): number {
    const remaining = Math.max(0, Math.min(1, (roundEndsAt - now) / (roundEndsAt - roundStartsAt)));
    return Math.round(500 * CLUES[clueIndex]!.multiplier * (1 + remaining));
}
