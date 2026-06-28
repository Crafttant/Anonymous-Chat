import { useRef, useState, useEffect } from 'react';
import { useChatStore } from '../store/chatStore';
import { Pencil, Eraser, RotateCcw, Trash2, Sliders } from 'lucide-react';

export default function Whiteboard() {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const [color, setColor] = useState('#C6FF00'); // Make Neon Lime Green the default brush color!
  const [lineWidth, setLineWidth] = useState(4);
  const [tool, setTool] = useState('pen'); // 'pen' or 'eraser'
  const [isDrawing, setIsDrawing] = useState(false);

  const whiteboardStrokes = useChatStore((state) => state.whiteboardStrokes);
  const syncWhiteboardDraw = useChatStore((state) => state.syncWhiteboardDraw);
  const syncWhiteboardClear = useChatStore((state) => state.syncWhiteboardClear);
  const setPresenceStatus = useChatStore((state) => state.setPresenceStatus);

  const colors = [
    '#C6FF00', // Neon Lime Green
    '#06B6D4', // Cyan
    '#8B5CF6', // Purple
    '#EC4899', // Pink
    '#10B981', // Emerald
    '#EF4444', // Red
    '#FFFFFF', // White
  ];

  const CANVAS_WIDTH = 1000;
  const CANVAS_HEIGHT = 600;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    whiteboardStrokes.forEach((stroke) => {
      if (!stroke.points || stroke.points.length === 0) return;

      ctx.beginPath();
      ctx.strokeStyle = stroke.tool === 'eraser' ? '#0B0F19' : stroke.color;
      ctx.lineWidth = stroke.lineWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);

      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
      }
      ctx.stroke();
    });
  }, [whiteboardStrokes]);

  const getCoordinates = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    const x = ((clientX - rect.left) / rect.width) * CANVAS_WIDTH;
    const y = ((clientY - rect.top) / rect.height) * CANVAS_HEIGHT;

    return { x, y };
  };

  const startDrawing = (e) => {
    const coords = getCoordinates(e);
    if (!coords) return;

    setIsDrawing(true);
    setPresenceStatus('drawing');

    const newStroke = {
      color,
      lineWidth: tool === 'eraser' ? lineWidth * 4 : lineWidth,
      tool,
      points: [coords],
    };

    const updatedStrokes = [...whiteboardStrokes, newStroke];
    syncWhiteboardDraw(updatedStrokes);
  };

  const draw = (e) => {
    if (!isDrawing) return;

    const coords = getCoordinates(e);
    if (!coords) return;

    const updatedStrokes = [...whiteboardStrokes];
    const activeStroke = updatedStrokes[updatedStrokes.length - 1];
    
    if (activeStroke && activeStroke.points) {
      activeStroke.points.push(coords);
      syncWhiteboardDraw(updatedStrokes);
    }
  };

  const stopDrawing = () => {
    if (isDrawing) {
      setIsDrawing(false);
      setPresenceStatus('idle');
    }
  };

  const undo = () => {
    if (whiteboardStrokes.length === 0) return;
    const updatedStrokes = whiteboardStrokes.slice(0, -1);
    syncWhiteboardDraw(updatedStrokes);
  };

  const clearBoard = () => {
    if (window.confirm('Are you sure you want to clear the entire whiteboard?')) {
      syncWhiteboardClear();
    }
  };

  return (
    <div ref={containerRef} className="flex flex-col h-full bg-slate-950/20 rounded-2xl overflow-hidden border border-white/5">
      {/* Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 border-b border-white/5 bg-slate-950/80 backdrop-blur-md">
        
        {/* Tools */}
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setTool('pen')}
            className={`p-2.5 rounded-lg border transition-all ${
              tool === 'pen'
                ? 'bg-primary/10 border-primary text-primary shadow-[0_0_10px_rgba(198,255,0,0.1)]'
                : 'border-white/5 bg-slate-950 hover:bg-slate-900 text-slate-500'
            }`}
            title="Pen"
          >
            <Pencil className="w-4 h-4 stroke-[2.5px]" />
          </button>
          <button
            onClick={() => setTool('eraser')}
            className={`p-2.5 rounded-lg border transition-all ${
              tool === 'eraser'
                ? 'bg-accent/10 border-accent text-accent shadow-[0_0_10px_rgba(6,182,212,0.1)]'
                : 'border-white/5 bg-slate-950 hover:bg-slate-900 text-slate-500'
            }`}
            title="Eraser"
          >
            <Eraser className="w-4 h-4 stroke-[2.5px]" />
          </button>
        </div>

        {/* Colors */}
        {tool === 'pen' && (
          <div className="flex items-center space-x-1.5 px-3 py-1 bg-slate-950 border border-white/5 rounded-xl">
            {colors.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`w-6 h-6 rounded-full border-2 transition-transform ${
                  color === c ? 'scale-110 border-white' : 'border-transparent hover:scale-105'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        )}

        {/* Thickness Slider */}
        <div className="flex items-center space-x-2 text-xs text-slate-500 font-bold font-mono uppercase tracking-wider">
          <Sliders className="w-3.5 h-3.5" />
          <span>Size:</span>
          <input
            type="range"
            min="1"
            max="30"
            value={lineWidth}
            onChange={(e) => setLineWidth(parseInt(e.target.value))}
            className="w-24 cursor-pointer"
          />
          <span className="w-5 text-center font-mono text-primary">{lineWidth}px</span>
        </div>

        {/* History / Clear Actions */}
        <div className="flex items-center space-x-2 font-mono text-[10px] uppercase font-bold tracking-wider">
          <button
            onClick={undo}
            disabled={whiteboardStrokes.length === 0}
            className="px-3 py-2 rounded-lg border border-white/5 bg-slate-950 hover:bg-slate-900 text-slate-400 disabled:opacity-40 flex items-center space-x-1.5 transition-colors"
            title="Undo stroke"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Undo</span>
          </button>
          <button
            onClick={clearBoard}
            disabled={whiteboardStrokes.length === 0}
            className="px-3 py-2 rounded-lg border border-rose-500/10 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 disabled:opacity-40 flex items-center space-x-1.5 transition-colors"
            title="Clear board"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Canvas Area */}
      <div className="flex-1 bg-background relative overflow-hidden flex items-center justify-center p-4">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          className="w-full max-h-full aspect-[5/3] bg-[#02040a] rounded-xl border border-white/5 shadow-inner touch-none cursor-crosshair"
          style={{ maxWidth: '1000px' }}
        />
      </div>
    </div>
  );
}
