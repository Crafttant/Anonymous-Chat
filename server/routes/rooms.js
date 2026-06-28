import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dbService } from '../config/db.js';
import { storageService } from '../config/cloudinary.js';

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const TEMP_DIR = path.join(__dirname, '../temp_uploads');

// Ensure temporary uploads directory exists
if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}

// Multer configuration for temporary storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, TEMP_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `temp-${Date.now()}${ext}`);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB max file size limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/webp',
      'video/mp4', 'video/quicktime', 'video/webm',
      'audio/mpeg', 'audio/wav', 'audio/webm', 'audio/ogg', 'audio/mp3', 'audio/m4a'
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Supported types: images (PNG/JPG/GIF/WEBP), videos (MP4/MOV/WEBM), audio (MP3/WAV/WEBM/OGG/M4A).'));
    }
  }
});

// Helper to generate 6-character Room ID/Invite Code
function generateRoomId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Route to create a room
router.post('/', async (req, res) => {
  try {
    const { duration } = req.body; // e.g., '1m', '5m', '10m', '30m', '1h', or numeric string in minutes
    
    let durationMinutes = 10; // default to 10 minutes
    if (duration) {
      if (duration === '1m') durationMinutes = 1;
      else if (duration === '5m') durationMinutes = 5;
      else if (duration === '10m') durationMinutes = 10;
      else if (duration === '30m') durationMinutes = 30;
      else if (duration === '1h') durationMinutes = 60;
      else {
        const parsed = parseInt(duration, 10);
        if (!isNaN(parsed) && parsed > 0) {
          durationMinutes = Math.min(parsed, 1440); // Cap custom duration at 24 hours (1440 minutes)
        }
      }
    }

    // Generate unique Room ID
    let roomId = generateRoomId();
    let existingRoom = await dbService.getRoom(roomId);
    let attempts = 0;
    while (existingRoom && attempts < 10) {
      roomId = generateRoomId();
      existingRoom = await dbService.getRoom(roomId);
      attempts++;
    }

    const expiresAt = new Date(Date.now() + durationMinutes * 60 * 1000);

    const room = await dbService.createRoom({
      roomId,
      expiresAt,
      status: 'active'
    });

    res.status(201).json({
      success: true,
      roomId: room.roomId,
      expiresAt: room.expiresAt,
      durationMinutes
    });
  } catch (error) {
    console.error('Error creating room:', error);
    res.status(500).json({ success: false, message: 'Server error creating room.' });
  }
});

// Route to validate a room
router.get('/:roomId', async (req, res) => {
  try {
    const { roomId } = req.params;
    const room = await dbService.getRoom(roomId.toUpperCase());

    if (!room) {
      return res.status(404).json({ valid: false, message: 'Room not found.' });
    }

    const now = new Date();
    if (new Date(room.expiresAt) <= now || room.status === 'expired') {
      // Room expired
      if (room.status !== 'expired') {
        await dbService.deleteRoom(roomId);
      }
      return res.status(410).json({ valid: false, message: 'This room has expired.' });
    }

    res.json({
      valid: true,
      roomId: room.roomId,
      expiresAt: room.expiresAt,
      participantsCount: room.participants ? room.participants.length : 0
    });
  } catch (error) {
    console.error('Error validating room:', error);
    res.status(500).json({ valid: false, message: 'Server error validating room.' });
  }
});

// Route to upload media files inside a room
router.post('/:roomId/upload', upload.single('file'), async (req, res) => {
  try {
    const { roomId } = req.params;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ success: false, message: 'No file uploaded.' });
    }

    // Check if room is valid and active
    const room = await dbService.getRoom(roomId.toUpperCase());
    if (!room || new Date(room.expiresAt) <= new Date() || room.status === 'expired') {
      // Clean up temp file
      if (fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
      return res.status(400).json({ success: false, message: 'Room has expired or does not exist.' });
    }

    // Upload using storage service
    const uploadResult = await storageService.uploadFile(file, roomId.toUpperCase());

    res.json({
      success: true,
      fileUrl: uploadResult.url,
      fileType: uploadResult.type,
      originalName: file.originalname
    });
  } catch (error) {
    console.error('File upload error:', error);
    res.status(500).json({ success: false, message: error.message || 'File upload failed.' });
  }
});

export default router;
