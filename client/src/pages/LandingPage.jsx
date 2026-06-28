import { useState, useEffect } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform, useSpring } from 'framer-motion';
import { 
  Clock, Video, Edit3, Mic, Users, 
  ArrowRight, RefreshCw, Volume2 
} from 'lucide-react';
import MagneticButton from '../components/MagneticButton';

export default function LandingPage() {
  const navigateTo = (hash) => {
    window.location.hash = hash;
  };

  // 1. Ticking Countdown Timer Logic for Central Orb
  const [secondsLeft, setSecondsLeft] = useState(600); // 10 minutes default
  const [isWiping, setIsWiping] = useState(false);
  const [wipeStep, setWipeStep] = useState(0);

  const triggerDestructionWipe = () => {
    setIsWiping(true);
    setWipeStep(1); // Grid breakdown
    
    setTimeout(() => {
      setWipeStep(2); // Database purging logs
    }, 800);

    setTimeout(() => {
      setWipeStep(3); // Resetting
    }, 2800);

    setTimeout(() => {
      setSecondsLeft(600);
      setIsWiping(false);
      setWipeStep(0);
    }, 3800);
  };

  useEffect(() => {
    if (isWiping) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          // Trigger the self-destruction sequence!
          clearInterval(timer);
          triggerDestructionWipe();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isWiping]);

  // Format MM:SS
  const formatTime = (totalSec) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Determine severity tier based on remaining time
  const getOrbState = () => {
    if (secondsLeft > 420) return { tier: 'stable', label: 'LOBBY SECURED', color: '#C6FF00', glow: 'rgba(198, 255, 0, 0.25)', speed: 8 };
    if (secondsLeft > 180) return { tier: 'warning', label: 'TTL RUNNING OUT', color: '#8B5CF6', glow: 'rgba(139, 92, 246, 0.3)', speed: 5 };
    return { tier: 'danger', label: 'CRITICAL EXPIRATION', color: '#EF4444', glow: 'rgba(239, 68, 68, 0.45)', speed: 2 };
  };

  const orbState = getOrbState();

  // 2. Parallax Cursor Interaction for Floating Cards
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { damping: 30, stiffness: 200 };
  const parallaxX = useSpring(mouseX, springConfig);
  const parallaxY = useSpring(mouseY, springConfig);

  const handleMouseMove = (e) => {
    const { clientX, clientY } = e;
    const centerX = window.innerWidth / 2;
    const centerY = window.innerHeight / 2;
    // Map mouse position relative to center, offset scale
    mouseX.set((clientX - centerX) * 0.04);
    mouseY.set((clientY - centerY) * 0.04);
  };

  // Transform values for multi-layered parallax offsets
  const layer1X = useTransform(parallaxX, (val) => val * 1.2);
  const layer1Y = useTransform(parallaxY, (val) => val * 1.2);
  const layer2X = useTransform(parallaxX, (val) => val * -0.8);
  const layer2Y = useTransform(parallaxY, (val) => val * -0.8);
  const layer3X = useTransform(parallaxX, (val) => val * 1.6);
  const layer3Y = useTransform(parallaxY, (val) => val * 1.6);

  // 3. Mini Interactive Showcase Widgets states
  const [selectedDurationPreset, setSelectedDurationPreset] = useState('10m');
  
  // Waveform Widget state
  const [waveformPlaying, setWaveformPlaying] = useState(false);
  
  // Presence Widget logs
  const [presenceLogs, setPresenceLogs] = useState([
    { id: 1, name: 'Alice', action: 'joined room', color: 'text-primary' },
    { id: 2, name: 'Tushar', action: 'is drawing', color: 'text-accent' },
    { id: 3, name: 'Prashant', action: 'recorded voice', color: 'text-secondary' },
  ]);

  useEffect(() => {
    const names = ['Emma', 'Bob', 'Lucas', 'Sofia', 'Liam', 'Olivia'];
    const actions = ['is drawing', 'is typing...', 'recorded voice', 'joined room', 'started video'];
    const colors = ['text-primary', 'text-accent', 'text-secondary'];

    const interval = setInterval(() => {
      const randomName = names[Math.floor(Math.random() * names.length)];
      const randomAction = actions[Math.floor(Math.random() * actions.length)];
      const randomColor = colors[Math.floor(Math.random() * colors.length)];
      
      setPresenceLogs((prev) => [
        { id: Date.now(), name: randomName, action: randomAction, color: randomColor },
        ...prev.slice(0, 2)
      ]);
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div 
      onMouseMove={handleMouseMove}
      className="min-h-screen bg-background bg-grid-pattern relative flex flex-col items-center justify-between px-4 sm:px-6 lg:px-8 overflow-hidden select-none pb-12 font-sans"
    >
      
      {/* Morphing Background Blur Blobs */}
      <div 
        className="absolute top-[8%] left-[-10%] w-[55vw] h-[55vw] rounded-full bg-secondary/10 blur-[130px] pointer-events-none animate-morph-blob" 
      />
      <div 
        className="absolute bottom-[8%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-accent/8 blur-[120px] pointer-events-none animate-morph-blob" 
        style={{ animationDelay: '-5s' }} 
      />
      <div 
        className="absolute top-[40%] left-[30%] w-[35vw] h-[35vw] rounded-full bg-primary/5 blur-[140px] pointer-events-none animate-morph-blob" 
        style={{ animationDelay: '-10s' }} 
      />

      {/* Futuristic Header */}
      <header className="w-full max-w-7xl flex items-center justify-between py-6 z-30">
        <div className="flex items-center space-x-3 cursor-pointer" onClick={() => navigateTo('/')}>
          <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center font-black text-black shadow-lg shadow-primary/20 text-sm tracking-tighter">
            T
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-black tracking-widest font-mono text-white leading-none">
              TIMECHAT
            </span>
            <span className="text-[8px] font-bold tracking-widest font-mono text-primary mt-0.5 leading-none">
              EPHEMERAL PROTOCOL
            </span>
          </div>
        </div>
        <div className="flex items-center space-x-5">
          <button 
            onClick={() => navigateTo('/join')}
            className="text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-white transition-colors duration-200"
          >
            Access Room
          </button>
          <MagneticButton 
            onClick={() => navigateTo('/create')}
            className="px-5 py-2.5 text-xs font-extrabold uppercase tracking-widest rounded-xl bg-white/5 border border-white/10 hover:border-primary/40 hover:bg-primary hover:text-black shadow-md text-white transition-colors duration-300"
            glowColor="rgba(198, 255, 0, 0.12)"
          >
            Create
          </MagneticButton>
        </div>
      </header>

      {/* Main Immersive Hero Container */}
      <main className="w-full max-w-6xl flex-grow flex flex-col items-center justify-center text-center py-10 z-20">
        
        {/* Core Hero Flex */}
        <div className="flex flex-col items-center space-y-8 w-full">
          
          {/* Typography Header */}
          <div className="space-y-4 max-w-3xl">
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              <h1 className="text-5xl sm:text-7xl md:text-8xl font-extrabold tracking-tight leading-[0.9] uppercase font-sans">
                Every Chat <br />
                <span className="bg-gradient-to-r from-primary via-slate-100 to-accent bg-clip-text text-transparent text-glow-lime">
                  Has A Lifetime.
                </span>
              </h1>
            </motion.div>
            
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.8 }}
              className="text-sm sm:text-base text-slate-400 max-w-md mx-auto font-medium tracking-wide font-sans leading-relaxed"
            >
              Create a room. Share a link. Chat until time runs out.
            </motion.p>
          </div>

          {/* Central Countdown Orb & Floating Parallax Context Section */}
          <div className="relative w-full max-w-xl h-[380px] sm:h-[430px] flex items-center justify-center my-4">
            
            {/* Background Orb Rings (Alive Breathing Animation) */}
            <motion.div 
              animate={{ scale: [1, 1.05, 0.98, 1.02, 1] }}
              transition={{ duration: orbState.speed, repeat: Infinity, ease: "easeInOut" }}
              className="absolute w-72 h-72 sm:w-80 sm:h-80 rounded-full border border-white/5 bg-gradient-to-tr from-primary/10 via-secondary/5 to-accent/10 flex items-center justify-center backdrop-blur-sm shadow-2xl"
              style={{
                boxShadow: `0 0 80px 20px ${orbState.glow}, inset 0 0 40px rgba(255, 255, 255, 0.02)`
              }}
            >
              {/* Inner Glowing Dial Core */}
              <div 
                className="w-52 h-52 sm:w-56 sm:h-56 rounded-full bg-[#030611]/90 border border-white/10 flex flex-col items-center justify-center relative overflow-hidden shadow-[inset_0_2px_10px_rgba(255,255,255,0.06)]"
              >
                {/* SVG Dial Pointer Ring */}
                <svg className="absolute inset-0 w-full h-full transform -rotate-90 scale-90">
                  <circle
                    cx="50%"
                    cy="50%"
                    r="46%"
                    stroke="rgba(255, 255, 255, 0.02)"
                    strokeWidth="4"
                    fill="transparent"
                  />
                  <motion.circle
                    cx="50%"
                    cy="50%"
                    r="46%"
                    stroke={orbState.color}
                    strokeWidth="4"
                    fill="transparent"
                    strokeDasharray="100 100"
                    animate={{ strokeDashoffset: [100, 0] }}
                    transition={{ duration: secondsLeft, ease: "linear" }}
                    style={{
                      filter: `drop-shadow(0 0 8px ${orbState.color})`
                    }}
                  />
                </svg>

                {/* Simulated Ticking Countdown UI inside Orb */}
                <span className="text-slate-500 font-mono text-[8px] uppercase tracking-widest font-bold mb-1.5 opacity-60">
                  {orbState.label}
                </span>

                <motion.div 
                  key={secondsLeft}
                  initial={{ scale: 0.98, opacity: 0.95 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-4xl sm:text-5xl font-mono font-black tracking-widest text-slate-100 drop-shadow-[0_0_20px_rgba(255,255,255,0.15)]"
                >
                  {formatTime(secondsLeft)}
                </motion.div>
                
                {/* Pulsing Active Node */}
                <div className="mt-4 flex items-center space-x-2 bg-white/5 border border-white/10 px-2.5 py-1 rounded-full">
                  <span className="relative flex h-2 w-2">
                    <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75`} style={{ backgroundColor: orbState.color }} />
                    <span className={`relative inline-flex rounded-full h-2 w-2`} style={{ backgroundColor: orbState.color }} />
                  </span>
                  <span className="text-[8px] text-slate-400 font-mono font-bold uppercase tracking-widest leading-none">
                    MEM-CLEAN ACTIVE
                  </span>
                </div>
              </div>
            </motion.div>

            {/* Around the Orb: Floating Mock Room Cards & Message Bubbles with Parallax */}
            
            {/* Floating Room ID Badge (Layer 1 - Drift Left Top) */}
            <motion.div
              style={{ x: layer1X, y: layer1Y }}
              animate={{ y: [0, -10, 0], rotate: [0, -1.5, 0] }}
              transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
              className="absolute left-[-20px] top-[40px] p-3.5 rounded-2xl glass-panel-glow border border-primary/20 flex flex-col items-start space-y-1 shadow-2xl text-left scale-90 sm:scale-100 z-10"
            >
              <div className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                <span className="text-[9px] text-slate-400 font-mono font-extrabold uppercase">LOBBY: QX-801</span>
              </div>
              <div className="text-xs font-black text-white font-mono uppercase tracking-tight mt-1">4 Active Nodes</div>
            </motion.div>

            {/* Floating Message Bubble 1 (Layer 2 - Drift Right Top) */}
            <motion.div
              style={{ x: layer2X, y: layer2Y }}
              animate={{ y: [0, 8, 0], rotate: [0, 1.5, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
              className="absolute right-[-15px] top-[70px] p-3.5 rounded-2xl rounded-tr-none glass-panel border border-white/10 max-w-[170px] shadow-2xl text-right scale-90 sm:scale-100 z-10"
            >
              <p className="text-[10px] text-slate-300 leading-relaxed font-medium">
                "Will this delete in 2 minutes?"
              </p>
              <span className="text-[8px] text-slate-500 font-bold block mt-1.5 font-mono uppercase tracking-wider text-glow-purple">Prashant</span>
            </motion.div>

            {/* Floating Message Bubble 2 (Layer 1 - Drift Left Bottom) */}
            <motion.div
              style={{ x: layer1X, y: layer1Y }}
              animate={{ y: [0, 10, 0], rotate: [0, -1, 0] }}
              transition={{ duration: 8, repeat: Infinity, ease: "easeInOut", delay: 1 }}
              className="absolute left-[-10px] bottom-[60px] p-3.5 rounded-2xl rounded-tl-none glass-panel border border-white/10 max-w-[170px] shadow-2xl text-left scale-90 sm:scale-100 z-10"
            >
              <p className="text-[10px] text-primary leading-relaxed font-medium">
                "Yes, permanently. No log files saved!"
              </p>
              <span className="text-[8px] text-slate-500 font-bold block mt-1.5 font-mono uppercase tracking-wider text-glow-lime">Tushar</span>
            </motion.div>

            {/* Floating Timer Particle (Layer 3 - Drift Right Bottom) */}
            <motion.div
              style={{ x: layer3X, y: layer3Y }}
              animate={{ y: [0, -12, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1.5 }}
              className="absolute right-[0px] bottom-[50px] p-3 rounded-2xl glass-panel border border-accent/20 flex items-center space-x-2 shadow-2xl scale-90 sm:scale-100 z-10"
            >
              <Clock className="w-3.5 h-3.5 text-accent animate-spin" style={{ animationDuration: '10s' }} />
              <span className="text-[9px] text-slate-400 font-mono font-bold uppercase tracking-wider">TEMP_DISCONNECT</span>
            </motion.div>

            {/* Micro aesthetic particle dots */}
            <div className="absolute top-[35%] left-[15%] w-2 h-2 bg-primary/40 rounded-full blur-[1px] animate-pulse" />
            <div className="absolute top-[20%] right-[25%] w-1 h-1 bg-accent rounded-full animate-ping" />
            <div className="absolute bottom-[25%] right-[20%] w-2.5 h-2.5 bg-secondary/40 rounded-full blur-[1px] animate-pulse" />
          </div>

          {/* Action CTAs (Magnetic Buttons) */}
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.8 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-5 w-full max-w-md pt-2"
          >
            <MagneticButton
              onClick={() => navigateTo('/create')}
              className="w-full sm:w-52 py-4 px-6 rounded-2xl bg-primary hover:bg-primary-hover text-black font-extrabold uppercase tracking-wider flex items-center justify-center space-x-2 shadow-2xl shadow-primary/20"
              glowColor="rgba(0, 0, 0, 0.1)"
            >
              <span>Create Room</span>
              <ArrowRight className="w-4 h-4 stroke-[3px]" />
            </MagneticButton>
            
            <MagneticButton
              onClick={() => navigateTo('/join')}
              className="w-full sm:w-52 py-4 px-6 rounded-2xl secondary-glow-button font-extrabold uppercase tracking-wider flex items-center justify-center"
              glowColor="rgba(255, 255, 255, 0.08)"
            >
              <span>Join with Code</span>
            </MagneticButton>
          </motion.div>

        </div>

        {/* Feature Showcase Grid - Mobile Widget Design */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.8 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full max-w-6xl mt-28 pt-12 border-t border-white/5 text-left"
        >
          {/* Card 1: Temporary Rooms */}
          <div className="glass-panel p-6 rounded-3xl border border-white/5 hover:border-primary/25 transition-all duration-500 flex flex-col justify-between group h-72">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center text-primary group-hover:scale-105 transition-transform duration-300">
                <Clock className="w-5 h-5" />
              </div>
              <div className="px-2.5 py-1 bg-slate-950/80 border border-white/5 rounded-lg text-[8px] font-mono text-slate-400 font-bold uppercase tracking-wider">
                Interactive Lifetime Selector
              </div>
            </div>
            
            <div className="my-2 space-y-1.5">
              <h3 className="text-lg font-black uppercase tracking-tight text-white">Temporary Rooms</h3>
              <p className="text-xs text-slate-400 font-medium leading-relaxed font-sans">
                Set exact countdown limits from 1 minute to 24 hours. When the countdown hits zero, memory indexes are wiped permanently.
              </p>
            </div>

            {/* INTERACTIVE WIDGET MINI LAYOUT (Duration Preset Tabs) */}
            <div className="grid grid-cols-3 gap-1.5 bg-slate-950/60 p-1 rounded-xl border border-white/5">
              {['1m', '10m', '1h'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setSelectedDurationPreset(preset)}
                  className={`py-1 text-[9px] font-mono font-bold rounded-lg transition-all ${
                    selectedDurationPreset === preset
                      ? 'bg-primary text-black font-extrabold shadow-sm'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {preset.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Card 2: Video & Audio WebRTC Call Grid */}
          <div className="glass-panel p-6 rounded-3xl border border-white/5 hover:border-accent/25 transition-all duration-500 flex flex-col justify-between group h-72">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-2xl bg-accent/10 flex items-center justify-center text-accent group-hover:scale-105 transition-transform duration-300">
                <Video className="w-5 h-5" />
              </div>
              <div className="flex items-center space-x-1.5 bg-slate-950/80 px-2 py-0.5 rounded-md border border-white/5 text-[8px] font-mono font-extrabold text-accent">
                <span className="w-1.5 h-1.5 rounded-full bg-accent animate-ping" />
                <span>P2P WEBRTC CONNECT</span>
              </div>
            </div>
            
            <div className="my-2 space-y-1.5">
              <h3 className="text-lg font-black uppercase tracking-tight text-white">Mesh Call Grid</h3>
              <p className="text-xs text-slate-400 font-medium leading-relaxed font-sans">
                Initiate end-to-end voice and video channels directly. High-performance mesh call framework connects browsers peer-to-peer.
              </p>
            </div>

            {/* INTERACTIVE WIDGET MINI LAYOUT (Interactive Call Cards with active speakers) */}
            <div className="grid grid-cols-3 gap-1.5">
              {['Bob', 'Alice', 'You'].map((name, i) => (
                <div key={i} className="bg-slate-950/70 border border-white/5 rounded-xl p-1.5 flex flex-col items-center justify-center relative overflow-hidden h-12">
                  <div className="text-[8px] font-bold text-slate-400 mb-1">{name}</div>
                  
                  {/* Speaker Waveform indicator */}
                  <div className="flex items-end justify-center gap-[1px] h-3 w-full">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <motion.div 
                        key={idx} 
                        animate={{ height: ['20%', '80%', '20%'] }}
                        transition={{ duration: 0.6 + idx * 0.15, repeat: Infinity, ease: "easeInOut" }}
                        className={`w-[2px] rounded-full ${i === 1 ? 'bg-accent' : 'bg-slate-800'}`} 
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Card 3: Collaborative Whiteboard */}
          <div className="glass-panel p-6 rounded-3xl border border-white/5 hover:border-secondary/25 transition-all duration-500 flex flex-col justify-between group h-72">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-2xl bg-secondary/10 flex items-center justify-center text-secondary group-hover:scale-105 transition-transform duration-300">
                <Edit3 className="w-5 h-5" />
              </div>
              <span className="text-[8px] font-mono font-bold text-slate-500 uppercase tracking-widest">
                Real-Time Canvas
              </span>
            </div>
            
            <div className="my-2 space-y-1.5">
              <h3 className="text-lg font-black uppercase tracking-tight text-white">Shared Whiteboard</h3>
              <p className="text-xs text-slate-400 font-medium leading-relaxed font-sans">
                Sketch flows, wireframe layouts, and write code diagrams collaboratively on a multi-user vector synchronized canvas.
              </p>
            </div>

            {/* INTERACTIVE WIDGET MINI LAYOUT (Auto-Drawing Canvas animation) */}
            <div className="bg-slate-950/80 rounded-xl h-12 border border-white/5 relative overflow-hidden flex items-center justify-center">
              <svg className="w-full h-full" viewBox="0 0 160 48">
                <motion.path
                  d="M 20 24 C 50 8, 50 40, 80 24 C 110 8, 110 40, 140 24"
                  fill="transparent"
                  stroke="url(#limeGradient)"
                  strokeWidth="2"
                  strokeDasharray="200"
                  animate={{ strokeDashoffset: [200, 0] }}
                  transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                />
                <defs>
                  <linearGradient id="limeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#8B5CF6" />
                    <stop offset="50%" stopColor="#C6FF00" />
                    <stop offset="100%" stopColor="#06B6D4" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute text-[8px] font-mono font-bold text-slate-600 bottom-1 right-2 uppercase">stroke_sync</div>
            </div>
          </div>

          {/* Card 4: Waveform Voice Notes */}
          <div className="glass-panel p-6 rounded-3xl border border-white/5 hover:border-primary/25 transition-all duration-500 flex flex-col justify-between group h-72 lg:col-start-1 lg:col-end-2">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center text-primary group-hover:scale-105 transition-transform duration-300">
                <Mic className="w-5 h-5" />
              </div>
            </div>
            
            <div className="my-2 space-y-1.5">
              <h3 className="text-lg font-black uppercase tracking-tight text-white">Voice Notes</h3>
              <p className="text-xs text-slate-400 font-medium leading-relaxed font-sans">
                Record short voice memos. Waveform soundwaves visualize speech duration with tactile hover playbacks.
              </p>
            </div>

            {/* INTERACTIVE WIDGET MINI LAYOUT (Custom Waveform Audio player) */}
            <div 
              onMouseEnter={() => setWaveformPlaying(true)}
              onMouseLeave={() => setWaveformPlaying(false)}
              className="bg-slate-950/70 border border-white/5 p-2 rounded-xl flex items-center space-x-2 cursor-pointer hover:border-primary/30 transition-all"
            >
              <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-black shrink-0 shadow-md">
                <Volume2 className="w-3.5 h-3.5" />
              </div>
              <div className="flex-1 flex items-end justify-between h-5 gap-[1px]">
                {[30, 45, 60, 20, 80, 50, 90, 70, 40, 25, 60, 85, 30, 50, 20].map((h, idx) => (
                  <motion.div 
                    key={idx}
                    animate={waveformPlaying ? { height: [`${h * 0.4}%`, `${h}%`, `${h * 0.4}%`] } : { height: `${h * 0.4}%` }}
                    transition={{ duration: 0.8 + idx * 0.05, repeat: Infinity, ease: "easeInOut" }}
                    className={`w-[2.5px] rounded-full ${idx < 9 ? 'bg-primary' : 'bg-slate-800'}`} 
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Card 5: Live Presence Activity */}
          <div className="glass-panel p-6 rounded-3xl border border-white/5 hover:border-accent/25 transition-all duration-500 flex flex-col justify-between group h-72 lg:col-start-2 lg:col-end-4">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-2xl bg-accent/10 flex items-center justify-center text-accent group-hover:scale-105 transition-transform duration-300">
                <Users className="w-5 h-5" />
              </div>
              <span className="text-[8px] font-mono text-slate-500 font-extrabold uppercase">STATE_TRACKER ACTIVE</span>
            </div>
            
            <div className="my-2 space-y-1.5">
              <h3 className="text-lg font-black uppercase tracking-tight text-white">Live Activity Presence</h3>
              <p className="text-xs text-slate-400 font-medium leading-relaxed font-sans">
                Monitor live actions dynamically. Subtle activity updates state instantly when participants are talking, whiteboard sketching, or typing.
              </p>
            </div>

            {/* INTERACTIVE WIDGET MINI LAYOUT (Live Activity Presence feed) */}
            <div className="space-y-1">
              <AnimatePresence mode="popLayout">
                {presenceLogs.map((log) => (
                  <motion.div
                    key={log.id}
                    layout
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.3 }}
                    className="flex items-center justify-between px-3 py-1 bg-slate-950/80 border border-white/5 rounded-lg text-[9px] font-bold font-mono"
                  >
                    <div className="flex items-center space-x-1.5">
                      <span className={`w-1 h-1 rounded-full ${log.color} animate-pulse`} />
                      <span className="text-slate-300">{log.name.toUpperCase()}</span>
                    </div>
                    <span className="text-slate-500 text-[8px] uppercase">{log.action}</span>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </main>

      {/* Futuristic Immersive Footer */}
      <footer className="w-full max-w-7xl py-8 text-center text-[10px] text-slate-600 border-t border-white/5 z-20 flex flex-col sm:flex-row items-center justify-between gap-4 font-mono uppercase tracking-widest font-bold">
        <p>&copy; {new Date().getFullYear()} TimeChat. Memory index purge: enabled.</p>
        <div className="flex space-x-6">
          <span className="hover:text-slate-300 cursor-pointer transition-colors">Security protocol</span>
          <span className="hover:text-slate-300 cursor-pointer transition-colors">Destruction matrix</span>
        </div>
      </footer>

      {/* immersive Full-Screen Self-Destruction Wipe Animation Overlay */}
      <AnimatePresence>
        {isWiping && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#02040b] z-50 flex flex-col items-center justify-center p-6"
          >
            {/* Pixel Grid Distortion Effect */}
            <div className="absolute inset-0 bg-grid-pattern opacity-10 pointer-events-none" />
            
            {/* Pulsing White Screen Flash overlay on step 1 */}
            {wipeStep === 1 && (
              <motion.div 
                initial={{ opacity: 1 }}
                animate={{ opacity: 0 }}
                transition={{ duration: 0.6 }}
                className="absolute inset-0 bg-white z-10"
              />
            )}

            <div className="w-full max-w-lg p-8 rounded-3xl glass-panel-glow border border-red-500/20 text-center space-y-6 relative overflow-hidden">
              {/* Spinning alert icon */}
              <div className="mx-auto w-16 h-16 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-500 shadow-[0_0_20px_rgba(239,68,68,0.2)]">
                <RefreshCw className="w-8 h-8 animate-spin" style={{ animationDuration: '2s' }} />
              </div>

              <div>
                <h2 className="text-xl font-black font-mono text-red-500 uppercase tracking-widest">
                  Destruction Protocol Triggered
                </h2>
                <p className="text-[10px] text-slate-500 font-mono mt-1">
                  ROOM LIFESPAN EXPIRED: REALLOCATING WORKSPACE
                </p>
              </div>

              {/* Ticking log console */}
              <div className="bg-black/90 rounded-2xl p-4 border border-white/5 text-left font-mono text-[9px] text-red-400 space-y-1 h-32 overflow-hidden shadow-inner">
                <div>[SYSTEM] INTITIALIZING TIMECHAT SWEEP PROTOCOL</div>
                {wipeStep >= 2 && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <div>[SOCKET] TEARDOWN CONNECTED WEBSOCKET CHANNELS... OK</div>
                    <div>[WEBRTC] VOIP MESH PEER CONNECTIONS DISCARDED... OK</div>
                    <div>[DATABASE] SWEPT INDEX ROWS FOR LOBBY QX-801... OK</div>
                    <div>[FILES] PERMANENTLY ERASED MOCKED UPLOADS... OK</div>
                  </motion.div>
                )}
                {wipeStep >= 3 && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <div className="text-primary mt-1">[PROTOCOL] MEMORY MAP FLUSHED SUCCESSFULLY</div>
                    <div className="text-white font-bold">[SYSTEM] STANDBY: RE-ENABLING LOBBY SCHEMES</div>
                  </motion.div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
