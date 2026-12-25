import express from 'express';
import { createServer } from 'node:http';
import { Server, type Socket } from 'socket.io';
import { randomUUID } from 'node:crypto';
import { createClient } from 'redis';
import { createQueueStore, registerQueueHandlers } from './queue.js';
import { createLobbyManager } from './lobby.js';
import { createGameManager } from './game-session.js';

const app = express();
const server = createServer(app);
const PORT = 3001; //Need to change
const connectedPlayers = new Map<string, Socket>();
const roundDuration = 60 * 1000; // Duration 
const MATCH_INTRO = 3000; // Matches REVEAL_MS in the frontend's page.tsx
const games = createGameManager(connectedPlayers, undefined, roundDuration);

// Creates URLs to listen to
const io = new Server(server, {
    cors: {
        origin: "http://localhost:3000" //Need to Change
    }
})

const redis = createClient({
    url: process.env.REDIS_URL ?? "redis://127.0.0.1:6379", //Need to change
});
const queue = createQueueStore(redis);
const lobbies = createLobbyManager(io, connectedPlayers, queue, {
    onCreated: match => games.startMatch(match, MATCH_INTRO),
    onCancelled: games.removeMatch,
    isFinished: games.isMatchFinished,
    onFinished: games.removeMatch,
});

redis.on('error', (error) => {
    console.error(`Redis Error ${error}`)
});

app.get('/health', (_req, res) => {
    res.status(redis.isReady ? 200 : 503).json({ ready: redis.isReady });
});

async function startServer() {
    await games.prepareAudio();
    console.log('All song clue intervals prepared.');
    await redis.connect();
    console.log("Redis Connected: ", await redis.ping());
    server.listen(PORT, () => {
        console.log(`Server running: ${PORT}`);
    });
}


// On connection and disconnect
// Matchmaker using Time spent in queue, ELO, and player name
io.on('connection', (socket) => {
    const playerID = randomUUID(); // Temporary guest identity for this connection.
    const elo = 150 // Will be from database that holds ELO
    connectedPlayers.set(playerID, socket)// Creates map element of key playerID, value socket
    console.log(`Player Connected: ${socket.id}`);
    socket.on('disconnect', () =>{  
        console.log(`Disconnecting Player: ${playerID}`)
        if (connectedPlayers.get(playerID) === socket){
            connectedPlayers.delete(playerID)
        }
    });

    registerQueueHandlers(socket, playerID, elo, queue, {
        beforeJoin: lobbies.releaseFinishedMatch,
        onQueued: lobbies.matchWaitingPlayers,
        onDisconnected: lobbies.playerDisconnected,
    });

    games.registerHandlers(socket, playerID);

});

startServer().catch((error) => {
    console.error(`Error: ${error}`);
    process.exit(1)
});






