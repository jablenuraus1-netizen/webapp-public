import {
  BedDouble,
  Building2,
  CalendarCheck,
  CalendarClock,
  CalendarOff,
  ClipboardList,
  CreditCard,
  HeartPulse,
  LayoutDashboard,
  Moon,
  Plus,
  Receipt,
  Search,
  Sun,
  Users,
  Wallet,
} from 'lucide-react';
import { motion, type Variants } from 'motion/react';
import type { NavTab } from './OverviewModule.tsx';

// Clinical spring configuration for crisp hospital UI feel
const ICON_SPRING = { type: 'spring' as const, stiffness: 500, damping: 28 };

/**
 * 1. Live Hospital Heartbeat Logo
 * Real-time pulsing ECG wave + heartbeat bounce + radar ripple beacon.
 */
export function LiveHospitalHeartbeatLogo({ size = 32 }: { size?: number }) {
  return (
    <div
      className="relative flex items-center justify-center shrink-0 cursor-pointer group"
      style={{ width: size, height: size }}
    >
      {/* Expanding radar wave ring */}
      <motion.span
        animate={{
          scale: [1, 1.6, 2],
          opacity: [0.6, 0.25, 0],
        }}
        transition={{
          duration: 2.2,
          repeat: Infinity,
          ease: 'easeOut',
        }}
        className="absolute inset-0 rounded-xl bg-blue-600/30 dark:bg-blue-400/25 pointer-events-none"
      />

      {/* Second staggered radar ring */}
      <motion.span
        animate={{
          scale: [1, 1.4, 1.8],
          opacity: [0.5, 0.2, 0],
        }}
        transition={{
          duration: 2.2,
          delay: 0.7,
          repeat: Infinity,
          ease: 'easeOut',
        }}
        className="absolute inset-0 rounded-xl bg-blue-500/20 dark:bg-blue-300/15 pointer-events-none"
      />

      {/* Main emblem tile with heartbeat bounce */}
      <motion.div
        animate={{
          scale: [1, 1.06, 0.98, 1.05, 1],
        }}
        transition={{
          duration: 2.4,
          repeat: Infinity,
          times: [0, 0.1, 0.2, 0.3, 1],
          ease: 'easeInOut',
        }}
        whileHover={{ scale: 1.12, rotate: 3 }}
        whileTap={{ scale: 0.94 }}
        className="relative z-10 w-full h-full rounded-xl bg-blue-600 text-white dark:bg-blue-500 flex items-center justify-center shadow-md shadow-blue-500/25"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-4.5 h-4.5 text-white"
        >
          {/* Animated drawing ECG heartbeat path */}
          <motion.path
            d="M2 12h4l2.5-6 4 12 3-8 2.5 5 2-3h4"
            initial={{ pathLength: 0.2, pathOffset: 0 }}
            animate={{
              pathLength: [0.4, 1, 0.4],
              pathOffset: [0, 1, 2],
            }}
            transition={{
              duration: 2.4,
              repeat: Infinity,
              ease: 'linear',
            }}
          />
        </svg>

        {/* Live glowing micro-dot */}
        <motion.span
          animate={{ opacity: [1, 0.3, 1], scale: [1, 1.3, 1] }}
          transition={{ duration: 1.2, repeat: Infinity }}
          className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-emerald-300 shadow-xs ring-1 ring-white"
        />
      </motion.div>
    </div>
  );
}

/**
 * 2. Live Status Radar Beacon
 * Continuous pulsating green beacon showing Dhaka Hospital 24/7 Operations.
 */
