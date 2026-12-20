export interface GameState {
    roomId: string;
    status: "playing" | "finished";
    roundPhase: "guessing" | "reveal";
    roundNumber: number;
    correctSongId: string; // Server 
    roundStartedAt: number; // Guessing opens here, after the pre-round countdown.
    roundEndsAt: number;
    players: Record<string, {
        score: number;
        clueIndex: number;
        finishedRound: boolean;
    }>;
};

export const TOTAL_ROUNDS = 2;

export const CLUES = [
    {seconds: 0.1, multiplier: 1.0},
    {seconds: 0.2, multiplier: 0.80},
    {seconds: 0.5, multiplier: 0.6},
    {seconds: 1, multiplier: 0.4},
    {seconds: 5, multiplier: 0.2}
] as const;

// Explicitly select public fields. Never serialize the full GameState to a client.
export function getPlayerView(game: GameState, playerID: string) {
    if (!Object.hasOwn(game.players, playerID)) return null;
    const player = game.players[playerID]!;
    return {
        roomId: game.roomId,
        status: game.status,
        roundPhase: game.roundPhase,
        roundNumber: game.roundNumber,
        roundStartsAt: game.roundStartedAt,
        roundEndsAt: game.roundEndsAt,
        // Lets clients correct for clock skew, so the countdown ends when the server opens the round.
        serverTime: Date.now(),
        playerID,
        clueIndex: player.clueIndex,
        clueSeconds: CLUES[player.clueIndex]!.seconds,
        finishedRound: player.finishedRound,
        scores: Object.fromEntries(
            Object.entries(game.players).map(([id, state]) => [id, state.score]),
        ),
    };
}

export function createGameState(
    roomId: string,
    playerIDs: [string, string],
    correctSongId: string,
    roundDuration: number,
    countdown = 0,
): GameState {
    const game: GameState = {
        roomId,
        status: "playing",
        roundPhase: "reveal",
        roundNumber: 0,
        correctSongId,
        roundStartedAt: 0,
        roundEndsAt: 0,
        players: Object.fromEntries(playerIDs.map(playerID => [
            playerID, { score: 0, clueIndex: 0, finishedRound: false },
        ])),
    };
    startRound(game, correctSongId, roundDuration, countdown);
    return game;
}

// The caller selects the song. Durations are in milliseconds; guessing opens once the countdown ends.
export function startRound(game: GameState, songId: string, roundDuration: number, countdown = 0) {
    if (game.status !== "playing" || game.roundPhase !== "reveal" || game.roundNumber >= TOTAL_ROUNDS) {
        return { accepted: false } as const;
    }
    if (!songId.trim() || !Number.isFinite(roundDuration) || roundDuration <= 0 ||
        !Number.isFinite(countdown) || countdown < 0) {
        throw new Error("A round needs a song ID, a positive, finite duration, and a non-negative countdown.");
    }

    game.roundNumber++;
    game.correctSongId = songId;
    game.roundStartedAt = Date.now() + countdown;
    game.roundEndsAt = game.roundStartedAt + roundDuration;
    game.roundPhase = "guessing";
    for (const player of Object.values(game.players)) {
        player.clueIndex = 0;
        player.finishedRound = false;
    }

    // Safe to send to players: the correct song stays on the server.
    return { accepted: true, roundNumber: game.roundNumber, roundEndsAt: game.roundEndsAt } as const;
}

// Call after player actions and from the deadline timer, using its captured round number.
export function finishRound(game: GameState, roundNumber: number) {
    if (game.status !== "playing" || game.roundPhase !== "guessing" || game.roundNumber !== roundNumber) {
        return { accepted: false } as const;
    }
    const everyoneFinished = Object.values(game.players).every(player => player.finishedRound);
    if (!everyoneFinished && Date.now() < game.roundEndsAt) {
        return { accepted: false } as const;
    }

    game.roundPhase = "reveal";
    for (const player of Object.values(game.players)) {
        player.finishedRound = true;
    }
    if (game.roundNumber >= TOTAL_ROUNDS) {
        game.status = "finished";
    }

    return {
        accepted: true,
        roundNumber: game.roundNumber,
        correctSongId: game.correctSongId,
        scores: Object.fromEntries(Object.entries(game.players).map(([id, player]) => [id, player.score])),
        matchFinished: game.status === "finished",
    } as const;
}

// Players may act on a round only between the end of its countdown and its deadline.
export function isRoundOpen(game: GameState, roundNumber: number, now: number) {
    return game.status === "playing" && game.roundPhase === "guessing" && game.roundNumber === roundNumber &&
        now >= game.roundStartedAt && now < game.roundEndsAt;
}

export function submitGuess(game: GameState, playerID: string, song: string, roundNumber: number) {
    if (!Object.hasOwn(game.players, playerID)) return { accepted: false };
    const player = game.players[playerID];
    const now = Date.now();
    if (!player || !isRoundOpen(game, roundNumber, now) || player.finishedRound) {
        return { accepted: false };
    }
    if (song !== game.correctSongId) {
        skipClue(game, playerID, roundNumber)
        return { accepted: true, correct: false, score: 0 };
    }
    // Use server time since the round began; guesses and skips never reset it.
    // A full round remaining gives 2x, falling linearly toward 1x at the deadline.
    const duration = game.roundEndsAt - game.roundStartedAt;
    const remainingFraction = Math.max(0, Math.min(1, (game.roundEndsAt - now) / duration));
    const timeMultiplier = 1 + remainingFraction;
    const score = Math.round(500 * CLUES[player.clueIndex]!.multiplier * timeMultiplier);
    player.score += score;
    player.finishedRound = true;
    return { accepted: true, correct: true, score, timeMultiplier };
}

// An incorrect guess or skip advances the clue, or finishes the player's final attempt.
export function skipClue(game: GameState, playerID: string, roundNumber: number) {
    if (!Object.hasOwn(game.players, playerID)) return { accepted: false } as const;
    const player = game.players[playerID];
    if (!player || !isRoundOpen(game, roundNumber, Date.now()) || player.finishedRound) {
        return { accepted: false } as const;
    }
    if (player.clueIndex < CLUES.length - 1) {
        player.clueIndex++;
    } else {
        player.finishedRound = true;
    }
    return { accepted: true, clueIndex: player.clueIndex, finishedRound: player.finishedRound } as const;
}
