const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname)));

// Хранилище рейтинга (в памяти, при перезапуске сервера сбрасывается)
let leaderboard = [];

io.on('connection', (socket) => {
    console.log('Игрок подключился:', socket.id);

    // Отправляем текущий рейтинг новому игроку
    socket.emit('leaderboard', leaderboard);

    // Игрок набрал очки
    socket.on('score', (data) => {
        const { name, score } = data;
        const existing = leaderboard.find(p => p.name === name);
        if (existing) {
            if (score > existing.score) existing.score = score;
        } else {
            leaderboard.push({ name, score });
        }
        leaderboard.sort((a, b) => b.score - a.score);
        leaderboard = leaderboard.slice(0, 10); // только топ-10
        io.emit('leaderboard', leaderboard); // рассылаем всем
    });

    // Простое «эхо» для проверки, что другие онлайн
    socket.on('ping', () => {
        io.emit('pong', { id: socket.id, time: Date.now() });
    });

    socket.on('disconnect', () => {
        console.log('Игрок отключился:', socket.id);
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log('Сервер запущен: http://localhost:' + PORT);
});