const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');

const hostname = '127.0.0.1';
const port = 3000;

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const emitNetworkError = (socket, message) => {
    socket.emit('networkError', { message });
};

io.on('connection', (socket) => {
    socket.data.gameId = null;
    socket.data.symbol = null;

    socket.on('createGame', ({ gameId }) => {
        if (!gameId) {
            emitNetworkError(socket, 'Oyun kodu gereklidir.');
            return;
        }

        const room = io.sockets.adapter.rooms.get(gameId);
        if (room && room.size > 0) {
            emitNetworkError(socket, 'Bu oyun kodu zaten aktif.');
            return;
        }

        socket.join(gameId);
        socket.data.gameId = gameId;
        socket.data.symbol = 'X';

        socket.emit('gameCreated', { gameId, symbol: 'X' });
    });

    socket.on('joinGame', ({ gameId }) => {
        if (!gameId) {
            emitNetworkError(socket, 'Oyun kodu gereklidir.');
            return;
        }

        const room = io.sockets.adapter.rooms.get(gameId);
        if (!room) {
            emitNetworkError(socket, 'Bu kod için aktif oyun bulunamadı.');
            return;
        }

        if (room.size >= 2) {
            emitNetworkError(socket, 'Bu oyunda zaten iki oyuncu var.');
            return;
        }

        socket.join(gameId);
        socket.data.gameId = gameId;
        socket.data.symbol = 'O';

        socket.emit('gameJoined', { gameId, symbol: 'O' });
        socket.to(gameId).emit('opponentJoined');
    });

    socket.on('playerMove', ({ gameId, index, symbol }) => {
        const targetGameId = gameId || socket.data.gameId;
        if (!targetGameId) {
            return;
        }

        socket.to(targetGameId).emit('playerMove', { index, symbol });
    });

    socket.on('resetGame', ({ gameId }) => {
        const targetGameId = gameId || socket.data.gameId;
        if (!targetGameId) {
            return;
        }

        socket.to(targetGameId).emit('resetGame');
    });

    socket.on('leaveGame', ({ gameId }) => {
        const targetGameId = gameId || socket.data.gameId;
        if (!targetGameId) {
            return;
        }

        socket.leave(targetGameId);
        socket.to(targetGameId).emit('opponentLeft');
        socket.data.gameId = null;
        socket.data.symbol = null;
    });

    socket.on('disconnect', () => {
        const { gameId } = socket.data;
        if (gameId) {
            socket.to(gameId).emit('opponentLeft');
        }
    });
});

server.listen(port, hostname, () => {
    console.log(`Sunucu çalışıyor: http://${hostname}:${port}/`);
});