export function LiveOperationsBeacon({ text = '24/7 LIVE' }: { text?: string }) {
  return (
    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-[11px] font-semibold tracking-wide">
      <span className="relative flex h-2 w-2">
        <motion.span
          animate={{ scale: [1, 2.4], opacity: [0.8, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
          className="absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"
        />
        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600 dark:bg-emerald-400" />
      </span>
      <span className="font-mono text-[10px] uppercase tracking-wider">{text}</span>
    </div>
  );
}

/**
 * 3. Animated Navigation Icons
 * Each module in the sidebar features distinct, lively micro-animations on hover and when active.
 */
interface AnimatedNavIconProps {
  id: NavTab;
  isActive: boolean;
  className?: string;
}

export function AnimatedNavIcon({ id, isActive, className = 'w-4 h-4' }: AnimatedNavIconProps) {
  // Variants for each icon type
  const getMotionProps = () => {
    switch (id) {
      case 'overview':
        return {
          variants: {
            hover: { scale: 1.15, rotate: 6, transition: ICON_SPRING },
            active: {
              scale: [1, 1.08, 1],
              transition: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
            },
          },
          Icon: LayoutDashboard,
        };
      case 'patients':
        return {
          variants: {
            hover: { y: -2, rotate: -6, scale: 1.15, transition: ICON_SPRING },
            active: { y: [0, -1.5, 0], transition: { duration: 2, repeat: Infinity } },
          },
          Icon: ClipboardList,
        };
      case 'appointments':
        return {
          variants: {
            hover: { rotate: [-10, 10, -5, 5, 0], scale: 1.15, transition: { duration: 0.4 } },
            active: { scale: [1, 1.06, 1], transition: { duration: 2.4, repeat: Infinity } },
          },
          Icon: CalendarCheck,
        };
      case 'beds':
        return {
          variants: {
            hover: { y: -2.5, scale: 1.16, transition: ICON_SPRING },
            active: {
              y: [0, -1.5, 0],
              scale: [1, 1.04, 1],
              transition: { duration: 2.5, repeat: Infinity, ease: 'easeInOut' },
            },
          },
          Icon: BedDouble,
        };
      case 'billing':
        return {
          variants: {
            hover: { rotate: [0, -12, 12, 0], scale: 1.16, transition: { duration: 0.4 } },
            active: { y: [0, -1, 0], transition: { duration: 2.1, repeat: Infinity } },
          },
          Icon: Receipt,
        };
      case 'directory':
        return {
          variants: {
            hover: { scale: 1.18, x: [0, -2, 2, 0], transition: { duration: 0.35 } },
            active: { scale: [1, 1.05, 1], transition: { duration: 2.3, repeat: Infinity } },
          },
          Icon: Users,
        };
      case 'payroll':
        return {
          variants: {
            hover: { y: -2, scale: 1.16, rotate: 5, transition: ICON_SPRING },
            active: { scale: [1, 1.06, 1], transition: { duration: 2.5, repeat: Infinity } },
          },
          Icon: Wallet,
        };
      case 'leave':
        return {
          variants: {
            hover: { x: 3, y: -2, scale: 1.15, transition: ICON_SPRING },
            active: { x: [0, 1.5, 0], transition: { duration: 2.6, repeat: Infinity } },
          },
          Icon: CalendarOff,
        };
      case 'roster':
        return {
          variants: {
            hover: { rotate: 360, transition: { duration: 0.6, ease: 'easeOut' } },
            active: { rotate: [0, 360], transition: { duration: 16, repeat: Infinity, ease: 'linear' } },
          },
          Icon: CalendarClock,
        };
      case 'departments':
        return {
          variants: {
            hover: { scale: 1.15, y: -2, transition: ICON_SPRING },
            active: { scale: [1, 1.05, 1], transition: { duration: 2.2, repeat: Infinity } },
          },
          Icon: Building2,
        };
      default:
        return {
          variants: {
            hover: { scale: 1.15, transition: ICON_SPRING },
            active: { scale: 1 },
          },
          Icon: LayoutDashboard,
        };
    }
  };

  const { variants, Icon } = getMotionProps();

  return (
    <motion.div
      variants={variants as Variants}
      animate={isActive ? 'active' : 'initial'}
      whileHover="hover"
      className="inline-flex items-center justify-center shrink-0"
    >
      <Icon className={className} />
    </motion.div>
  );
}

/**
 * 4. Animated Theme Toggle Icon (Sun / Moon)
 * Rotating sun rays on light mode, rocking moon on dark mode.
 */
export function AnimatedThemeIcon({ isDark }: { isDark: boolean }) {
  if (isDark) {
    return (
      <motion.div
        key="moon-icon"
        initial={{ rotate: -90, scale: 0.6, opacity: 0 }}
        animate={{ rotate: 0, scale: 1, opacity: 1 }}
        exit={{ rotate: 90, scale: 0.6, opacity: 0 }}
        whileHover={{ rotate: [-8, 8, -4, 4, 0], scale: 1.15 }}
        transition={{ duration: 0.3 }}
        className="text-amber-400"
      >
        <Moon className="w-4 h-4 fill-amber-400/20" />
      </motion.div>
    );
  }

  return (
    <motion.div
      key="sun-icon"
      initial={{ rotate: 90, scale: 0.6, opacity: 0 }}
      animate={{ rotate: 0, scale: 1, opacity: 1 }}
      exit={{ rotate: -90, scale: 0.6, opacity: 0 }}
      whileHover={{ rotate: 90, scale: 1.18 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="text-amber-500"
    >
      <Sun className="w-4 h-4" />
    </motion.div>
  );
}

/**
 * 5. Animated Search Lens Icon
 * Wobbles playfully on hover like an active clinical scanner.
 */
export function AnimatedSearchIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <motion.div
      whileHover={{
        rotate: [0, -15, 15, -8, 8, 0],
        scale: 1.18,
        transition: { duration: 0.45 },
      }}
      className="shrink-0"
    >
      <Search className={className} />
    </motion.div>
  );
}

/**
 * 6. Animated Plus Action Icon
 * Spins 90 degrees with an elastic spring on button hover.
 */
export function AnimatedPlusIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <motion.div
      whileHover={{ rotate: 90, scale: 1.15 }}
      whileTap={{ scale: 0.85 }}
      transition={ICON_SPRING}
      className="shrink-0"
    >
      <Plus className={className} />
    </motion.div>
  );
}

/**
 * 7. Animated Overview KPI Badge Icons
 * Gives each top-level dashboard telemetry card an eye-catching animated badge.
 */
interface AnimatedKpiBadgeProps {
  type: 'occupancy' | 'appointments' | 'payroll' | 'billing';
}

export function AnimatedKpiBadge({ type }: AnimatedKpiBadgeProps) {
  if (type === 'occupancy') {
    return (
      <motion.div
        whileHover={{ scale: 1.1, y: -2 }}
        className="w-9 h-9 rounded-xl bg-blue-500/10 dark:bg-blue-500/15 border border-blue-500/25 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0"
      >
        <motion.div
          animate={{
            y: [0, -2, 0],
            scale: [1, 1.05, 1],
          }}
          transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        >
          <BedDouble className="w-5 h-5" />
        </motion.div>
      </motion.div>
    );
  }

  if (type === 'appointments') {
    return (
      <motion.div
        whileHover={{ scale: 1.1, y: -2 }}
        className="w-9 h-9 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0"
      >
        <motion.div
          animate={{
            rotate: [0, -6, 6, 0],
          }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <CalendarCheck className="w-5 h-5" />
        </motion.div>
      </motion.div>
    );
  }

  if (type === 'payroll') {
    return (
      <motion.div
        whileHover={{ scale: 1.1, y: -2 }}
        className="w-9 h-9 rounded-xl bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/25 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0"
      >
        <motion.div
          animate={{
            scale: [1, 1.08, 1],
          }}
          transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
        >
          <Wallet className="w-5 h-5" />
        </motion.div>
      </motion.div>
    );
  }

  // Billing & Claims
  return (
    <motion.div
      whileHover={{ scale: 1.1, y: -2 }}
      className="w-9 h-9 rounded-xl bg-indigo-500/10 dark:bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0"
    >
      <motion.div
        animate={{
          y: [0, -2, 0],
          rotate: [0, -4, 4, 0],
        }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
      >
        <CreditCard className="w-5 h-5" />
      </motion.div>
    </motion.div>
  );
}

/**
 * 8. Live Heartbeat Pulse Indicator (for Critical / Admitted patients)
 */
export function LiveAcuityHeartbeat({ status }: { status: 'Critical' | 'Admitted' | 'Discharged' }) {
  if (status === 'Critical') {
    return (
      <span className="relative inline-flex items-center gap-1.5 text-red-600 dark:text-red-400 font-semibold text-xs">
        <motion.span
          animate={{ scale: [1, 1.35, 1], rotate: [0, -5, 5, 0] }}
          transition={{ duration: 1.1, repeat: Infinity }}
          className="inline-flex"
        >
          <HeartPulse className="w-3.5 h-3.5" />
        </motion.span>
        <span>Critical</span>
      </span>
    );
  }

  return null;
}
