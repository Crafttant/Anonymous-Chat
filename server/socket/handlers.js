import { dbService } from '../config/db.js';

export function initializeSockets(io) {
  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // Join room event
    socket.on('join-room', async ({ roomId, name, userId }) => {
      const roomKey = roomId.toUpperCase();
      socket.roomId = roomKey;
      socket.userId = userId;
      socket.userName = name;

      // Join socket room
      socket.join(roomKey);
      console.log(`User ${name} (${userId}) joined room: ${roomKey}`);

      // Save participant to DB
      const participant = { id: userId, name };
      const updatedRoom = await dbService.addParticipant(roomKey, participant);

      if (updatedRoom) {
        // Fetch message history and whiteboard history
        const messages = await dbService.getMessages(roomKey);
        const whiteboardStrokes = await dbService.getWhiteboard(roomKey);

        // Send initial room details back to the joiner
        socket.emit('room-init', {
          room: updatedRoom,
          messages,
          whiteboardStrokes
        });

        // Notify other room participants
        socket.to(roomKey).emit('user-joined', {
          userId,
          name,
          joinedAt: new Date()
        });

        // Send update participant list to everyone in room
        io.to(roomKey).emit('participants-update', updatedRoom.participants);
      }
    });

    // Message sending event
    socket.on('send-message', async (messageData) => {
      const { roomId } = socket;
      if (!roomId) return;

      const savedMsg = await dbService.saveMessage({
        roomId,
        senderId: socket.userId,
        senderName: socket.userName,
        message: messageData.message,
        type: messageData.type || 'text'
      });

      io.to(roomId).emit('receive-message', savedMsg);
    });

    // Message reactions event
    socket.on('add-reaction', async ({ messageId, emoji }) => {
      const { roomId, userId, userName } = socket;
      if (!roomId || !userId) return;

      const reaction = { user: userId, userName, emoji };
      const updatedMsg = await dbService.addReaction(roomId, messageId, reaction);

      if (updatedMsg) {
        io.to(roomId).emit('message-reaction-updated', {
          messageId,
          reactions: updatedMsg.reactions
        });
      }
    });

    // Typing status events
    socket.on('typing', () => {
      const { roomId, userId, userName } = socket;
      if (!roomId) return;
      socket.to(roomId).emit('user-typing', { userId, userName, isTyping: true });
    });

    socket.on('stop-typing', () => {
      const { roomId, userId } = socket;
      if (!roomId) return;
      socket.to(roomId).emit('user-typing', { userId, isTyping: false });
    });

    // Rich Presence State (e.g. viewing, drawing on whiteboard, recording audio)
    socket.on('presence-status', ({ status }) => {
      // status can be: 'idle', 'recording', 'drawing', 'typing'
      const { roomId, userId, userName } = socket;
      if (!roomId) return;
      socket.to(roomId).emit('user-presence', { userId, userName, status });
    });

    // Whiteboard Sync Events
    socket.on('whiteboard-draw', async ({ strokes }) => {
      const { roomId } = socket;
      if (!roomId) return;

      // Broadcast the drawing stroke to others in the room
      socket.to(roomId).emit('whiteboard-draw', { strokes });

      // Save updated whiteboard content to DB
      await dbService.saveWhiteboard(roomId, strokes);
    });

    socket.on('whiteboard-clear', async () => {
      const { roomId } = socket;
      if (!roomId) return;

      // Broadcast board clear to room
      socket.to(roomId).emit('whiteboard-clear');

      // Clear whiteboard in DB
      await dbService.saveWhiteboard(roomId, []);
    });

    // --- WebRTC Peer-to-Peer Mesh Calling Signaling ---
    
    // User signaling that they are entering the voice/video call session
    socket.on('call-join', ({ video, audio }) => {
      const { roomId, userId, userName } = socket;
      if (!roomId || !userId) return;

      console.log(`User ${userName} (${userId}) joined call in room ${roomId}`);
      
      // Notify other users that a new peer has joined the call
      socket.to(roomId).emit('call-user-joined', {
        userId,
        userName,
        video,
        audio
      });
    });

    // Relay WebRTC Offer from sender to a specific target user
    socket.on('webrtc-offer', ({ targetUserId, sdp }) => {
      const { userId, userName } = socket;
      console.log(`Relaying WebRTC offer from ${userName} (${userId}) to ${targetUserId}`);
      io.to(targetUserId).emit('webrtc-offer', {
        senderId: userId,
        senderName: userName,
        sdp
      });
    });

    // Relay WebRTC Answer from responder to a specific target user
    socket.on('webrtc-answer', ({ targetUserId, sdp }) => {
      const { userId } = socket;
      console.log(`Relaying WebRTC answer from ${userId} to ${targetUserId}`);
      io.to(targetUserId).emit('webrtc-answer', {
        senderId: userId,
        sdp
      });
    });

    // Relay ICE candidate between peers
    socket.on('webrtc-candidate', ({ targetUserId, candidate }) => {
      const { userId } = socket;
      io.to(targetUserId).emit('webrtc-candidate', {
        senderId: userId,
        candidate
      });
    });

    // User updates their calling media status (muting mic, turning camera off)
    socket.on('call-media-state', ({ video, audio }) => {
      const { roomId, userId } = socket;
      if (!roomId) return;
      socket.to(roomId).emit('call-media-updated', {
        userId,
        video,
        audio
      });
    });

    // User manually leaves call
    socket.on('call-leave', () => {
      const { roomId, userId, userName } = socket;
      if (!roomId || !userId) return;
      console.log(`User ${userName} (${userId}) left call in room ${roomId}`);
      socket.to(roomId).emit('call-user-left', { userId, userName });
    });

    // Disconnect event
    socket.on('disconnect', async () => {
      const { roomId, userId, userName } = socket;
      console.log(`Socket disconnected: ${socket.id} (User: ${userName}, Room: ${roomId})`);

      if (roomId && userId) {
        // Remove participant from room database
        const updatedRoom = await dbService.removeParticipant(roomId, userId);

        // Notify remaining participants in the room
        socket.to(roomId).emit('user-left', { userId, userName });
        
        // Notify call participants that this user disconnected
        socket.to(roomId).emit('call-user-left', { userId, userName });

        if (updatedRoom) {
          io.to(roomId).emit('participants-update', updatedRoom.participants);
        }
      }
    });
  });
}
