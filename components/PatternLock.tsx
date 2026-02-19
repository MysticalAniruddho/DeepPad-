
import React, { useRef, useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface PatternLockProps {
  onComplete: (pattern: number[]) => void;
  onCancel: () => void;
  title?: string;
}

const PatternLock: React.FC<PatternLockProps> = ({ onComplete, onCancel, title = "Draw Pattern" }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dots] = useState(() => {
    const d = [];
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        d.push({ id: i * 3 + j, x: j * 100 + 50, y: i * 100 + 50 });
      }
    }
    return d;
  });

  const [path, setPath] = useState<number[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentMouse, setCurrentMouse] = useState<{ x: number, y: number } | null>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw lines
    if (path.length > 0) {
      ctx.beginPath();
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      const startDot = dots[path[0]];
      ctx.moveTo(startDot.x, startDot.y);

      for (let i = 1; i < path.length; i++) {
        const dot = dots[path[i]];
        ctx.lineTo(dot.x, dot.y);
      }

      if (isDrawing && currentMouse) {
        ctx.lineTo(currentMouse.x, currentMouse.y);
      }
      ctx.stroke();
    }

    // Draw dots
    dots.forEach(dot => {
      const isActive = path.includes(dot.id);
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, isActive ? 10 : 6, 0, Math.PI * 2);
      ctx.fillStyle = isActive ? '#3b82f6' : '#334155';
      ctx.fill();
      
      if (isActive) {
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, 18, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(59, 130, 246, 0.3)';
        ctx.stroke();
      }
    });

    requestAnimationFrame(draw);
  }, [dots, path, isDrawing, currentMouse]);

  useEffect(() => {
    const raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [draw]);

  const handleStart = (e: React.MouseEvent | React.TouchEvent) => {
    setIsDrawing(true);
    handleMove(e);
  };

  const handleMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = ('touches' in e) ? e.touches[0].clientX - rect.left : (e as React.MouseEvent).clientX - rect.left;
    const y = ('touches' in e) ? e.touches[0].clientY - rect.top : (e as React.MouseEvent).clientY - rect.top;
    
    setCurrentMouse({ x, y });

    // Check collision with dots
    dots.forEach(dot => {
      const dist = Math.sqrt(Math.pow(dot.x - x, 2) + Math.pow(dot.y - y, 2));
      if (dist < 30 && !path.includes(dot.id)) {
        setPath(prev => [...prev, dot.id]);
        if (window.navigator.vibrate) window.navigator.vibrate(10);
      }
    });
  };

  const handleEnd = () => {
    if (path.length > 0) {
      onComplete(path);
    }
    setPath([]);
    setIsDrawing(false);
    setCurrentMouse(null);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/90 backdrop-blur-xl"
    >
      <div className="text-center mb-12">
        <h2 className="text-2xl font-bold tracking-tight mb-2">{title}</h2>
        <p className="text-slate-400 text-sm">Mathematically secured access</p>
      </div>

      <div className="relative touch-none">
        <canvas
          ref={canvasRef}
          width={300}
          height={300}
          onMouseDown={handleStart}
          onMouseMove={handleMove}
          onMouseUp={handleEnd}
          onTouchStart={handleStart}
          onTouchMove={handleMove}
          onTouchEnd={handleEnd}
          className="cursor-crosshair bg-slate-900/50 rounded-3xl border border-slate-800 shadow-2xl"
        />
      </div>

      <button 
        onClick={onCancel}
        className="mt-12 px-8 py-3 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors text-sm font-medium"
      >
        Cancel
      </button>
    </motion.div>
  );
};

export default PatternLock;
