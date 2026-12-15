"use client"
import { ListeningRoom } from "./components/ListeningRoom";
import { PixelSkyline } from "./components/PixelSkyline";
import { GameModeSelect, GAME_MODES } from "./components/GameModeSelect";
import {useEffect, useState} from 'react';
import { useSocket } from './SocketProvider';
import { useRouter } from "next/navigation";

type Match = { roomId: string; playerIDs: [string, string] };
type QueueStatus = 'connecting' | 'idle' | 'queued' | 'matched' | 'disconnected';


export default function Home() {

  const socket = useSocket();
  const router = useRouter();
  const [status, setStatus] = useState<QueueStatus>('connecting');
  const [gameMode, setGameMode] = useState(GAME_MODES[0].id);
  const [message, setMessage] = useState('Connecting to the server…');

  // Subscribe to the shared socket without owning its connection lifecycle.
  useEffect(() => {
    if (!socket) return;

    const onConnect = () => {
      console.log(`Connected to Server: ${socket.id}`)
      setStatus('idle');
      setMessage('Connected. Join the queue to find an opponent.');
    };

    const onConnectError = (error: Error) => {
      console.error("Failed to connect to server:", error.message)
      setStatus('disconnected');
      setMessage('Cannot connect to the server. Retrying…');
    };

    const onQueueJoined = (data: { message: string }) => {
      console.log(data.message);
      setStatus('queued');
      setMessage('Waiting for another player…');
    };

    const onQueueLeft = (data: { message: string }) => {
      console.log(data.message);
      setStatus('idle');
      setMessage(data.message);
    };

    const onQueueError = (data: { message: string }) => {
      console.log(data.message);
      setMessage(data.message);
    };

    const onMatchFound = (data: Match) => {
      setStatus('matched');
      router.push(`/game/${encodeURIComponent(data.roomId)}`);
      setMessage('Match found! Both players have joined the lobby.');
    };

    const onMatchCancelled = (data: { roomId: string; message: string }) => {
      setStatus('idle');
      setMessage(data.message);
    };

    const onDisconnect = () => {
      setStatus('disconnected');
      setMessage('Disconnected. Reconnect before joining another queue.');
    };

    socket.on('connect', onConnect);
    socket.on('connect_error', onConnectError);
    socket.on('queueJoined', onQueueJoined);
    socket.on('queueLeft', onQueueLeft);
    socket.on('queueError', onQueueError);
    socket.on('matchFound', onMatchFound);
    socket.on('matchCancelled', onMatchCancelled);
    socket.on('disconnect', onDisconnect);

    if (socket.connected) onConnect();

    return() => {
      socket.off('connect', onConnect);
      socket.off('connect_error', onConnectError);
      socket.off('queueJoined', onQueueJoined);
      socket.off('queueLeft', onQueueLeft);
      socket.off('queueError', onQueueError);
      socket.off('matchFound', onMatchFound);
      socket.off('matchCancelled', onMatchCancelled);
      socket.off('disconnect', onDisconnect);
    }
  }, [socket, router]);

  const handleQueueConnection = (): void => {
    if (!socket?.connected) return;
    console.log(`Attempt to join queue`)
    socket.emit("joinQueue"); // Emit joinQueue
  };

  const handleQueueDisconnection = (): void => {
    if (!socket?.connected) return;
    console.log(`Attempt to leave queue`)
    socket.emit("leaveQueue"); // Emit leaveQueue
  };

  return (
    <ListeningRoom backdrop={<PixelSkyline className="pixel-skyline-backdrop" />}>
      <div className="lr-home">
        <div className="lr-play-stack">
          <GameModeSelect modes={GAME_MODES} value={gameMode} onChange={setGameMode} disabled={status === 'queued' || status === 'matched'} />
          {status === 'queued' ? (
            <button type="button" className="lr-secondary lr-play-button" onClick={handleQueueDisconnection}>Leave queue <span aria-hidden="true">↗</span></button>
          ) : (
            <button type="button" className="lr-primary lr-play-button" disabled={status !== 'idle'} onClick={handleQueueConnection}>
              {status === 'matched' ? 'Opening your match…' : status === 'connecting' ? 'Connecting…' : status === 'disconnected' ? 'Waiting for connection…' : 'Find a match'}<span aria-hidden="true">↗</span>
            </button>
          )}
        </div>
      </div>
    </ListeningRoom>
  );
}
