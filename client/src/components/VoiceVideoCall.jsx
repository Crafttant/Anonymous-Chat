import { useEffect, useRef } from 'react';
import { useChatStore } from '../store/chatStore';
import { Mic, MicOff, Video, VideoOff, PhoneOff, Users } from 'lucide-react';

function VideoFeed({ stream, isLocal = false, name, audioOn = true, videoOn = true }) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className="relative aspect-video rounded-2xl bg-slate-950 overflow-hidden border border-white/5 flex items-center justify-center group shadow-xl">
      {videoOn ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocal}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950 text-slate-500">
          <div className="w-12 h-12 rounded-full bg-slate-900 flex items-center justify-center text-sm font-bold border border-white/5">
            {name.charAt(0).toUpperCase()}
          </div>
          <span className="text-[10px] text-slate-600 mt-2 font-mono uppercase font-bold">Camera Off</span>
        </div>
      )}

      {/* Participant Name Overlay */}
      <div className="absolute bottom-3 left-3 px-3 py-1 bg-black/80 backdrop-blur-md rounded-lg text-[10px] font-bold font-mono uppercase flex items-center space-x-1.5 border border-white/5">
        <span className="max-w-[100px] truncate">{name}</span>
        {isLocal && <span className="text-[8px] text-primary font-bold">(YOU)</span>}
      </div>

      {/* Mic Muted Overlay Badge */}
      {!audioOn && (
        <div className="absolute top-3 right-3 p-1.5 bg-rose-500/90 backdrop-blur-md rounded-lg border border-rose-500/20 text-white" title="Muted">
          <MicOff className="w-3.5 h-3.5" />
        </div>
      )}
    </div>
  );
}

