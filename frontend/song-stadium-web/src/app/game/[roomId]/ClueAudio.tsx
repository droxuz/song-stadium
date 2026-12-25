"use client";

import { useEffect, useRef, useState } from "react";
import type { ClueIdentity, GameConnection } from "@/lib/game-connection";
import { readClueWaveform, type ClueWaveformData } from "@/lib/clue-waveform";
import ClueWaveform from "./ClueWaveform";

// Mounted with a new key for each clue. URLs and playback belong only to this browser.
export default function ClueAudio({ socket, roomId, roundNumber, clueIndex, disabled, volume, available }: ClueIdentity & {
    socket: GameConnection;
    disabled: boolean;
    volume: number;
    available: boolean;
}) {
    const audio = useRef<HTMLAudioElement>(null);
    const [source, setSource] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [retry, setRetry] = useState(0);
    const [waveform, setWaveform] = useState<ClueWaveformData | null>(null);
    const [waveformError, setWaveformError] = useState(false);
    const [playing, setPlaying] = useState(false);
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        if (!available) return;
        let objectUrl: string | undefined;
        const element = audio.current;
        const matches = (data: ClueIdentity) => data.roomId === roomId &&
            data.roundNumber === roundNumber && data.clueIndex === clueIndex;
        const timeout = setTimeout(() => setError("Audio didn’t load."), 15_000);

        function receive(data: ClueIdentity & { audio: ArrayBuffer; mimeType: string }) {
            if (!matches(data)) return;
            clearTimeout(timeout);
            if (objectUrl) URL.revokeObjectURL(objectUrl);
            objectUrl = URL.createObjectURL(new Blob([data.audio], { type: "audio/wav" }));
            try {
                setWaveform(readClueWaveform(data.audio));
                setWaveformError(false);
            } catch {
                // A display failure must not prevent the user listening/guessing.
                setWaveform(null);
                setWaveformError(true);
            }
            setProgress(0);
            setSource(objectUrl);
            setError(null);
        }

        function receiveError(data: ClueIdentity & { message: string }) {
            if (!matches(data)) return;
            clearTimeout(timeout);
            setError(data.message);
        }

        socket.on("clueAudio", receive);
        socket.on("clueAudioError", receiveError);
        socket.emit("getClueAudio", { roomId, roundNumber, clueIndex });
        return () => {
            clearTimeout(timeout);
            socket.off("clueAudio", receive);
            socket.off("clueAudioError", receiveError);
            element?.pause();
            element?.removeAttribute("src");
            element?.load();
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [socket, roomId, roundNumber, clueIndex, retry, available]);

    useEffect(() => {
        if (!playing) return;
        let frame: number;
        function update() {
            const element = audio.current;
            const duration = waveform?.duration ?? element?.duration ?? 0;
            if (element && Number.isFinite(duration) && duration > 0) {
                setProgress(Math.max(0, Math.min(1, element.currentTime / duration)));
            }
            frame = requestAnimationFrame(update);
        }
        frame = requestAnimationFrame(update);
        return () => cancelAnimationFrame(frame);
    }, [playing, waveform]);

    useEffect(() => {
        if (disabled) audio.current?.pause();
    }, [disabled]);

    useEffect(() => {
        if (audio.current) audio.current.volume = volume;
    }, [volume]);

    async function togglePlayback() {
        const element = audio.current;
        if (!element || !source || disabled) return;
        if (!element.paused) {
            element.pause();
            return;
        }
        try {
            setError(null);
            // Resume from the paused position; restart only once the clue has finished.
            if (element.ended) {
                setProgress(0);
                element.currentTime = 0;
            }
            await element.play();
        } catch {
            setError("Couldn’t play that.");
        }
    }

    return (
        <>
            <audio ref={audio} src={source ?? undefined} preload="auto"
                onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
                onEnded={() => { setPlaying(false); setProgress(1); }}
                onError={() => { if (available) setError("Audio didn’t load."); }} />
            <div className="lr-clue">
                <button type="button" onClick={togglePlayback} disabled={disabled || !source || !available}
                    className="lr-play" aria-label={playing ? "Pause clue" : "Play clue"}>
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        {playing
                            ? <path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" />
                            : <path d="M8 5v14l11-7z" fill="currentColor" />}
                    </svg>
                </button>
                {error && available ? <div role="alert" className="lr-audio-error">
                    <p>{error}</p>
                    <button type="button" className="lr-text-button" disabled={disabled} onClick={() => {
                        setSource(null);
                        setError(null);
                        setWaveform(null);
                        setWaveformError(false);
                        setProgress(0);
                        setRetry(value => value + 1);
                    }}>Retry</button>
                </div> : <ClueWaveform data={waveform} progress={progress} loading={available && !waveformError} />}
            </div>
        </>
    );
}
