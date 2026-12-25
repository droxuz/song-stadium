"use client"
import { ListeningRoom } from "./components/ListeningRoom";
import { GameModeSelect, GAME_MODES } from "./components/GameModeSelect";
import { AvatarEditor } from "./components/AvatarEditor";
import { AvatarSprite } from "./components/AvatarSprite";
import { MatchScreen } from "./components/MatchScreen";
import { avatarCode, parseAvatar } from "@/lib/avatar";
import { useAvatar } from "@/lib/use-avatar";
import {useEffect, useState} from 'react';
import { useSocket } from './SocketProvider';
import { useRouter } from "next/navigation";

type Match = { roomId: string; opponentAvatar?: string };
type QueueState = { status: 'offline' | 'idle' | 'queued' } | { status: 'matched'; match: Match };

// How long the opponent is shown before the game opens. The server delays round one by the same
// amount (MATCH_INTRO in backend/src/server.ts), so the 3, 2, 1 countdown still plays in full.
const REVEAL_MS = 3000;

export default function Home() {

  const socket = useSocket();
  const router = useRouter();
  const avatar = useAvatar();
  const [queue, setQueue] = useState<QueueState>({ status: 'offline' });
  const [gameMode, setGameMode] = useState(GAME_MODES[0].id);
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState(false);

  // Subscribe to the shared socket without owning its connection lifecycle.
  useEffect(() => {
    if (!socket || !avatar) return;

    const onConnect = () => {
      setQueue({ status: 'idle' });
      setNotice('');
      // "Play again" links here with ?requeue=1; clear it so a refresh does not queue again.
      if (new URLSearchParams(window.location.search).has('requeue')) {
        window.history.replaceState(null, '', '/');
        socket.emit('joinQueue', { avatar });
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
  }, [socket, avatar]);

  // Leaving or a cancelled match clears the timer before the game opens.
  const roomId = queue.status === 'matched' ? queue.match.roomId : null;
  useEffect(() => {
    if (!roomId) return;
    const timer = setTimeout(() => router.push(`/game/${encodeURIComponent(roomId)}`), REVEAL_MS);
    return () => clearTimeout(timer);
  }, [roomId, router]);

  const handleQueueConnection = (): void => {
    if (!socket?.connected) return;
    socket.emit("joinQueue", { avatar }); // Emit joinQueue
  };

  const handleQueueDisconnection = (): void => {
    if (!socket?.connected) return;
    socket.emit("leaveQueue"); // Emit leaveQueue
  };

  if (queue.status === 'queued' || queue.status === 'matched') {
    return (
      <ListeningRoom inGame>
        <MatchScreen code={avatar} onCancel={handleQueueDisconnection}
          opponentCode={queue.status === 'matched' ? avatarCode(parseAvatar(queue.match.opponentAvatar)) : null} />
        <p role="alert" className="lr-notice">{notice}</p>
      </ListeningRoom>
    );
  }

  return (
    <ListeningRoom>
      <div className="lr-home">
        <div className="lr-play-stack">
          <div className="lr-play-top">
            <GameModeSelect modes={GAME_MODES} value={gameMode} onChange={setGameMode} />
            <button type="button" className="lr-me" aria-label="Customize avatar" onClick={() => setEditing(true)}>
              {avatar && <AvatarSprite code={avatar} />}
              <svg className="lr-me-edit" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z" fill="currentColor" /></svg>
            </button>
          </div>
          <button type="button" className="lr-primary lr-play-button" disabled={queue.status !== 'idle'} onClick={handleQueueConnection}>
            {queue.status === 'idle' ? 'Play' : 'Connecting…'}
          </button>
          <p role="alert" className="lr-notice">{notice}</p>
        </div>
      </div>
      {editing && avatar && <AvatarEditor code={avatar} onClose={() => setEditing(false)} />}
    </ListeningRoom>
  );
}