export default function VoiceVideoCall() {
  const activeCall = useChatStore((state) => state.activeCall);
  const callType = useChatStore((state) => state.callType);
  const localStream = useChatStore((state) => state.localStream);
  const remoteStreams = useChatStore((state) => state.remoteStreams);
  const isMuted = useChatStore((state) => state.isMuted);
  const isCameraOff = useChatStore((state) => state.isCameraOff);
  const userName = useChatStore((state) => state.userName);
  
  const toggleMute = useChatStore((state) => state.toggleMute);
  const toggleCamera = useChatStore((state) => state.toggleCamera);
  const leaveCall = useChatStore((state) => state.leaveCall);

  if (!activeCall) return null;

  const totalParticipants = remoteStreams.length + 1;

  return (
    <div className="glass-panel p-5 rounded-2xl border border-white/5 bg-slate-900/40 flex flex-col space-y-4 shadow-2xl">
      {/* Call Header */}
      <div className="flex items-center justify-between border-b border-white/5 pb-3">
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
          <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400 font-mono">
            Live {callType === 'video' ? 'Video' : 'Voice'} Call
          </span>
        </div>
        <div className="text-[9px] text-slate-500 font-bold uppercase tracking-wider flex items-center space-x-1 font-mono bg-slate-950/60 px-2 py-0.5 rounded-lg border border-white/5">
          <Users className="w-3 h-3 text-primary" />
          <span>{totalParticipants} call peers</span>
        </div>
      </div>

      {/* Grid Layout of Feeds */}
      {callType === 'video' ? (
        <div className={`grid gap-3 ${
          totalParticipants === 1 
            ? 'grid-cols-1' 
            : totalParticipants === 2 
            ? 'grid-cols-2' 
            : 'grid-cols-2'
        }`}>
          {/* Local Feed */}
          {localStream && (
            <VideoFeed
              stream={localStream}
              isLocal={true}
              name={userName}
              audioOn={!isMuted}
              videoOn={!isCameraOff}
            />
          )}

          {/* Remote Feeds */}
          {remoteStreams.map((rs) => (
            <VideoFeed
              key={rs.userId}
              stream={rs.stream}
              isLocal={false}
              name={rs.userName}
              audioOn={rs.audio}
              videoOn={rs.video}
            />
          ))}
        </div>
      ) : (
        /* Voice Call Layout (Sleek Avatars) */
        <div className="flex flex-wrap items-center justify-center gap-6 py-6 bg-slate-950/60 rounded-2xl border border-white/5">
          {/* Local speaker */}
          <div className="flex flex-col items-center space-y-2">
            <div className={`w-14 h-14 rounded-full flex items-center justify-center border font-bold text-md relative transition-all duration-300 ${
              isMuted 
                ? 'bg-slate-900 border-white/5 text-slate-600' 
                : 'bg-primary/10 border-primary text-primary animate-pulse-slow shadow-[0_0_15px_rgba(198,255,0,0.15)]'
            }`}>
              {userName.charAt(0).toUpperCase()}
              {isMuted && (
                <div className="absolute -bottom-1 -right-1 p-1 bg-rose-500 rounded-full text-white border border-slate-950">
                  <MicOff className="w-2.5 h-2.5" />
                </div>
              )}
            </div>
            <span className="text-[10px] font-bold text-slate-400 text-center max-w-[80px] truncate font-mono uppercase">{userName} (YOU)</span>
          </div>

          {/* Remote speakers */}
          {remoteStreams.map((rs) => (
            <div key={rs.userId} className="flex flex-col items-center space-y-2">
              <div className={`w-14 h-14 rounded-full flex items-center justify-center border font-bold text-md relative transition-all duration-300 ${
                !rs.audio
                  ? 'bg-slate-900 border-white/5 text-slate-600'
                  : 'bg-accent/10 border-accent text-accent shadow-[0_0_15px_rgba(6,182,212,0.15)] animate-pulse-slow'
              }`}>
                {rs.userName.charAt(0).toUpperCase()}
                {!rs.audio && (
                  <div className="absolute -bottom-1 -right-1 p-1 bg-rose-500 rounded-full text-white border border-slate-950">
                    <MicOff className="w-2.5 h-2.5" />
                  </div>
                )}
              </div>
              <span className="text-[10px] font-bold text-slate-400 text-center max-w-[80px] truncate font-mono uppercase">{rs.userName}</span>
            </div>
          ))}
        </div>
      )}

      {/* Control Buttons Bar */}
      <div className="flex justify-center items-center gap-3 bg-slate-950/60 py-3 rounded-2xl border border-white/5">
        {/* Toggle Audio */}
        <button
          onClick={toggleMute}
          className={`p-3 rounded-xl border transition-all ${
            isMuted
              ? 'bg-rose-500/10 border-rose-500/20 text-rose-400'
              : 'bg-slate-900 border-white/5 hover:bg-slate-800 text-slate-400 hover:text-white'
          }`}
          title={isMuted ? 'Unmute Mic' : 'Mute Mic'}
        >
          {isMuted ? <MicOff className="w-4.5 h-4.5" /> : <Mic className="w-4.5 h-4.5" />}
        </button>

        {/* Toggle Video */}
        {callType === 'video' && (
          <button
            onClick={toggleCamera}
            className={`p-3 rounded-xl border transition-all ${
              isCameraOff
                ? 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                : 'bg-slate-900 border-white/5 hover:bg-slate-800 text-slate-400 hover:text-white'
            }`}
            title={isCameraOff ? 'Turn Camera On' : 'Turn Camera Off'}
          >
            {isCameraOff ? <VideoOff className="w-4.5 h-4.5" /> : <Video className="w-4.5 h-4.5" />}
          </button>
        )}

        {/* End Call */}
        <button
          onClick={leaveCall}
          className="p-3 rounded-xl border border-rose-500/10 bg-rose-600 hover:bg-rose-700 text-white shadow-lg shadow-rose-600/10 transition-all"
          title="Leave Call"
        >
          <PhoneOff className="w-4.5 h-4.5" />
        </button>
      </div>
    </div>
  );
}
