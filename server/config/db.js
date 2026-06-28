import mongoose from 'mongoose';

// Fallback in-memory database store
const memoryStore = {
  rooms: new Map(),       // roomId -> room object
  messages: new Map(),    // roomId -> array of message objects
  whiteboards: new Map(), // roomId -> array of strokes
};

// Define Mongoose schemas in case MongoDB is configured
const RoomSchema = new mongoose.Schema({
  roomId: { type: String, required: true, unique: true },
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true },
  participants: [{
    id: { type: String, required: true },
    name: { type: String, required: true },
    joinedAt: { type: Date, default: Date.now }
  }],
  status: { type: String, default: 'active' }
});

const MessageSchema = new mongoose.Schema({
  roomId: { type: String, required: true },
  senderId: { type: String, required: true },
  senderName: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, enum: ['text', 'image', 'video', 'audio'], default: 'text' },
  timestamp: { type: Date, default: Date.now },
  reactions: [{
    user: { type: String },
    userName: { type: String },
    emoji: { type: String }
  }]
});

const WhiteboardSchema = new mongoose.Schema({
  roomId: { type: String, required: true, unique: true },
  strokes: { type: Array, default: [] },
  updatedAt: { type: Date, default: Date.now }
});

let RoomModel, MessageModel, WhiteboardModel;
let isConnected = false;

export async function connectDB() {
  if (process.env.MONGODB_URI) {
    try {
      await mongoose.connect(process.env.MONGODB_URI);
      isConnected = true;
      console.log('MongoDB connected successfully.');
      RoomModel = mongoose.model('Room', RoomSchema);
      MessageModel = mongoose.model('Message', MessageSchema);
      WhiteboardModel = mongoose.model('Whiteboard', WhiteboardSchema);
    } catch (error) {
      console.error('MongoDB connection failed, falling back to in-memory store:', error.message);
      isConnected = false;
    }
  } else {
    console.log('MONGODB_URI not provided. Running in-memory database mode.');
    isConnected = false;
  }
}

// Unified dbService API
export const dbService = {
  // Rooms
  createRoom: async (roomData) => {
    if (isConnected) {
      return await RoomModel.create(roomData);
    } else {
      const room = {
        ...roomData,
        createdAt: new Date(),
        participants: [],
        status: 'active'
      };
      memoryStore.rooms.set(roomData.roomId, room);
      return room;
    }
  },

  getRoom: async (roomId) => {
    if (isConnected) {
      return await RoomModel.findOne({ roomId });
    } else {
      return memoryStore.rooms.get(roomId) || null;
    }
  },

  addParticipant: async (roomId, participant) => {
    if (isConnected) {
      return await RoomModel.findOneAndUpdate(
        { roomId },
        { $push: { participants: participant } },
        { new: true }
      );
    } else {
      const room = memoryStore.rooms.get(roomId);
      if (room) {
        if (!room.participants.some(p => p.id === participant.id)) {
          room.participants.push({ ...participant, joinedAt: new Date() });
        }
        return room;
      }
      return null;
    }
  },

  removeParticipant: async (roomId, participantId) => {
    if (isConnected) {
      return await RoomModel.findOneAndUpdate(
        { roomId },
        { $pull: { participants: { id: participantId } } },
        { new: true }
      );
    } else {
      const room = memoryStore.rooms.get(roomId);
      if (room) {
        room.participants = room.participants.filter(p => p.id !== participantId);
        return room;
      }
      return null;
    }
  },

  getExpiredRooms: async () => {
    const now = new Date();
    if (isConnected) {
      return await RoomModel.find({ expiresAt: { $lte: now }, status: 'active' });
    } else {
      const expired = [];
      for (const [roomId, room] of memoryStore.rooms.entries()) {
        if (new Date(room.expiresAt) <= now && room.status === 'active') {
          expired.push(room);
        }
      }
      return expired;
    }
  },

  deleteRoom: async (roomId) => {
    if (isConnected) {
      await RoomModel.deleteOne({ roomId });
      await MessageModel.deleteMany({ roomId });
      await WhiteboardModel.deleteOne({ roomId });
    } else {
      memoryStore.rooms.delete(roomId);
      memoryStore.messages.delete(roomId);
      memoryStore.whiteboards.delete(roomId);
    }
    console.log(`Room ${roomId} and all associated data permanently deleted.`);
  },

  // Messages
  saveMessage: async (msgData) => {
    if (isConnected) {
      return await MessageModel.create(msgData);
    } else {
      const msg = {
        ...msgData,
        _id: Math.random().toString(36).substring(2, 9),
        timestamp: new Date(),
        reactions: []
      };
      if (!memoryStore.messages.has(msgData.roomId)) {
        memoryStore.messages.set(msgData.roomId, []);
      }
      memoryStore.messages.get(msgData.roomId).push(msg);
      return msg;
    }
  },

  getMessages: async (roomId) => {
    if (isConnected) {
      return await MessageModel.find({ roomId }).sort({ timestamp: 1 });
    } else {
      return memoryStore.messages.get(roomId) || [];
    }
  },

  addReaction: async (roomId, messageId, reaction) => {
    if (isConnected) {
      // Find message and add reaction
      return await MessageModel.findByIdAndUpdate(
        messageId,
        { $push: { reactions: reaction } },
        { new: true }
      );
    } else {
      const messages = memoryStore.messages.get(roomId) || [];
      const msg = messages.find(m => m._id === messageId);
      if (msg) {
        if (!msg.reactions) msg.reactions = [];
        // Optional: remove existing reaction by this user to avoid duplicates
        msg.reactions = msg.reactions.filter(r => r.user !== reaction.user);
        msg.reactions.push(reaction);
        return msg;
      }
      return null;
    }
  },

  // Whiteboard
  saveWhiteboard: async (roomId, strokes) => {
    if (isConnected) {
      return await WhiteboardModel.findOneAndUpdate(
        { roomId },
        { strokes, updatedAt: new Date() },
        { upsert: true, new: true }
      );
    } else {
      memoryStore.whiteboards.set(roomId, strokes);
      return strokes;
    }
  },

  getWhiteboard: async (roomId) => {
    if (isConnected) {
      const wb = await WhiteboardModel.findOne({ roomId });
      return wb ? wb.strokes : [];
    } else {
      return memoryStore.whiteboards.get(roomId) || [];
    }
  }
};
