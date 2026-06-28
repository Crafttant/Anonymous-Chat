import { create } from 'zustand';
import { io } from 'socket.io-client';

// Keep WebRTC PeerConnections out of Zustand state to prevent React render loops on complex objects
const peerConnections = new Map();

const iceServers = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' }
  ]
};

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

export const useChatStore = create((set, get) => ({
  // Core Room State
  roomId: '',
  userId: '',
  userName: '',
  roomExists: false,
  expiresAt: null,
  timeLeft: '00:00',
  timeLeftPercent: 100,
  roomExpired: false,

  // Lists & Activity Map
  participants: [],
  messages: [],
  whiteboardStrokes: [],
  whiteboardOpen: false,

  // Presence Status maps: { userId -> true/false or text }
  typingUsers: {},
  presenceStatus: {}, // e.g. { userId: 'drawing' }

  // Socket
  socket: null,

  // Call State
  activeCall: false,
  callType: null, // 'voice' | 'video'
  localStream: null,
  remoteStreams: [], // array of { userId, userName, stream, audio: bool, video: bool }
  isMuted: false,
  isCameraOff: false,

  // Actions
  setRoomId: (roomId) => set({ roomId: roomId.toUpperCase() }),
  setUserId: (userId) => set({ userId }),
  setUserName: (userName) => set({ userName }),
  setWhiteboardOpen: (whiteboardOpen) => set({ whiteboardOpen }),

  // Initialize Socket.io Connection
  initSocket: (roomId, name, userId) => {
    const activeSocket = io(BACKEND_URL);
    set({ socket: activeSocket, roomId: roomId.toUpperCase(), userName: name, userId });

    activeSocket.on('connect', () => {
      console.log('Connected to server socket');
      activeSocket.emit('join-room', { roomId: roomId.toUpperCase(), name, userId });
    });

    // Room Initialization (receives previous history)
    activeSocket.on('room-init', ({ room, messages, whiteboardStrokes }) => {
      set({
        roomExists: true,
        expiresAt: room.expiresAt,
        participants: room.participants,
        messages,
        whiteboardStrokes: whiteboardStrokes || []
      });
      // Start Countdown Timer
      get().startCountdown();
    });

    // New participant joined
    activeSocket.on('user-joined', ({ userId: joinedId, name: joinedName }) => {
      console.log(`User joined room: ${joinedName}`);
      
      // If we are currently in an active call, initiate a WebRTC connection to this new participant
      const { activeCall, callType } = get();
      if (activeCall) {
        console.log(`We are in an active call. Initiating WebRTC offer to new participant: ${joinedName}`);
        get().initiateCallToPeer(joinedId, joinedName, callType === 'video');
      }
    });

    // Participant left
    activeSocket.on('user-left', ({ userId: leftId }) => {
      // Remove typing/presence state
      const { typingUsers, presenceStatus } = get();
      const updatedTyping = { ...typingUsers };
      delete updatedTyping[leftId];
      const updatedPresence = { ...presenceStatus };
      delete updatedPresence[leftId];

      set({ typingUsers: updatedTyping, presenceStatus: updatedPresence });
    });

    // Participants list update
    activeSocket.on('participants-update', (participants) => {
      set({ participants });
    });

    // Message events
    activeSocket.on('receive-message', (message) => {
      set((state) => ({ messages: [...state.messages, message] }));
    });

    // Message reaction updates
    activeSocket.on('message-reaction-updated', ({ messageId, reactions }) => {
      set((state) => ({
        messages: state.messages.map((m) =>
          m._id === messageId ? { ...m, reactions } : m
        )
      }));
    });

    // Typing statuses
    activeSocket.on('user-typing', ({ userId: typerId, userName: typerName, isTyping }) => {
      set((state) => {
        const updated = { ...state.typingUsers };
        if (isTyping) {
          updated[typerId] = typerName;
        } else {
          delete updated[typerId];
        }
        return { typingUsers: updated };
      });
    });

    // Rich Presence Update (viewing, drawing, recording)
    activeSocket.on('user-presence', ({ userId: presId, userName: presName, status }) => {
      set((state) => {
        const updated = { ...state.presenceStatus };
        if (status && status !== 'idle') {
          updated[presId] = { name: presName, status };
        } else {
          delete updated[presId];
        }
        return { presenceStatus: updated };
      });
    });

    // Whiteboard Sync Events
    activeSocket.on('whiteboard-draw', ({ strokes }) => {
      set({ whiteboardStrokes: strokes });
    });

    activeSocket.on('whiteboard-clear', () => {
      set({ whiteboardStrokes: [] });
    });

    // Session Expired Event
    activeSocket.on('session-expired', () => {
      console.log('Room timer expired!');
      get().disconnectSocket();
      set({ roomExpired: true });
    });

    // --- WebRTC signaling callbacks ---
    
    // Remote client tells us they are in the call: we need to send them an offer
    activeSocket.on('call-user-joined', ({ userId: remoteId, userName: remoteName, video }) => {
      const { activeCall } = get();
      if (activeCall) {
        get().initiateCallToPeer(remoteId, remoteName, video);
      }
    });

    // Relay endpoint for WebRTC SDP Offer
    activeSocket.on('webrtc-offer', async ({ senderId, senderName, sdp }) => {
      console.log(`Received WebRTC offer from ${senderName}`);
      const { localStream, socket } = get();
      if (!localStream) return;

      const pc = get().getOrCreatePeerConnection(senderId, senderName);
      
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);

        socket.emit('webrtc-answer', {
          targetUserId: senderId,
          sdp: answer
        });
      } catch (err) {
        console.error('Error handling WebRTC offer:', err);
      }
    });

    // Relay endpoint for WebRTC SDP Answer
    activeSocket.on('webrtc-answer', async ({ senderId, sdp }) => {
      console.log(`Received WebRTC answer from ${senderId}`);
      const pc = peerConnections.get(senderId);
      if (pc) {
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        } catch (err) {
          console.error('Error setting remote answer:', err);
        }
      }
    });

    // Relay endpoint for ICE Candidate
    activeSocket.on('webrtc-candidate', async ({ senderId, candidate }) => {
      const pc = peerConnections.get(senderId);
      if (pc && candidate) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (err) {
          console.error('Error adding ICE candidate:', err);
        }
      }
    });

    // Remote participant leaves the call
    activeSocket.on('call-user-left', ({ userId: leftId }) => {
      console.log(`Participant left the call: ${leftId}`);
      get().removePeerConnection(leftId);
    });

    // Remote participant toggles audio/video
    activeSocket.on('call-media-updated', ({ userId: remoteId, video, audio }) => {
      set((state) => ({
        remoteStreams: state.remoteStreams.map((rs) =>
          rs.userId === remoteId ? { ...rs, video, audio } : rs
        )
      }));
    });
  },

  disconnectSocket: () => {
    const { socket } = get();
    if (socket) {
      socket.disconnect();
    }
    get().leaveCall();
    set({ socket: null, roomExists: false });
  },

  // Start Countdown Timer
  startCountdown: () => {
    const updateTimer = () => {
      const { expiresAt, roomExpired } = get();
      if (!expiresAt || roomExpired) return;

      const expiry = new Date(expiresAt).getTime();
      const now = new Date().getTime();
      const difference = expiry - now;

      if (difference <= 0) {
        set({ timeLeft: '00:00', timeLeftPercent: 0, roomExpired: true });
        get().disconnectSocket();
        return;
      }

      // Format time: MM:SS
      const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((difference % (1000 * 60)) / 1000);
      const minutesStr = String(minutes).padStart(2, '0');
      const secondsStr = String(seconds).padStart(2, '0');

      // Calculate percentage based on initial total time (using minutes limit or approximate created time)
      // Since it's dynamic, we can calculate percent relative to the total time selected
      // To be accurate, we can store a starting duration. Let's just scale over an hour or use the difference
      // relative to a stored createdTime. Let's compute it.
      const initialDiff = get().initialDiff || difference;
      if (!get().initialDiff) {
        set({ initialDiff: difference });
      }

      const percent = Math.max(0, Math.min(100, (difference / initialDiff) * 100));

      set({
        timeLeft: `${minutesStr}:${secondsStr}`,
        timeLeftPercent: percent
      });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    set({ timerInterval: interval });
  },

  // Send message
  sendMessage: (messageText, type = 'text') => {
    const { socket } = get();
    if (socket) {
      socket.emit('send-message', {
        message: messageText,
        type
      });
    }
  },

  // Add Reaction
  addReaction: (messageId, emoji) => {
    const { socket } = get();
    if (socket) {
      socket.emit('add-reaction', { messageId, emoji });
    }
  },

  // Typing status trigger
  setTyping: (isTyping) => {
    const { socket } = get();
    if (socket) {
      socket.emit(isTyping ? 'typing' : 'stop-typing');
    }
  },

  // Rich Presence Updates (viewing, drawing, recording, idle)
  setPresenceStatus: (status) => {
    const { socket } = get();
    if (socket) {
      socket.emit('presence-status', { status });
    }
  },

  // Whiteboard drawing synchronization
  syncWhiteboardDraw: (strokes) => {
    const { socket } = get();
    if (socket) {
      socket.emit('whiteboard-draw', { strokes });
    }
    set({ whiteboardStrokes: strokes });
  },

  syncWhiteboardClear: () => {
    const { socket } = get();
    if (socket) {
      socket.emit('whiteboard-clear');
    }
    set({ whiteboardStrokes: [] });
  },

  // --- WebRTC mesh calling actions ---
  
  joinCall: async (type = 'voice') => {
    try {
      console.log(`Attempting to join WebRTC ${type} call...`);
      const videoConstraints = type === 'video' ? { facingMode: 'user', width: 640, height: 480 } : false;
      
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: videoConstraints
      });

      set({
        localStream: stream,
        activeCall: true,
        callType: type,
        isMuted: false,
        isCameraOff: type === 'voice'
      });

      const { socket } = get();
      if (socket) {
        socket.emit('call-join', {
          video: type === 'video',
          audio: true
        });
      }
    } catch (err) {
      console.error('Failed to access microphone or camera for WebRTC call:', err);
      alert('Could not start call. Please check your camera and microphone permissions.');
    }
  },

  leaveCall: () => {
    const { localStream, socket } = get();
    
    // Stop all local tracks
    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop());
    }

    // Terminate all peer connections
    peerConnections.forEach((pc) => {
      pc.close();
    });
    peerConnections.clear();

    if (socket) {
      socket.emit('call-leave');
    }

    set({
      localStream: null,
      remoteStreams: [],
      activeCall: false,
      callType: null,
      isMuted: false,
      isCameraOff: false
    });
  },

  toggleMute: () => {
    const { localStream, isMuted, socket } = get();
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = isMuted; // Toggle enabled state (if it was muted, enable it)
        const newMuted = !isMuted;
        set({ isMuted: newMuted });

        if (socket) {
          socket.emit('call-media-state', {
            video: !get().isCameraOff,
            audio: !newMuted
          });
        }
      }
    }
  },

  toggleCamera: () => {
    const { localStream, isCameraOff, socket, callType } = get();
    if (callType !== 'video') return; // Cannot turn on camera in voice-only call

    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = isCameraOff; // Toggle enabled state
        const newCameraOff = !isCameraOff;
        set({ isCameraOff: newCameraOff });

        if (socket) {
          socket.emit('call-media-state', {
            video: !newCameraOff,
            audio: !get().isMuted
          });
        }
      }
    }
  },

  // Helper: Get or Create RTCPeerConnection for a target remote user
  getOrCreatePeerConnection: (remoteUserId, remoteUserName) => {
    if (peerConnections.has(remoteUserId)) {
      return peerConnections.get(remoteUserId);
    }

    console.log(`Creating RTCPeerConnection for user: ${remoteUserName} (${remoteUserId})`);
    const pc = new RTCPeerConnection(iceServers);
    peerConnections.set(remoteUserId, pc);

    const { localStream, socket } = get();

    // 1. Add our local stream tracks to this peer connection
    if (localStream) {
      localStream.getTracks().forEach((track) => {
        pc.addTrack(track, localStream);
      });
    }

    // 2. Listen for remote stream tracks and map them to our Zustand state
    pc.ontrack = (event) => {
      console.log(`Received remote track from ${remoteUserName}`);
      const remoteStream = event.streams[0];
      
      set((state) => {
        // If we already have a stream registered for this peer, update it
        const exists = state.remoteStreams.some((rs) => rs.userId === remoteUserId);
        if (exists) {
          return {
            remoteStreams: state.remoteStreams.map((rs) =>
              rs.userId === remoteUserId ? { ...rs, stream: remoteStream } : rs
            )
          };
        }
        // Otherwise, add a new remote stream entry
        return {
          remoteStreams: [
            ...state.remoteStreams,
            {
              userId: remoteUserId,
              userName: remoteUserName,
              stream: remoteStream,
              audio: true,
              video: true
            }
          ]
        };
      });
    };

    // 3. Listen for local ICE candidates and relay them to the remote peer
    pc.onicecandidate = (event) => {
      if (event.candidate && socket) {
        socket.emit('webrtc-candidate', {
          targetUserId: remoteUserId,
          candidate: event.candidate
        });
      }
    };

    // 4. Handle connection state changes
    pc.onconnectionstatechange = () => {
      console.log(`Connection state with ${remoteUserName}: ${pc.connectionState}`);
      if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        get().removePeerConnection(remoteUserId);
      }
    };

    return pc;
  },

  // Action: Initiate a Call to a new Peer (Creates Offer)
  initiateCallToPeer: async (remoteUserId, remoteUserName) => {
    const pc = get().getOrCreatePeerConnection(remoteUserId, remoteUserName);
    const { socket } = get();

    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      console.log(`Sending WebRTC offer to ${remoteUserName}`);
      socket.emit('webrtc-offer', {
        targetUserId: remoteUserId,
        sdp: offer
      });
    } catch (err) {
      console.error(`Error creating WebRTC offer for ${remoteUserName}:`, err);
    }
  },

  // Helper: Terminate and delete peer connection
  removePeerConnection: (remoteUserId) => {
    const pc = peerConnections.get(remoteUserId);
    if (pc) {
      pc.close();
      peerConnections.delete(remoteUserId);
    }
    set((state) => ({
      remoteStreams: state.remoteStreams.filter((rs) => rs.userId !== remoteUserId)
    }));
  }
}
));
