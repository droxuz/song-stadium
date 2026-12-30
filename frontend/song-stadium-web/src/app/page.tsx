"use client"
import { ListeningRoom } from "./components/ListeningRoom";
import { GameModeSelect, GAME_MODES } from "./components/GameModeSelect";
import { SearchClock } from "./components/SearchClock";
import { Versus } from "./components/Versus";
import {useEffect, useState} from 'react';
import { useSocket } from './SocketProvider';
import { useRouter } from "next/navigation";

type Match = { roomId: string };
type QueueState = { status: 'offline' | 'idle' | 'queued' } | { status: 'matched'; match: Match };

// How long the match-up is shown before the game opens. The server delays round one by the same
// amount (MATCH_INTRO in backend/src/server.ts), so the 3, 2, 1 countdown still plays in full.
const REVEAL_MS = 3000;

export default function Home() {

  const socket = useSocket();
  const router = useRouter();
  const [queue, setQueue] = useState<QueueState>({ status: 'offline' });
  const [gameMode, setGameMode] = useState(GAME_MODES[0].id);
  const [notice, setNotice] = useState('');

  // Subscribe to the shared socket without owning its connection lifecycle.
  useEffect(() => {
    if (!socket) return;

    const onConnect = () => {
      setQueue({ status: 'idle' });
      setNotice('');
      // "Play again" links here with ?requeue=1; clear it so a refresh does not queue again.
      if (new URLSearchParams(window.location.search).has('requeue')) {
        window.history.replaceState(null, '', '/');
        socket.emit('joinQueue');
      }
    };

    const onConnectError = (error: Error) => {
      console.error("Failed to connect to server:", error.message)
      setQueue({ status: 'offline' });
    };

    const onQueueJoined = () => {
      setQueue({ status: 'queued' });
      setNotice('');
    };

    const onQueueLeft = () => setQueue({ status: 'idle' });

    const onQueueError = (data: { message: string }) => setNotice(data.message);

    const onMatchFound = (match: Match) => setQueue({ status: 'matched', match });

    const onMatchCancelled = () => {
      setQueue({ status: 'idle' });
      setNotice('Rival left');
    };

    const onDisconnect = () => setQueue({ status: 'offline' });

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
  }, [socket]);

  // Leaving or a cancelled match clears the timer before the game opens.
  const roomId = queue.status === 'matched' ? queue.match.roomId : null;
  useEffect(() => {
    if (!roomId) return;
    const timer = setTimeout(() => router.push(`/game/${encodeURIComponent(roomId)}`), REVEAL_MS);
    return () => clearTimeout(timer);
  }, [roomId, router]);

  const handleQueueConnection = (): void => {
    if (!socket?.connected) return;
    socket.emit("joinQueue"); // Emit joinQueue
  };

  const handleQueueDisconnection = (): void => {
    if (!socket?.connected) return;
    socket.emit("leaveQueue"); // Emit leaveQueue
  };

  const searching = queue.status === 'queued';
  const matched = queue.status === 'matched';

  return (
    <ListeningRoom>
      <div className="lr-home">
        {searching || matched
          ? <Versus you="You" rival={matched ? 'Rival' : '???'} open={searching} />
          :""}
        <p className="sr-only" role="status">{searching ? 'Finding a rival' : matched ? 'Rival found' : ''}</p>
        <div className="lr-corner">
          {searching && <>
            <SearchClock />
            <button type="button" className="lr-secondary" onClick={handleQueueDisconnection}>Cancel</button>
          </>}
          {!searching && !matched && <>
            <GameModeSelect modes={GAME_MODES} value={gameMode} onChange={setGameMode} />
            <button type="button" className="lr-primary" disabled={queue.status !== 'idle'} onClick={handleQueueConnection}>
              {queue.status === 'idle' ? 'Find a rival' : 'Connecting…'}
            </button>
          </>}
        </div>
        <p role="alert" className="lr-notice">{notice}</p>
      </div>
    </ListeningRoom>
  );
}
