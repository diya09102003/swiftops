import { createServer } from 'node:http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { createDb } from './config/db.js';
import { createApp } from './app.js';
import { SECRET, PORT } from './config/env.js';

const query = await createDb();
let io;
// Only a "changed" signal is sent; clients refetch through the role-checked API
const server = createServer(createApp(query, () => io.emit('changed')));
io = new Server(server, { cors: { origin: process.env.APP_URL || false } });
io.use((socket, next) => {
  try { jwt.verify(socket.handshake.auth.token, SECRET); next(); } catch { next(new Error('Unauthorized')); }
});
server.listen(PORT, () => console.log('API running at http://localhost:4000'));
