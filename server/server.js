import 'dotenv/config';
import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import { connectDB, dbService } from './config/db.js';
import { connectRedis } from './config/redis.js';
import { storageService } from './config/cloudinary.js';
import roomRouter from './routes/rooms.js';
import { initializeSockets } from './socket/handlers.js';


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.join(__dirname, 'uploads');

// Ensure uploads folder exists
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const app = express();
const server = http.createServer(app);

// Configure CORS for Express
app.use(cors({
  origin: '*', // In development, allow all origins
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true
}));

app.use(express.json());

// Serve local static uploaded files
app.use('/uploads', express.static(UPLOADS_DIR));

// API Routes
app.use('/api/rooms', roomRouter);

// Basic health check
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', time: new Date() });
});

// Configure Socket.io
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Initialize Socket event handlers
initializeSockets(io);

// Background room cleaner task (runs every 5 seconds)
async function startExpirationSweeper() {
  setInterval(async () => {
    try {
      const expiredRooms = await dbService.getExpiredRooms();
      
      for (const room of expiredRooms) {
        const roomId = room.roomId;
        console.log(`Sweeping expired room: ${roomId}`);

        // 1. Notify all connected sockets in that room
        io.to(roomId).emit('session-expired', {
          roomId,
          message: 'This room has expired.'
        });

        // 2. Disconnect all sockets currently in the room
        const roomSockets = io.sockets.adapter.rooms.get(roomId);
        if (roomSockets) {
          // Copy socket IDs since we'll modify the room during iteration
          const socketIds = Array.from(roomSockets);
          for (const socketId of socketIds) {
            const socketObj = io.sockets.sockets.get(socketId);
            if (socketObj) {
              console.log(`Disconnecting socket ${socketId} from expired room ${roomId}`);
              socketObj.disconnect(true);
            }
          }
        }

        // 3. Delete files associated with the room (local or Cloudinary)
        await storageService.deleteRoomFiles(roomId);

        // 4. Delete room metadata and messages from the database
        await dbService.deleteRoom(roomId);
      }
    } catch (error) {
      console.error('Error in room expiration sweeper:', error);
    }
  }, 5000);
}

// Start Server
const PORT = process.env.PORT || 5000;
async function bootstrap() {
  await connectDB();
  await connectRedis();
  
  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    startExpirationSweeper();
  });
}

bootstrap();
