import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, User, ArrowLeft, Copy, Check, ArrowRight, ShieldAlert } from 'lucide-react';
import MagneticButton from '../components/MagneticButton';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

export default function CreateRoomPage() {
  const [name, setName] = useState('');
  const [duration, setDuration] = useState('10m');
  const [customMinutes, setCustomMinutes] = useState('');
  const [createdRoom, setCreatedRoom] = useState(null); // { roomId, expiresAt }
  const [isLoading, setIsLoading] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  const durationOptions = [
    { label: '1 Minute', value: '1m', desc: 'Ephemeral test run' },
    { label: '5 Minutes', value: '5m', desc: 'Scribble & sync' },
    { label: '10 Minutes', value: '10m', desc: 'Standard session' },
    { label: '30 Minutes', value: '30m', desc: 'Deep brainstorming' },
    { label: '1 Hour', value: '1h', desc: 'Collaborative meeting' },
    { label: 'Custom', value: 'custom', desc: 'Define duration limits' }
  ];

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsLoading(true);
    let finalDuration = duration;
    if (duration === 'custom') {
      finalDuration = customMinutes;
    }

    try {
      const res = await fetch(`${BACKEND_URL}/api/rooms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ duration: finalDuration })
      });
      const data = await res.json();
      if (data.success) {
        setCreatedRoom(data);
        sessionStorage.setItem('timechat_username', name.trim());
      } else {
        alert('Failed to create room: ' + (data.message || 'Unknown error'));
      }
    } catch (err) {
      console.error(err);
      alert('Error connecting to server. Please ensure the backend is running.');
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (!createdRoom) return;
    const inviteLink = `${window.location.origin}/#/room/${createdRoom.roomId}`;
    navigator.clipboard.writeText(inviteLink).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    });
  };

  const handleEnterRoom = () => {
    if (createdRoom) {
      window.location.hash = `/room/${createdRoom.roomId}`;
    }
  };

  return (
    <div className="min-h-screen bg-background bg-grid-pattern relative flex items-center justify-center p-4 overflow-hidden font-sans">
      
      {/* Organic Background Blur Blobs */}
      <div className="absolute top-[5%] left-[-15%] w-[45vw] h-[45vw] rounded-full bg-secondary/10 blur-[110px] pointer-events-none animate-morph-blob" />
      <div className="absolute bottom-[5%] right-[-15%] w-[45vw] h-[45vw] rounded-full bg-primary/5 blur-[100px] pointer-events-none animate-morph-blob" style={{ animationDelay: '-5s' }} />

      {/* Back button (Magnetic) */}
      <div className="absolute top-6 left-6 z-20">
        <MagneticButton 
          onClick={() => window.location.hash = '/'}
          className="inline-flex items-center space-x-2 px-4 py-2 bg-slate-900/60 border border-white/5 rounded-xl text-xs font-mono uppercase tracking-widest text-slate-400 hover:text-white transition-colors"
          glowColor="rgba(255, 255, 255, 0.08)"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-primary" />
          <span>Home</span>
        </MagneticButton>
      </div>

      {/* Main Form Box */}
      <div className="w-full max-w-xl glass-panel rounded-3xl p-8 shadow-2xl relative overflow-hidden z-10 border border-white/5">
        <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-primary via-secondary to-accent" />

        <AnimatePresence mode="wait">
          {!createdRoom ? (
            <motion.div
              key="setup-form"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.4 }}
            >
              <div className="text-center mb-8">
                <h2 className="text-3xl font-extrabold uppercase tracking-tighter bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
                  Create Temp Room
                </h2>
                <p className="text-xs text-slate-400 font-medium tracking-wide mt-2">
                  Define workspace duration limits. Disappears completely upon expiration.
                </p>
              </div>

              <form onSubmit={handleCreate} className="space-y-6">
                {/* Username Input */}
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <User className="w-4 h-4 text-primary" />
                    <span>Your Display Name</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Alice"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-3.5 rounded-xl glass-input text-slate-100 placeholder-slate-600 font-semibold"
                    maxLength={15}
                  />
                </div>

                {/* Duration Presets */}
                <div className="space-y-3">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-accent" />
                    <span>Active Room Lifespan</span>
                  </label>
                  
                  <div className="grid grid-cols-2 gap-3">
                    {durationOptions.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setDuration(opt.value)}
                        className={`p-4 rounded-xl text-left border transition-all duration-300 relative overflow-hidden ${
                          duration === opt.value
                            ? 'border-primary bg-primary/5 text-primary shadow-[0_0_20px_rgba(198,255,0,0.06)]'
                            : 'border-white/5 bg-slate-950/45 hover:bg-slate-900/50 hover:border-white/10 text-slate-400'
                        }`}
                      >
                        {duration === opt.value && (
                          <div className="absolute top-0 right-0 w-1.5 h-1.5 rounded-bl-lg bg-primary" />
                        )}
                        <div className="font-extrabold text-sm uppercase tracking-wide">{opt.label}</div>
                        <div className="text-[10px] text-slate-500 font-medium mt-1 leading-normal">{opt.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Minutes Input */}
                {duration === 'custom' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="space-y-2"
                  >
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Minutes (1 to 1440 - Max 24 Hours)
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={1440}
                      placeholder="e.g. 120"
                      value={customMinutes}
                      onChange={(e) => setCustomMinutes(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl glass-input text-slate-100 placeholder-slate-600 font-semibold font-mono"
                    />
                  </motion.div>
                )}

                {/* Submit button (Magnetic) */}
                <div className="pt-2">
                  <MagneticButton
                    type="submit"
                    disabled={isLoading || !name.trim()}
                    className="w-full py-4.5 rounded-xl bg-primary hover:bg-primary-hover text-black font-extrabold uppercase tracking-wider flex items-center justify-center space-x-2 shadow-xl shadow-primary/10 transition-all disabled:opacity-50"
                    glowColor="rgba(0, 0, 0, 0.1)"
                  >
                    {isLoading ? (
                      <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>Generate Room</span>
                        <ArrowRight className="w-4 h-4 stroke-[3px]" />
                      </>
                    )}
                  </MagneticButton>
                </div>
              </form>
            </motion.div>
          ) : (
            <motion.div
              key="created-room-card"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4 }}
              className="text-center space-y-6"
            >
              <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mb-2 shadow-[0_0_20px_rgba(198,255,0,0.1)]">
                <Check className="w-8 h-8 stroke-[3px]" />
              </div>

              <div>
                <h3 className="text-2xl font-bold uppercase tracking-tight text-white">Room Generated</h3>
                <p className="text-xs text-slate-400 mt-1 font-light">
                  Copy link and invite participants. The countdown starts immediately.
                </p>
              </div>

              {/* Invite Code Box */}
              <div className="glass-panel p-6 rounded-2xl space-y-4 border border-white/5">
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold font-mono">Room Code</span>
                  <div className="text-4xl font-mono font-black tracking-widest text-primary drop-shadow-[0_0_15px_rgba(198,255,0,0.25)]">
                    {createdRoom.roomId}
                  </div>
                </div>

                <div className="border-t border-white/5 pt-4 space-y-2">
                  <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold font-mono">Share Link</span>
                  <div className="flex items-center space-x-2">
                    <input
                      type="text"
                      readOnly
                      value={`${window.location.origin}/#/room/${createdRoom.roomId}`}
                      className="flex-1 px-3.5 py-2.5 bg-slate-950/80 border border-white/5 rounded-lg text-xs font-mono text-slate-400 select-all cursor-pointer font-semibold"
                    />
                    <button
                      onClick={copyToClipboard}
                      className="p-3 bg-primary/10 hover:bg-primary/25 border border-primary/20 rounded-lg text-primary transition-colors shadow-md shrink-0"
                      title="Copy Invite Link"
                    >
                      {isCopied ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Destruct Warning Alert */}
              <div className="flex items-start gap-3 p-4 bg-rose-500/5 border border-rose-500/15 text-rose-300 rounded-xl text-left text-xs font-light">
                <ShieldAlert className="w-5 h-5 shrink-0 text-rose-400" />
                <span>
                  <strong>Ephemeral Notice:</strong> This space will automatically self-destruct exactly at{' '}
                  <span className="font-bold text-white font-mono">{new Date(createdRoom.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>. No database backups or log files are saved.
                </span>
              </div>

              {/* Enter Room Button (Magnetic) */}
              <MagneticButton
                onClick={handleEnterRoom}
                className="w-full py-4.5 rounded-xl bg-primary hover:bg-primary-hover text-black font-extrabold uppercase tracking-wider flex items-center justify-center space-x-2 shadow-xl shadow-primary/20"
                glowColor="rgba(0, 0, 0, 0.1)"
              >
                <span>Enter Room</span>
                <ArrowRight className="w-4 h-4 stroke-[3px]" />
              </MagneticButton>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
