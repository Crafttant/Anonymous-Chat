import { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

export default function MagneticButton({ 
  children, 
  className = '', 
  onClick, 
  glowColor = 'rgba(198, 255, 0, 0.15)',
  ...props 
}) {
  const ref = useRef(null);
  const [hovered, setHovered] = useState(false);
  const [spotlightPos, setSpotlightPos] = useState({ x: 0, y: 0 });

  const x = useMotionValue(0);
  const y = useMotionValue(0);

  // Config for fluid spring animation
  const springConfig = { damping: 15, stiffness: 120, mass: 0.2 };
  const springX = useSpring(x, springConfig);
  const springY = useSpring(y, springConfig);

  const handleMouseMove = (e) => {
    if (!ref.current) return;
    const { clientX, clientY } = e;
    const rect = ref.current.getBoundingClientRect();
    
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    
    const distanceX = clientX - centerX;
    const distanceY = clientY - centerY;
    
    // Proximity check
    const distance = Math.sqrt(distanceX * distanceX + distanceY * distanceY);
    const threshold = 140; // Pixels distance to react

    if (distance < threshold) {
      // Pull strength scales higher when closer
      const pullFactor = 0.35;
      x.set(distanceX * pullFactor);
      y.set(distanceY * pullFactor);
    } else {
      x.set(0);
      y.set(0);
    }

    // Set relative spotlight position for the glow overlay
    const relativeX = clientX - rect.left;
    const relativeY = clientY - rect.top;
    setSpotlightPos({ x: relativeX, y: relativeY });
  };

  const handleMouseEnter = () => {
    setHovered(true);
  };

  const handleMouseLeave = () => {
    setHovered(false);
    x.set(0);
    y.set(0);
  };

  return (
    <motion.button
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      style={{ 
        x: springX, 
        y: springY,
      }}
      className={`relative overflow-hidden cursor-pointer select-none transition-shadow ${className}`}
      {...props}
    >
      {/* Dynamic Cursor Spotlight Overlay */}
      {hovered && (
        <span 
          className="absolute inset-0 pointer-events-none transition-opacity duration-300"
          style={{
            background: `radial-gradient(100px circle at ${spotlightPos.x}px ${spotlightPos.y}px, ${glowColor}, transparent)`,
          }}
        />
      )}
      {/* Button Content */}
      <span className="relative z-10 flex items-center justify-center gap-2">
        {children}
      </span>
    </motion.button>
  );
}
