import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, User, Key, ArrowRight } from 'lucide-react';
import MagneticButton from '../components/MagneticButton';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

export default function JoinRoomPage() {
  const [name, setName] = useState(sessionStorage.getItem('timechat_username') || '');
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleJoin = async (e) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) return;

    setIsLoading(true);
    setErrorMsg('');
    const formattedCode = code.trim().toUpperCase();

    try {
      const res = await fetch(`${BACKEND_URL}/api/rooms/${formattedCode}`);
      
      if (res.status === 404) {
        setErrorMsg('Lobby not found. Check code & retry.');
        setIsLoading(false);
        return;
      }
      
      if (res.status === 410) {
        setErrorMsg('Lobby has expired and was auto-destroyed.');
        setIsLoading(false);
        return;
      }

      const data = await res.json();
      if (data.valid) {
        sessionStorage.setItem('timechat_username', name.trim());
        window.location.hash = `/room/${formattedCode}`;
      } else {
        setErrorMsg(data.message || 'Unable to join lobby.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Network issue. Is backend active?');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background bg-grid-pattern relative flex items-center justify-center p-4 overflow-hidden font-sans">
      
      {/* Organic Background Blur Blobs */}
      <div className="absolute top-[5%] left-[-15%] w-[45vw] h-[45vw] rounded-full bg-secondary/10 blur-[110px] pointer-events-none animate-morph-blob" />
      <div className="absolute bottom-[5%] right-[-15%] w-[45vw] h-[45vw] rounded-full bg-primary/5 blur-[100px] pointer-events-none animate-morph-blob" style={{ animationDelay: '-6s' }} />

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

      {/* Form Card */}
      <div className="w-full max-w-md glass-panel rounded-3xl p-8 shadow-2xl relative z-10 border border-white/5">
        <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-primary via-secondary to-accent" />

        <div className="text-center mb-8">
          <h2 className="text-3xl font-extrabold uppercase tracking-tighter bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
            Join Chat Room
          </h2>
          <p className="text-xs text-slate-400 font-medium tracking-wide mt-2">
            Enter an invite code to join a temporary workspace.
          </p>
        </div>

        <form onSubmit={handleJoin} className="space-y-6">
          {/* Display Name */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <User className="w-4 h-4 text-primary" />
              <span>Your Display Name</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Bob"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3.5 rounded-xl glass-input text-slate-100 placeholder-slate-600 font-semibold"
              maxLength={15}
            />
          </div>

          {/* Invite Code */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
              <Key className="w-4 h-4 text-accent" />
              <span>Invite Code / Room ID</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. ABC123"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full px-4 py-3.5 rounded-xl glass-input text-slate-100 placeholder-slate-600 font-mono tracking-wider font-extrabold uppercase"
              maxLength={6}
            />
          </div>

          {/* Error Message */}
          {errorMsg && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl text-xs text-left"
            >
              {errorMsg}
            </motion.div>
          )}

          {/* Submit (Magnetic) */}
          <div className="pt-2">
            <MagneticButton
              type="submit"
              disabled={isLoading || !name.trim() || !code.trim()}
              className="w-full py-4 rounded-xl bg-primary hover:bg-primary-hover text-black font-extrabold uppercase tracking-wider flex items-center justify-center space-x-2 shadow-xl shadow-primary/10 transition-all disabled:opacity-50"
              glowColor="rgba(0, 0, 0, 0.1)"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Access Room</span>
                  <ArrowRight className="w-4 h-4 stroke-[3px]" />
                </>
              )}
            </MagneticButton>
          </div>
        </form>
      </div>
    </div>
  );
}
