"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useSocket } from "../../SocketProvider";
import ClueAudio from "./ClueAudio";
import SongSearch from "./SongSearch";
import type { SongOption } from "@/lib/song-search";
import type { ActionResult, GameConnection, PlayerGameView } from "@/lib/game-connection";
import { ListeningRoom } from "../../components/ListeningRoom";

export default function GameRoom({ roomId, connection, onRequeue }: {
    roomId: string;
    connection?: GameConnection;
    onRequeue?: () => void;
}) {
    const liveSocket = useSocket();
    const socket = useMemo<GameConnection | null>(() => {
        if (connection) return connection;
        if (!liveSocket) return null;
        return {
            get connected() { return liveSocket.connected; },
            on(event, listener) { liveSocket.on(String(event), listener); },
            off(event, listener) { liveSocket.off(String(event), listener); },
            emit(event, data) { liveSocket.emit(event, data); },
        };
    }, [connection, liveSocket]);
    const [game, setGame] = useState<PlayerGameView | null>(null);
    const [songId, setSongId] = useState("");
    const [songQuery, setSongQuery] = useState("");
    const [songs, setSongs] = useState<SongOption[]>([]);
    const [volume, setVolume] = useState(0.5);
    const [error, setError] = useState<string | null>(null);
    const [feedback, setFeedback] = useState("");
    const [pending, setPending] = useState(false);
    const [cancelled, setCancelled] = useState(false);
    const [requestVersion, setRequestVersion] = useState(0);
    const [now, setNow] = useState(() => Date.now());
    const currentRound = useRef(0);
    // Server clock minus this browser's clock, so countdowns and deadlines follow the server.
    const clockOffset = useRef(0);
    const actionPending = useRef(false);

    useEffect(() => {
        if (!socket) return;
        let stateTimeout: ReturnType<typeof setTimeout> | undefined;

        function handleGetState() {
            if (!socket?.connected) return;
            setError(null);
            clearTimeout(stateTimeout);
            stateTimeout = setTimeout(() => {
                setGame(null);
                setError("The game did not respond. Try loading it again.");
            }, 8000);
            socket.emit("getGameState", { roomId });
            socket.emit("getSongCatalog", { roomId });
        }

        function handleGameState(data: PlayerGameView) {
            if (data.roomId !== roomId) return;
            clearTimeout(stateTimeout);
            if (data.roundNumber !== currentRound.current) {
                currentRound.current = data.roundNumber;
                setSongId("");
                setSongQuery("");
                setFeedback("");
                actionPending.current = false;
                setPending(false);
            }
            clockOffset.current = data.serverTime - Date.now();
            setGame(data);
            setError(null);
            setNow(data.serverTime);
        }

        function handleResult(data: ActionResult, isGuess: boolean) {
            if (data.roomId !== roomId) return;
            actionPending.current = false;
            setPending(false);
            if (data.roundNumber !== currentRound.current || !data.accepted) {
                setFeedback("That action is no longer available. Updating the game…");
                handleGetState();
                return;
            }
            if (isGuess) {
                setSongId("");
                setSongQuery("");
                setFeedback(data.correct
                    ? `Correct! You earned ${data.score ?? 0} points.`
                    : "Incorrect.");
            } else {
                setFeedback(data.finishedRound
                    ? "No clues left. Waiting for the round to finish."
                    : "");
            }
        }

        const handleGuessResult = (data: ActionResult) => handleResult(data, true);
        const handleClueResult = (data: ActionResult) => handleResult(data, false);

        function handleCatalog(data: { roomId: string; songs: SongOption[] }) {
            if (data.roomId === roomId) setSongs(data.songs);
        }

        function handleGameError(data: { message: string }) {
            clearTimeout(stateTimeout);
            actionPending.current = false;
            setPending(false);
            setGame(null);
            setError(data.message);
        }

        function handleCancelled(data: { roomId: string; message: string }) {
            if (data.roomId !== roomId) return;
            handleGameError(data);
            setCancelled(true);
        }

        function handleDisconnect() {
            clearTimeout(stateTimeout);
            actionPending.current = false;
            setPending(false);
            setGame(null);
            setError("Connection lost. Your current match cannot be restored automatically.");
        }

        function handleConnectError() {
            handleDisconnect();
            setError("Cannot reach the server. Reconnecting…");
        }

        // Listen before requesting the initial state.
        socket.on("gameState", handleGameState);
        socket.on("songCatalog", handleCatalog);
        socket.on("guessResult", handleGuessResult);
        socket.on("clueResult", handleClueResult);
        socket.on("gameError", handleGameError);
        socket.on("matchCancelled", handleCancelled);
        socket.on("connect", handleGetState);
        socket.on("disconnect", handleDisconnect);
        socket.on("connect_error", handleConnectError);
        if (socket.connected) handleGetState();

        return () => {
            clearTimeout(stateTimeout);
            socket.off("gameState", handleGameState);
            socket.off("songCatalog", handleCatalog);
            socket.off("guessResult", handleGuessResult);
            socket.off("clueResult", handleClueResult);
            socket.off("gameError", handleGameError);
            socket.off("matchCancelled", handleCancelled);
            socket.off("connect", handleGetState);
            socket.off("disconnect", handleDisconnect);
            socket.off("connect_error", handleConnectError);
        };
    }, [socket, roomId, requestVersion]);

    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now() + clockOffset.current), 100);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        if (!pending) return;
        const timeout = setTimeout(() => {
            actionPending.current = false;
            setPending(false);
            setGame(null);
            setError("No response received. Load the game again before submitting another action.");
        }, 8000);
        return () => clearTimeout(timeout);
    }, [pending]);

    const countingDown = Boolean(game && game.status === "playing" && game.roundPhase === "guessing" &&
        now < game.roundStartsAt);
    const startsIn = game ? Math.ceil((game.roundStartsAt - now) / 1000) : 0;
    const canAct = Boolean(socket?.connected && game && !error && !cancelled && !pending && !countingDown &&
        game.status === "playing" && game.roundPhase === "guessing" &&
        !game.finishedRound && now < game.roundEndsAt);

    function sendAction(event: "submitGuess" | "skipClue") {
        if (!socket?.connected || !game || !canAct || actionPending.current) return;
        if (event === "submitGuess" && !songId.trim()) return;
        actionPending.current = true;
        setPending(true);
        setFeedback("Waiting for the server…");
        socket.emit(event, {
            roomId,
            roundNumber: game.roundNumber,
            ...(event === "submitGuess" ? { songId: songId.trim() } : {}),
        });
    }

    function handleSubmitGuess(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        sendAction("submitGuess");
    }

    // The round's clock holds at its full length until the countdown ends.
    const secondsLeft = game ? Math.max(0, Math.ceil((game.roundEndsAt - Math.max(now, game.roundStartsAt)) / 1000)) : 0;

    const finished = game?.status === "finished";
    const myScore = game?.scores[game.playerID] ?? 0;
    const opponentScore = game ? Math.max(0, ...Object.entries(game.scores)
        .filter(([id]) => id !== game.playerID).map(([, score]) => score)) : 0;
    const outcome = myScore > opponentScore ? "won" : myScore < opponentScore ? "lost" : "tie";
    const outcomeTitle = outcome === "won" ? "You won." : outcome === "lost" ? "Opponent won." : "It’s a tie.";
    const outcomeLine = outcome === "won"
        ? `You took it ${myScore.toLocaleString()} to ${opponentScore.toLocaleString()}. The 6ix is yours tonight.`
        : outcome === "lost"
            ? `They took it ${opponentScore.toLocaleString()} to ${myScore.toLocaleString()}. Run it back?`
            : `Dead even at ${myScore.toLocaleString()} each. Nobody sleeps on that.`;

    const requeueLink = <Link href="/?requeue=1" className="lr-primary" onClick={onRequeue ? event => {
        event.preventDefault();
        onRequeue();
    } : undefined}>Requeue <span aria-hidden="true">↗</span></Link>;
    const homeLink = (primary: boolean) => <Link href="/" className={primary ? "lr-primary" : "lr-secondary"}>
        Back to main page <span aria-hidden="true">←</span>
    </Link>;

    return (
        <ListeningRoom inGame>
            <header className="lr-game-heading">
                <div className="lr-clock" role="timer" aria-label="Time remaining">
                    <b>{!cancelled && game?.roundPhase === "guessing" ? String(secondsLeft).padStart(2, "0") : "-"}</b>
                </div>
            </header>

            {error ? (
                <section className="lr-error" aria-label="Game unavailable">
                    <p role="alert">{error}</p>
                    <div className="lr-match-actions">
                        {cancelled ? <>{requeueLink}{homeLink(false)}</> : homeLink(true)}
                        {!cancelled && socket?.connected && (
                            <button type="button" className="lr-text-button"
                                onClick={() => setRequestVersion(version => version + 1)}>
                                Try loading the game again
                            </button>
                        )}
                    </div>
                </section>):""}

            {game && (
                <div className="lr-game-grid">
                    {game.status === "playing" ? (
                        <section className="lr-player" aria-label="Song clue" data-countdown={countingDown || undefined}>
                            {countingDown && <div className="lr-countdown" role="status" aria-live="assertive">
                                <span className="lr-eyebrow">Round {game.roundNumber} of 2 · Get ready</span>
                                <b key={startsIn}>{startsIn}</b>
                            </div>}
                            <div className="lr-card-heading">
                                <h2 className="lr-eyebrow">Your audio clue · {game.clueIndex + 1} of 5</h2>
                                <span className="lr-pill">{game.clueSeconds} SECONDS</span>
                            </div>
                            {socket && <ClueAudio key={`${game.roundNumber}:${game.clueIndex}`} socket={socket}
                                roomId={roomId} roundNumber={game.roundNumber} clueIndex={game.clueIndex}
                                disabled={!canAct} volume={volume} onVolumeChange={setVolume}
                                onSkip={() => sendAction("skipClue")}
                                available={Boolean(socket.connected && !error && !cancelled && game.roundPhase === "guessing" && !countingDown && !game.finishedRound && secondsLeft > 0)} />}
                            <div className="lr-clues" aria-label={`Clue ${game.clueIndex + 1} of 5`}>
                                {[0.1, 0.2, 0.5, 1, 5].map((seconds, index) => (
                                    <div key={seconds} className={index <= game.clueIndex ? "unlocked" : undefined}>
                                        <i aria-hidden="true" /><span>{seconds}s</span>
                                    </div>
                                ))}
                            </div>
                            <form onSubmit={handleSubmitGuess}>
                                <SongSearch songs={songs} query={songQuery} selectedId={songId} disabled={!canAct}
                                    onChange={(query, id) => { setSongQuery(query); setSongId(id); }} />
                                <div className="lr-guess-actions">
                                    <button type="submit" disabled={!canAct || !songId.trim()} className="lr-primary">Lock in guess <span aria-hidden="true">↗</span></button>
                                </div>
                            </form>
                            <p role="status" aria-live="polite" className="lr-feedback">{feedback}</p>
                        </section>
                    ) : (
                        <section className="lr-player lr-results" aria-label="Match complete" data-outcome={outcome}>
                            <span className="lr-eyebrow">Final whistle · Last call</span>
                            <h2>{outcome === "won" ? "Winner: You" : outcome === "lost" ? "Winner: Opponent" : "No winner — tie game"}</h2>
                            <p className="lr-results-score" aria-label={`You ${myScore} points, opponent ${opponentScore} points`}>
                                <b>{myScore.toLocaleString()}</b><span aria-hidden="true">—</span><b>{opponentScore.toLocaleString()}</b>
                            </p>
                            <p>{outcomeLine}</p>
                            <div className="lr-match-actions">
                                {requeueLink}
                                {homeLink(false)}
                            </div>
                        </section>
                    )}
                    <aside className="lr-scoreboard" aria-label="Scores">
                        <div className="lr-score-heading"><span className="lr-eyebrow">{game.status === "finished" ? "Final scores" : "The match"}</span><span>ROUND {game.roundNumber} / 02</span></div>
                        {Object.entries(game.scores)
                            .sort(([a], [b]) => a === game.playerID ? -1 : b === game.playerID ? 1 : 0)
                            .map(([id, score]) => (
                            <div key={id} className={finished && outcome !== "tie" &&
                                (id === game.playerID) === (outcome === "won") ? "lr-score is-winner" : "lr-score"}>
                                <span className="lr-score-avatar" aria-hidden="true">{id === game.playerID ? "YOU" : "OP"}</span>
                                <div><h2>{id === game.playerID ? "You" : "Opponent"}</h2><small>{finished && outcome !== "tie" &&
                                    (id === game.playerID) === (outcome === "won") ? "WINNER" : id === game.playerID ? "YOUR SCORE" : "THE OTHER LISTENER"}</small></div>
                                <strong aria-label={`${score} points`}>{score.toLocaleString()}</strong>
                            </div>
                        ))}

                        <p className="lr-room-label">Room: {roomId}</p>
                    </aside>
                </div>
            )}
        </ListeningRoom>
    );
}

