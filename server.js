const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

const salas = {};

io.on('connection', (socket) => {
  socket.on('unirse_sala', (codigoSala) => {
    const numJugadores = salas[codigoSala] ? salas[codigoSala].length : 0;

    if (numJugadores >= 2) {
      socket.emit('sala_llena');
      return;
    }

    socket.join(codigoSala);
    if (!salas[codigoSala]) salas[codigoSala] = [];
    salas[codigoSala].push(socket.id);

    const colorAsignado = numJugadores === 0 ? 'blancas' : 'negras';
    socket.emit('color_asignado', colorAsignado);

    if (salas[codigoSala].length === 2) {
      io.to(codigoSala).emit('iniciar_partida');
    }
  });

  socket.on('enviar_movimiento', (datos) => {
    socket.to(datos.sala).emit('recibir_movimiento', datos);
  });

  socket.on('disconnect', () => {
    for (const codigo in salas) {
      const idx = salas[codigo].indexOf(socket.id);
      if (idx !== -1) {
        salas[codigo].splice(idx, 1);
        io.to(codigo).emit('rival_desconectado');
        if (salas[codigo].length === 0) delete salas[codigo];
      }
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Servidor en puerto ${PORT}`));
