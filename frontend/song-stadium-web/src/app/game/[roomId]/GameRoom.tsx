"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { useSocket } from "../../SocketProvider";
import ClueAudio from "./ClueAudio";
import SongSearch from "./SongSearch";
import type { SongOption } from "@/lib/song-search";
import type { ActionResult, GameConnection, PlayerGameView } from "@/lib/game-connection";
import { CLUES, pointsNow } from "@/lib/points";
import { ListeningRoom } from "../../components/ListeningRoom";
import { Scoreboard } from "../../components/Scoreboard";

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
    const [feedback, setFeedback] = useState<{ text: string; good: boolean } | null>(null);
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
                setError("Game didn’t load");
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
                setFeedback(null);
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
                setFeedback({ text: "Too late", good: false });
                handleGetState();
                return;
            }
            if (isGuess) {
                setSongId("");
                setSongQuery("");
                setFeedback(data.correct
                    ? { text: `+${data.score ?? 0}`, good: true }
                    : { text: "Nope", good: false });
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

        function handleCancelled(data: { roomId: string }) {
            if (data.roomId !== roomId) return;
            handleGameError({ message: "Rival left" });
            setCancelled(true);
        }

        function handleDisconnect() {
            clearTimeout(stateTimeout);
            actionPending.current = false;
            setPending(false);
            setGame(null);
            setError("Connection lost");
        }

        function handleConnectError() {
            handleDisconnect();
            setError("Reconnecting…");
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
            setError("No response");
        }, 8000);
        return () => clearTimeout(timeout);
    }, [pending]);

    // A wrong guess stings for a moment; a correct one lasts until the next round.
    useEffect(() => {
        if (!feedback || feedback.good) return;
        const timeout = setTimeout(() => setFeedback(null), 1600);
        return () => clearTimeout(timeout);
    }, [feedback]);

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
        setFeedback(null);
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
    const margin = myScore - opponentScore;
    // Covers the controls whenever the player can only wait.
    const overlay = countingDown ? String(startsIn)
        : game?.roundPhase === "reveal" ? "Next round" : game?.finishedRound ? "Waiting for rival" : null;

    const requeueLink = <Link href="/?requeue=1" className="lr-primary" onClick={onRequeue ? event => {
        event.preventDefault();
        onRequeue();
    } : undefined}>Play again</Link>;
    const homeLink = <Link href="/" className="lr-secondary">Home</Link>;

    return (
        <ListeningRoom inGame>
            {game && !finished && <label className="lr-volume" style={{ "--lr-volume-fill": `${Math.round(volume * 100)}%` } as CSSProperties}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M3 9v6h4l5 5V4L7 9z" fill="currentColor" />
                    <path d="M16 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                <input type="range" min="0" max="100" step="1" aria-label="Volume" value={Math.round(volume * 100)}
                    onChange={event => setVolume(Number(event.target.value) / 100)} />
            </label>}

            {error && <section className="lr-panel lr-ending" aria-label="Game unavailable">
                <h1 role="alert">{error}</h1>
                <div className="lr-match-actions">
                    {cancelled && requeueLink}
                    {!cancelled && socket?.connected && <button type="button" className="lr-primary"
                        onClick={() => setRequestVersion(version => version + 1)}>Retry</button>}
                    {homeLink}
                </div>
            </section>}

            {game && <>
                <Scoreboard myScore={myScore} rivalScore={opponentScore} roundNumber={game.roundNumber}
                    secondsLeft={game.roundPhase === "guessing" ? secondsLeft : null}
                    low={game.roundPhase === "guessing" && !countingDown && secondsLeft <= 10} />
                {finished ? <section className="lr-panel lr-ending" aria-label="Match complete" data-lost={margin < 0 || undefined}>
                    <h1>{margin > 0 ? "You win" : margin < 0 ? "You lose" : "Tie"}</h1>
                    {margin !== 0 && <p>By {Math.abs(margin).toLocaleString()} points</p>}
                    <div className="lr-match-actions">{requeueLink}{homeLink}</div>
                </section> : <section className="lr-panel lr-console" aria-label="Song clue"
                    data-waiting={overlay !== null || undefined} data-missed={feedback?.good === false || undefined}>
                    {feedback && <b className="lr-shout" data-good={feedback.good || undefined} aria-hidden="true">{feedback.text}</b>}
                    {overlay && <div className="lr-overlay" role="status" aria-live="assertive">
                        {countingDown && <span>Round {game.roundNumber}</span>}
                        <b key={overlay} data-count={countingDown || undefined}>{overlay}</b>
                    </div>}
                    {socket && <ClueAudio key={`${game.roundNumber}:${game.clueIndex}`} socket={socket}
                        roomId={roomId} roundNumber={game.roundNumber} clueIndex={game.clueIndex}
                        disabled={!canAct} volume={volume}
                        available={Boolean(socket.connected && !error && !cancelled && game.roundPhase === "guessing" && !countingDown && !game.finishedRound && secondsLeft > 0)} />}
                    <div className="lr-clues" role="img" aria-label={`Clue ${game.clueIndex + 1} of ${CLUES.length}, ${game.clueSeconds} seconds`}>
                        {CLUES.map(({ seconds }, index) => (
                            <div key={seconds} className={index <= game.clueIndex ? "unlocked" : undefined}>
                                <i /><span>{seconds}s</span>
                            </div>
                        ))}
                    </div>
                    <form onSubmit={handleSubmitGuess} className="lr-guess">
                        <SongSearch songs={songs} query={songQuery} selectedId={songId} disabled={!canAct}
                            onChange={(query, id) => { setSongQuery(query); setSongId(id); }} />
                        <button type="submit" disabled={!canAct || !songId.trim()} className="lr-primary">Guess
                            {/* Drains with the clock and drops with each clue. */}
                            <span className="lr-stake" aria-hidden="true">+{pointsNow(game.clueIndex, game.roundStartsAt, game.roundEndsAt, now)}</span></button>
                        <button type="button" disabled={!canAct} className="lr-secondary" onClick={() => sendAction("skipClue")}>Skip</button>
                    </form>
                    <p role="status" className="sr-only">{feedback?.text}</p>
                </section>}
            </>}
        </ListeningRoom>
    );
}
