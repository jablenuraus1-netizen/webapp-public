import { motion, useMotionValue, useSpring } from 'motion/react';
import { useEffect, useState } from 'react';

/**
 * DancingMouseEffect:
 * A responsive, fluid cursor companion that dances wherever the mouse goes.
 * Features:
 * - Fluid spring-tracked cursor follower
 * - Orbiting dancing micro-particles that sway and spin
 * - Interactive reactive dancing pulse on clickable element hover (buttons, cards, tabs)
 * - Click burst / splash ripple
 * - Pointer-events-none so it never interferes with any clicks or inputs
 */
export function DancingMouseEffect() {
  const [visible, setVisible] = useState(false);
  const [isHoveringClickable, setIsHoveringClickable] = useState(false);
  const [isClicking, setIsClicking] = useState(false);
  const [particles, setParticles] = useState<
    { id: number; x: number; y: number; color: string; size: number }[]
  >([]);

  // Raw mouse coordinates
  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  // Smooth spring physics for fluid dancing trail
  const springX = useSpring(mouseX, { stiffness: 420, damping: 28, mass: 0.5 });
  const springY = useSpring(mouseY, { stiffness: 420, damping: 28, mass: 0.5 });

  // Secondary spring for floating tail
  const trailX = useSpring(mouseX, { stiffness: 220, damping: 24, mass: 0.8 });
  const trailY = useSpring(mouseY, { stiffness: 220, damping: 24, mass: 0.8 });

  useEffect(() => {
    let lastTime = 0;
    const colors = ['#2563eb', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'];

    const handleMouseMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      if (!visible) setVisible(true);

      // Check if hovering clickable element
      const target = e.target as HTMLElement | null;
      if (target) {
        const isClickable = Boolean(
          target.closest('button, a, input, select, textarea, [role="button"], tr, .cursor-pointer')
        );
        setIsHoveringClickable(isClickable);
      }

      // Spawn dancing micro-particles on movement throttled
      const now = performance.now();
      if (now - lastTime > 65) {
        lastTime = now;
        const newParticle = {
          id: now + Math.random(),
          x: e.clientX,
          y: e.clientY,
          color: colors[Math.floor(Math.random() * colors.length)],
          size: Math.random() * 5 + 3,
        };

        setParticles((prev) => [...prev.slice(-10), newParticle]);
      }
    };

    const handleMouseDown = () => setIsClicking(true);
    const handleMouseUp = () => setIsClicking(false);
    const handleMouseLeave = () => setVisible(false);
    const handleMouseEnter = () => setVisible(true);

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('mouseenter', handleMouseEnter);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('mouseenter', handleMouseEnter);
    };
  }, [mouseX, mouseY, visible]);

  // Clean up decayed particles periodically
  useEffect(() => {
    if (particles.length === 0) return;
    const timer = setTimeout(() => {
      setParticles((prev) => prev.slice(1));
    }, 450);
    return () => clearTimeout(timer);
  }, [particles]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[9999] overflow-hidden no-print hidden sm:block"
    >
      {/* Dancing Trail Particles */}
      {particles.map((p) => (
        <motion.span
          key={p.id}
          initial={{ opacity: 0.85, scale: 1, x: p.x, y: p.y }}
          animate={{
            opacity: 0,
            scale: 0.2,
            y: p.y + (Math.random() * 24 - 12),
            x: p.x + (Math.random() * 24 - 12),
          }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          style={{
            position: 'absolute',
            width: p.size,
            height: p.size,
            borderRadius: '50%',
            backgroundColor: p.color,
            boxShadow: `0 0 8px ${p.color}`,
          }}
        />
      ))}

      {/* Trailing secondary dancing aura */}
      <motion.div
        style={{
          x: trailX,
          y: trailY,
          translateX: '-50%',
          translateY: '-50%',
        }}
        animate={{
          scale: isHoveringClickable ? [1.2, 1.6, 1.2] : [0.9, 1.1, 0.9],
          rotate: [0, 180, 360],
        }}
        transition={{
          scale: { duration: 2, repeat: Infinity, ease: 'easeInOut' },
          rotate: { duration: 6, repeat: Infinity, ease: 'linear' },
        }}
        className="w-8 h-8 rounded-full border border-blue-500/35 bg-blue-500/10 dark:bg-blue-400/15 backdrop-blur-[0.5px] pointer-events-none"
      />

      {/* Main Dancing Lead Orb with micro-bouncing animation */}
      <motion.div
        style={{
          x: springX,
          y: springY,
          translateX: '-50%',
          translateY: '-50%',
        }}
        animate={{
          scale: isClicking ? 0.75 : isHoveringClickable ? 1.45 : 1,
          rotate: isHoveringClickable ? [0, -18, 18, 0] : [0, 6, -6, 0],
        }}
        transition={{
          scale: { type: 'spring', stiffness: 500, damping: 20 },
          rotate: { duration: isHoveringClickable ? 0.6 : 1.8, repeat: Infinity },
        }}
        className="relative flex items-center justify-center w-5 h-5 rounded-full pointer-events-none"
      >
        {/* Core glowing dot */}
        <span
          className={`w-2.5 h-2.5 rounded-full shadow-md transition-colors duration-200 ${
            isHoveringClickable
              ? 'bg-amber-400 shadow-amber-400/50 ring-2 ring-white/80'
              : 'bg-blue-600 dark:bg-blue-400 shadow-blue-500/60 ring-2 ring-white dark:ring-zinc-900'
          }`}
        />

        {/* Dancing Orbiting Mini Satellite */}
        <motion.span
          animate={{
            rotate: [0, 360],
          }}
          transition={{
            duration: isHoveringClickable ? 1.2 : 2.4,
            repeat: Infinity,
            ease: 'linear',
          }}
          className="absolute inset-0 flex items-start justify-center"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-xs -mt-1" />
        </motion.span>
      </motion.div>
    </div>
  );
}
