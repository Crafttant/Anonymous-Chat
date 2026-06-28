import { useEffect, useState, useRef } from 'react';
import { useChatStore } from '../store/chatStore';
import { 
  Send, Image, Mic, Copy, Check, 
  Play, Pause, Trash2, X, Download, Maximize2, Sparkles, PenTool, MessageSquare, Phone, Video
} from 'lucide-react';
import Whiteboard from '../components/Whiteboard';
import VoiceVideoCall from '../components/VoiceVideoCall';
import { motion, AnimatePresence } from 'framer-motion';
import MagneticButton from '../components/MagneticButton';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

// Custom Waveform Player Component
function WaveformPlayer({ url }) {
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0); // 0 to 1
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);

  const barCount = 35;
  const bars = [30, 45, 60, 25, 40, 75, 50, 60, 35, 80, 45, 60, 20, 55, 70, 40, 85, 30, 45, 65, 50, 75, 35, 50, 60, 25, 40, 55, 70, 30, 45, 60, 35, 50, 20];

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => {
      setProgress(audio.currentTime / (audio.duration || 1));
      setCurrentTime(audio.currentTime);
    };

    const onLoadedMetadata = () => {
      setDuration(audio.duration);
    };

    const onEnded = () => {
      setIsPlaying(false);
      setProgress(0);
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
    };
  }, [url]);

  const togglePlay = () => {
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleBarClick = (index) => {
    const audio = audioRef.current;
    if (!audio || !audio.duration) return;
    const newTime = (index / barCount) * audio.duration;
    audio.currentTime = newTime;
  };

  const formatTime = (time) => {
    const m = Math.floor(time / 60);
    const s = Math.floor(time % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex items-center space-x-3.5 bg-slate-950/70 border border-white/5 px-4 py-2.5 rounded-2xl w-full max-w-[280px]">
      <audio ref={audioRef} src={url.startsWith('/') ? `${BACKEND_URL}${url}` : url} />
      
      <button 
        onClick={togglePlay}
        className="w-10 h-10 shrink-0 rounded-full bg-primary hover:opacity-90 text-black flex items-center justify-center shadow-lg transition-transform hover:scale-105"
      >
        {isPlaying ? <Pause className="w-4 h-4 fill-black text-black" /> : <Play className="w-4 h-4 fill-black text-black ml-0.5" />}
      </button>

      <div className="flex-1 space-y-1">
        {/* Waveform Bars */}
        <div className="flex items-end justify-between h-8 gap-[1px]">
          {bars.map((height, idx) => {
            const barProgress = idx / barCount;
            const isActive = progress >= barProgress;
            return (
              <div
                key={idx}
                onClick={() => handleBarClick(idx)}
                className={`w-[4px] rounded-full cursor-pointer transition-colors ${
                  isActive ? 'bg-primary shadow-[0_0_8px_rgba(198,255,0,0.5)]' : 'bg-slate-800 hover:bg-slate-700'
                }`}
                style={{ height: `${height}%` }}
              />
            );
          })}
        </div>
        <div className="flex justify-between text-[9px] text-slate-500 font-mono">
          <span>{formatTime(currentTime)}</span>
          <span>{duration ? formatTime(duration) : '0:00'}</span>
        </div>
      </div>
    </div>
  );
}

export default function ChatRoomPage({ roomId }) {
  const initSocket = useChatStore((state) => state.initSocket);
  const disconnectSocket = useChatStore((state) => state.disconnectSocket);
  const messages = useChatStore((state) => state.messages);
  const participants = useChatStore((state) => state.participants);
  const timeLeft = useChatStore((state) => state.timeLeft);
  const timeLeftPercent = useChatStore((state) => state.timeLeftPercent);
  const roomExpired = useChatStore((state) => state.roomExpired);
  const typingUsers = useChatStore((state) => state.typingUsers);
  const presenceStatus = useChatStore((state) => state.presenceStatus);
  const userId = useChatStore((state) => state.userId);
  const setUserName = useChatStore((state) => state.setUserName);

  const sendMessage = useChatStore((state) => state.sendMessage);
  const addReaction = useChatStore((state) => state.addReaction);
  const setTyping = useChatStore((state) => state.setTyping);
  const setPresenceStatus = useChatStore((state) => state.setPresenceStatus);
  const joinCall = useChatStore((state) => state.joinCall);
  const activeCall = useChatStore((state) => state.activeCall);

  const [activeTab, setActiveTab] = useState('chat'); // 'chat' | 'whiteboard'
  const [copiedLink, setCopiedLink] = useState(false);
  const [inputVal, setInputVal] = useState('');

  // File Upload states
  const [fileToPreview, setFileToPreview] = useState(null); // { file, url, type }
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);

  // Voice Note states
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingIntervalRef = useRef(null);

  // Lightbox
  const [lightboxMedia, setLightboxMedia] = useState(null); // { url, type }

  const chatBottomRef = useRef(null);

  useEffect(() => {
    let storedName = sessionStorage.getItem('timechat_username');
    if (!storedName) {
      storedName = prompt('Enter your name to join this room:') || `Guest-${Math.floor(1000 + Math.random() * 9000)}`;
      sessionStorage.setItem('timechat_username', storedName);
    }
    setUserName(storedName);

    let storedUserId = sessionStorage.getItem('timechat_userid');
    if (!storedUserId) {
      storedUserId = 'user_' + Math.random().toString(36).substring(2, 11);
      sessionStorage.setItem('timechat_userid', storedUserId);
    }

    useChatStore.getState().setUserId(storedUserId);

    initSocket(roomId, storedName, storedUserId);

    return () => {
      disconnectSocket();
    };
  }, [roomId, initSocket, disconnectSocket, setUserName]);

  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, typingUsers, activeTab]);

  const typingTimeoutRef = useRef(null);
  const handleInputChange = (e) => {
    setInputVal(e.target.value);
    
    setTyping(true);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    
    typingTimeoutRef.current = setTimeout(() => {
      setTyping(false);
    }, 2000);
  };

  const handleSendText = (e) => {
    e.preventDefault();
    if (!inputVal.trim()) return;

    sendMessage(inputVal.trim(), 'text');
    setInputVal('');
    setTyping(false);
  };

  const triggerReaction = (msgId, emoji) => {
    addReaction(msgId, emoji);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const isVideo = file.type.startsWith('video/');
    const limit = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
    if (file.size > limit) {
      alert(`File is too large. Limit is ${isVideo ? '50MB' : '10MB'}.`);
      return;
    }

    const fileUrl = URL.createObjectURL(file);
    setFileToPreview({
      file,
      url: fileUrl,
      type: isVideo ? 'video' : 'image'
    });
  };

  const handleUploadAndSend = async () => {
    if (!fileToPreview) return;
    setIsUploading(true);

    const formData = new FormData();
    formData.append('file', fileToPreview.file);

    try {
      const res = await fetch(`${BACKEND_URL}/api/rooms/${roomId}/upload`, {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      
      if (data.success) {
        sendMessage(data.fileUrl, data.fileType);
        setFileToPreview(null);
      } else {
        alert('File upload failed: ' + (data.message || 'Server rejected file.'));
      }
    } catch (err) {
      console.error(err);
      alert('Upload failed. Please check network connections.');
    } finally {
      setIsUploading(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach(track => track.stop());

        setIsUploading(true);
        const file = new File([audioBlob], 'voicenote.webm', { type: 'audio/webm' });
        const formData = new FormData();
        formData.append('file', file);

        try {
          const res = await fetch(`${BACKEND_URL}/api/rooms/${roomId}/upload`, {
            method: 'POST',
            body: formData
          });
          const data = await res.json();
          if (data.success) {
            sendMessage(data.fileUrl, 'audio');
          }
        } catch (err) {
          console.error(err);
        } finally {
          setIsUploading(false);
        }
      };

      recorder.start();
      setIsRecording(true);
      setPresenceStatus('recording');
      setRecordingSeconds(0);
      
      recordingIntervalRef.current = setInterval(() => {
        setRecordingSeconds(prev => prev + 1);
      }, 1000);
    } catch (err) {
      console.error(err);
      alert('Could not access microphone.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setPresenceStatus('idle');
      clearInterval(recordingIntervalRef.current);
    }
  };

  const cancelRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current.stop();
      
      setIsRecording(false);
      setPresenceStatus('idle');
      clearInterval(recordingIntervalRef.current);
      audioChunksRef.current = [];
    }
  };

  const formatRecordingTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const copyInviteLink = () => {
    const inviteLink = `${window.location.origin}/#/room/${roomId}`;
    navigator.clipboard.writeText(inviteLink).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    });
  };

  if (roomExpired) {
    return (
      <div className="min-h-screen bg-background bg-grid-pattern relative flex items-center justify-center p-4 font-sans">
        <div className="absolute top-[20%] left-[-10%] w-[40vw] h-[40vw] rounded-full bg-secondary/10 blur-[100px] pointer-events-none animate-morph-blob" />
        <div className="absolute bottom-[20%] right-[-10%] w-[40vw] h-[40vw] rounded-full bg-primary/5 blur-[100px] pointer-events-none animate-morph-blob" style={{ animationDelay: '-5s' }} />

        <div className="w-full max-w-md glass-panel rounded-3xl p-8 text-center shadow-2xl relative border border-white/5 overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-primary via-secondary to-accent" />
          
          <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mb-4 animate-pulse shadow-[0_0_15px_rgba(198,255,0,0.1)]">
            <Trash2 className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold uppercase tracking-tight text-white">Room Expired</h2>
          <p className="text-slate-400 font-medium mt-3 text-xs leading-relaxed max-w-xs mx-auto font-sans">
            Lifespan reached zero. Messages, whiteboard stroke vectors, and media assets have been completely swept from memory and disk.
          </p>
          <div className="mt-8">
            <MagneticButton
              onClick={() => window.location.hash = '/'}
              className="w-full py-4 rounded-xl bg-primary hover:bg-primary-hover text-black font-extrabold uppercase tracking-wider shadow-lg transition-colors"
              glowColor="rgba(0, 0, 0, 0.1)"
            >
              Create New Lobby
            </MagneticButton>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background relative flex flex-col overflow-hidden h-screen max-h-screen">
      
      {/* Background glowing particles */}
      <div className="absolute top-[10%] right-[10%] w-[35vw] h-[35vw] bg-primary/5 rounded-full blur-[100px] pointer-events-none" />

      {/* Header Banner */}
      <header className="h-16 shrink-0 glass-panel border-b border-white/5 px-6 flex items-center justify-between z-10">
        <div className="flex items-center space-x-4">
          <div 
            onClick={() => window.location.hash = '/'}
            className="flex items-center space-x-2 cursor-pointer group"
          >
            <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center font-extrabold text-xs text-black shadow-md shadow-primary/15">
              TC
            </div>
            <span className="text-xs font-bold tracking-widest font-mono text-slate-400 group-hover:text-white">
              TIMECHAT
            </span>
          </div>

          <div className="h-4 w-[1px] bg-white/10" />

          {/* Room ID Display */}
          <div className="flex items-center space-x-2">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider font-mono">LOBBY:</span>
            <span className="text-sm font-mono font-black text-primary bg-slate-950/65 px-2 py-0.5 rounded-lg border border-white/5">
              {roomId}
            </span>
            <button
              onClick={copyInviteLink}
              className="p-1.5 bg-slate-950/60 border border-white/5 rounded-lg text-slate-400 hover:text-white transition-colors"
              title="Copy Invite Link"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-success animate-scale" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Tab Selector (Center Header) */}
        <div className="hidden sm:flex items-center bg-slate-950/80 p-1.5 rounded-xl border border-white/5 space-x-1">
          <button
            onClick={() => setActiveTab('chat')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center space-x-2 transition-all ${
              activeTab === 'chat'
                ? 'bg-primary text-black shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Chat</span>
          </button>
          <button
            onClick={() => setActiveTab('whiteboard')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center space-x-2 transition-all ${
              activeTab === 'whiteboard'
                ? 'bg-primary text-black shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            <span>Whiteboard</span>
          </button>
        </div>

        {/* Expiration Timer SVG */}
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2.5">
            <div className="text-right">
              <div className="text-[8px] text-slate-500 font-bold uppercase tracking-wider leading-none">TTL Count</div>
              <div className="text-md font-mono font-black text-slate-200">{timeLeft}</div>
            </div>
            
            {/* SVG Progress Ring */}
            <div className="relative w-8 h-8 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="16"
                  cy="16"
                  r="12"
                  className="stroke-slate-900"
                  strokeWidth="2.5"
                  fill="transparent"
                />
                <circle
                  cx="16"
                  cy="16"
                  r="12"
                  className="stroke-primary transition-all duration-1000"
                  strokeWidth="2.5"
                  fill="transparent"
                  strokeDasharray={`${2 * Math.PI * 12}`}
                  strokeDashoffset={`${2 * Math.PI * 12 * (1 - timeLeftPercent / 100)}`}
                />
              </svg>
            </div>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        
        {/* Left Workspace Content */}
        <div className="flex-1 flex flex-col overflow-hidden min-h-0 bg-slate-950/10">
          
          {/* Mobile Switch tabs */}
          <div className="sm:hidden flex bg-slate-950/60 border-b border-white/5 p-2">
            <button
              onClick={() => setActiveTab('chat')}
              className={`flex-1 py-2 rounded-xl text-xs font-bold uppercase tracking-wider text-center ${
                activeTab === 'chat' ? 'bg-primary text-black' : 'text-slate-400'
              }`}
            >
              Chat
            </button>
            <button
              onClick={() => setActiveTab('whiteboard')}
              className={`flex-1 py-2 rounded-xl text-xs font-bold uppercase tracking-wider text-center ${
                activeTab === 'whiteboard' ? 'bg-primary text-black' : 'text-slate-400'
              }`}
            >
              Whiteboard
            </button>
          </div>

          <div className="flex-1 overflow-hidden min-h-0 relative">
            <AnimatePresence mode="wait">
              {activeTab === 'chat' ? (
                <motion.div
                  key="chat-panel"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  transition={{ duration: 0.2 }}
                  className="w-full h-full flex flex-col overflow-hidden min-h-0 justify-between"
                >
                  {/* Messages list */}
                  <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4">
                    {messages.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto space-y-3">
                        <div className="w-12 h-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                          <Sparkles className="w-5 h-5 animate-pulse" />
                        </div>
                        <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-300">Ephemeral Room Connected</h4>
                        <p className="text-[11px] text-slate-500 font-light leading-relaxed">
                          Messages, drawings, and files are not written to persistent disk storage and will vanish forever when the countdown timer hits zero.
                        </p>
                      </div>
                    ) : (
                      messages.map((msg) => {
                        const isOwn = msg.senderId === userId;
                        return (
                          <div 
                            key={msg._id} 
                            className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}
                          >
                            <div className="flex items-center space-x-2 mb-1 px-1 text-[9px] font-mono text-slate-500 font-bold uppercase">
                              <span>{msg.senderName}</span>
                              {isOwn && <span className="text-primary font-bold">(You)</span>}
                              <span>&bull;</span>
                              <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>

                            {/* Message Bubble wrapper */}
                            <div className="relative group flex items-center space-x-2">
                              {/* Reactions popup on hover */}
                              <div className="absolute right-0 top-[-26px] hidden group-hover:flex bg-slate-900 border border-white/10 rounded-full px-2 py-1 shadow-lg z-10 space-x-1.5">
                                {['👍', '❤️', '😂', '😮', '😢', '🙏'].map(emoji => (
                                  <button
                                    key={emoji}
                                    onClick={() => triggerReaction(msg._id, emoji)}
                                    className="hover:scale-125 transition-transform text-xs"
                                  >
                                    {emoji}
                                  </button>
                                ))}
                              </div>

                              <div className={`px-4 py-3 rounded-2xl max-w-sm border shadow-sm ${
                                isOwn
                                  ? 'bg-primary/10 border-primary/20 text-slate-100 rounded-tr-none'
                                  : 'bg-card border-white/5 text-slate-200 rounded-tl-none'
                              }`}>
                                {msg.type === 'text' && (
                                  <p className="text-sm break-words whitespace-pre-wrap leading-relaxed">{msg.message}</p>
                                )}

                                {msg.type === 'image' && (
                                  <div className="relative rounded-lg overflow-hidden group cursor-pointer border border-white/5 max-w-[240px]">
                                    <img
                                      src={msg.message.startsWith('/') ? `${BACKEND_URL}${msg.message}` : msg.message}
                                      alt="shared upload"
                                      className="w-full object-cover max-h-48 hover:opacity-90 transition-opacity"
                                      onClick={() => setLightboxMedia({ url: msg.message, type: 'image' })}
                                    />
                                    <div className="absolute top-2 right-2 flex space-x-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                      <a
                                        href={msg.message.startsWith('/') ? `${BACKEND_URL}${msg.message}` : msg.message}
                                        download
                                        target="_blank"
                                        rel="noreferrer"
                                        className="p-1.5 bg-black/60 hover:bg-black text-white rounded-md"
                                      >
                                        <Download className="w-3.5 h-3.5" />
                                      </a>
                                    </div>
                                  </div>
                                )}

                                {msg.type === 'video' && (
                                  <div className="relative rounded-lg overflow-hidden border border-white/5 max-w-[240px]">
                                    <video
                                      src={msg.message.startsWith('/') ? `${BACKEND_URL}${msg.message}` : msg.message}
                                      controls
                                      playsInline
                                      className="w-full max-h-48 object-cover"
                                    />
                                    <button 
                                      onClick={() => setLightboxMedia({ url: msg.message, type: 'video' })}
                                      className="absolute top-2 right-2 p-1.5 bg-black/60 hover:bg-black text-white rounded-md opacity-0 group-hover:opacity-100 transition-opacity"
                                    >
                                      <Maximize2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}

                                {msg.type === 'audio' && (
                                  <WaveformPlayer url={msg.message} />
                                )}
                              </div>
                            </div>

                            {/* Reactions display list */}
                            {msg.reactions && msg.reactions.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {Object.entries(
                                  msg.reactions.reduce((acc, curr) => {
                                    acc[curr.emoji] = (acc[curr.emoji] || 0) + 1;
                                    return acc;
                                  }, {})
                                ).map(([emoji, count]) => (
                                  <div 
                                    key={emoji} 
                                    className="px-2 py-0.5 bg-slate-950/60 border border-white/5 rounded-full text-[9px] flex items-center space-x-1"
                                  >
                                    <span>{emoji}</span>
                                    <span className="font-mono text-slate-500 font-bold">{count}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}

                    {/* Active typing indicators inside Chat area */}
                    {Object.keys(typingUsers).length > 0 && (
                      <div className="flex items-center space-x-2 text-[10px] text-slate-500 font-bold font-mono py-1">
                        <div className="flex space-x-1 items-center shrink-0">
                          <div className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                          <div className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                          <div className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: '300ms' }} />
                        </div>
                        <span className="italic uppercase">
                          {Object.values(typingUsers).join(', ')} {Object.keys(typingUsers).length === 1 ? 'is' : 'are'} typing...
                        </span>
                      </div>
                    )}

                    <div ref={chatBottomRef} />
                  </div>

                  {/* Attachment Previews before sending drawer */}
                  {fileToPreview && (
                    <div className="p-4 bg-slate-950 border-t border-white/5 flex items-center justify-between gap-4">
                      <div className="flex items-center space-x-3">
                        {fileToPreview.type === 'image' ? (
                          <img src={fileToPreview.url} className="w-12 h-12 object-cover rounded-lg border border-white/5" />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-slate-950 border border-white/5 flex items-center justify-center text-slate-500">
                            <Video className="w-5 h-5" />
                          </div>
                        )}
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wider text-slate-300">File Attachment Preview</div>
                          <div className="text-[10px] text-slate-500 font-mono truncate max-w-[150px]">{fileToPreview.file.name}</div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => setFileToPreview(null)}
                          className="px-3.5 py-2 text-[10px] font-bold uppercase tracking-wider bg-slate-900 hover:bg-slate-800 border border-white/5 rounded-xl transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleUploadAndSend}
                          disabled={isUploading}
                          className="px-4 py-2 text-[10px] font-bold uppercase tracking-wider bg-primary text-black rounded-xl flex items-center space-x-1.5 shadow-lg transition-colors"
                        >
                          {isUploading ? (
                            <div className="w-3.5 h-3.5 border border-black border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <>
                              <span>Send</span>
                              <Send className="w-3.5 h-3.5 stroke-[3px]" />
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Chat input panel */}
                  <form onSubmit={handleSendText} className="p-4 border-t border-white/5 bg-slate-950/40 flex items-center gap-3">
                    
                    {/* Media share buttons */}
                    <div className="flex items-center space-x-1.5">
                      <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleFileSelect} 
                        className="hidden" 
                        accept="image/*,video/*"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current.click()}
                        className="p-3 bg-slate-900/60 border border-white/5 rounded-xl text-slate-400 hover:text-white transition-colors"
                        title="Upload Image/Video"
                      >
                        <Image className="w-4.5 h-4.5" />
                      </button>
                    </div>

                    {/* Main input text field OR Recording status indicator bar */}
                    {isRecording ? (
                      <div className="flex-1 flex items-center justify-between bg-rose-500/10 border border-rose-500/20 px-4 py-2 rounded-xl text-rose-400 text-xs">
                        <div className="flex items-center space-x-2.5">
                          <div className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                          <span className="font-bold uppercase tracking-widest font-mono text-[10px]">RECORDING AUDIO NOTE</span>
                          <span className="font-mono text-sm font-extrabold">{formatRecordingTime(recordingSeconds)}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <button
                            type="button"
                            onClick={cancelRecording}
                            className="px-2.5 py-1 hover:bg-rose-500/10 rounded-md font-bold uppercase text-[10px] text-rose-500 transition-colors"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={stopRecording}
                            className="px-3.5 py-1 bg-rose-500 text-white font-extrabold rounded-lg hover:bg-rose-600 transition-colors text-[10px] uppercase"
                          >
                            Stop
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex-1 relative flex items-center">
                        <input
                          type="text"
                          placeholder="Type an ephemeral message..."
                          value={inputVal}
                          onChange={handleInputChange}
                          className="w-full pl-4 pr-10 py-3.5 rounded-xl glass-input text-slate-100 placeholder-slate-600 font-semibold"
                          maxLength={500}
                        />
                      </div>
                    )}

                    {/* Right side: Recording Mic or Send button */}
                    {!isRecording && (
                      <div className="flex items-center space-x-1.5">
                        <button
                          type="button"
                          onClick={startRecording}
                          className="p-3 bg-slate-900/60 border border-white/5 rounded-xl text-slate-400 hover:text-white transition-colors"
                          title="Record Voice Note"
                        >
                          <Mic className="w-4.5 h-4.5" />
                        </button>

                        <button
                          type="submit"
                          disabled={!inputVal.trim()}
                          className="p-3 bg-primary disabled:opacity-40 text-black font-extrabold rounded-xl shadow-lg transition-all"
                        >
                          <Send className="w-4.5 h-4.5 stroke-[2.5px]" />
                        </button>
                      </div>
                    )}
                  </form>
                </motion.div>
              ) : (
                <motion.div
                  key="whiteboard-panel"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                  className="w-full h-full"
                >
                  <Whiteboard />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right Sidebar Panel: Call interface, Participants, and Presences (Always shown on desktop) */}
        <aside className="hidden lg:flex w-80 shrink-0 border-l border-white/5 flex-col bg-slate-950/20 overflow-y-auto p-5 space-y-5">
          
          {/* Active Call component */}
          <VoiceVideoCall />

          {/* Call Triggers Section (If no active call) */}
          {!activeCall && (
            <div className="glass-panel p-5 rounded-2xl border border-white/5 bg-slate-900/40 space-y-3">
              <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 font-mono">Voice/Video Call</h4>
              <p className="text-[11px] text-slate-500 font-light leading-relaxed">
                Start a direct peer audio/video conference. Everything connects over WebRTC.
              </p>
              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  onClick={() => joinCall('voice')}
                  className="py-2.5 px-3 bg-slate-950 hover:bg-slate-900 border border-white/5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center space-x-1.5 text-slate-300 hover:text-white transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-primary" />
                  <span>Voice</span>
                </button>
                <button
                  onClick={() => joinCall('video')}
                  className="py-2.5 px-3 bg-slate-950 hover:bg-slate-900 border border-white/5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center space-x-1.5 text-slate-300 hover:text-white transition-colors"
                >
                  <Video className="w-3.5 h-3.5 text-accent" />
                  <span>Video</span>
                </button>
              </div>
            </div>
          )}

          {/* Active Presence Indicators Feed */}
          <div className="glass-panel p-5 rounded-2xl border border-white/5 bg-slate-900/40 space-y-4">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 font-mono">Live Activity Logs</h4>
            
            <div className="space-y-2.5 max-h-[160px] overflow-y-auto font-mono text-[9px] uppercase tracking-wider">
              {Object.keys(presenceStatus).length === 0 ? (
                <div className="text-[10px] text-slate-500 italic font-light font-mono">
                  [LOG] NO EXTERNAL ACTIVITY
                </div>
              ) : (
                Object.entries(presenceStatus).map(([presUserId, item]) => {
                  let statusLabel = '';
                  if (item.status === 'drawing') statusLabel = 'IS DRAWING';
                  else if (item.status === 'recording') statusLabel = 'IS RECORDING VOICE';
                  else if (item.status === 'typing') statusLabel = 'IS TYPING...';

                  return (
                    <div key={presUserId} className="flex items-center space-x-2 text-slate-300 font-mono">
                      <div className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                      <span className="font-bold text-slate-200">[{item.name}]</span>
                      <span className="font-medium text-slate-500">{statusLabel}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Participants Side Panel */}
          <div className="glass-panel p-5 rounded-2xl border border-white/5 bg-slate-900/40 space-y-4 flex-1 flex flex-col min-h-0">
            <div className="flex items-center justify-between shrink-0">
              <h4 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 font-mono">Active Peers</h4>
              <div className="px-2 py-0.5 bg-slate-950/60 border border-white/5 rounded-md text-[10px] font-black text-primary font-mono shadow-[0_0_10px_rgba(198,255,0,0.1)]">
                {participants.length}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 min-h-0">
              {participants.map((member) => (
                <div key={member.id} className="flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2.5">
                    <div className="w-8 h-8 rounded-full bg-slate-900 border border-white/5 text-slate-200 flex items-center justify-center font-bold">
                      {member.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <span className="font-bold text-slate-200">{member.name}</span>
                      {member.id === userId && <span className="text-[10px] text-slate-500 font-light ml-1 font-mono">(YOU)</span>}
                    </div>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary shadow-md shadow-primary/20" />
                    <span className="text-[8px] text-slate-500 font-bold font-mono tracking-wider uppercase">online</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </aside>
      </div>

      {/* Lightbox full-screen media viewer Modal */}
      {lightboxMedia && (
        <div className="fixed inset-0 bg-black/95 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <button
            onClick={() => setLightboxMedia(null)}
            className="absolute top-6 right-6 p-2 bg-slate-900/80 hover:bg-slate-800 text-white rounded-xl border border-white/10"
          >
            <X className="w-6 h-6" />
          </button>
          
          <div className="max-w-4xl max-h-[85vh] w-full flex items-center justify-center">
            {lightboxMedia.type === 'image' ? (
              <img
                src={lightboxMedia.url.startsWith('/') ? `${BACKEND_URL}${lightboxMedia.url}` : lightboxMedia.url}
                alt="fullscreen preview"
                className="max-w-full max-h-full object-contain rounded-2xl shadow-2xl border border-white/10"
              />
            ) : (
              <video
                src={lightboxMedia.url.startsWith('/') ? `${BACKEND_URL}${lightboxMedia.url}` : lightboxMedia.url}
                controls
                autoPlay
                playsInline
                className="max-w-full max-h-full object-contain rounded-2xl shadow-2xl border border-white/10"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
