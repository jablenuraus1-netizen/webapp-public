import {
  ArrowRight,
  BedDouble,
  ClipboardList,
  Languages,
  LayoutDashboard,
  Moon,
  Plus,
  Search,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Employee, HospitalBed, Patient } from '../../shared/types.ts';
import { useI18n, type TranslationKey } from '../lib/i18n.tsx';
import { AnimatedModal, SPRING_SNAPPY } from './MotionPrimitives.tsx';
import type { NavTab } from './OverviewModule.tsx';

interface CommandItem {
  id: string;
  group: string;
  title: string;
  subtitle?: string;
  code?: string;
  icon: typeof Search;
  onSelect: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  navItems: { id: NavTab; labelKey: TranslationKey; icon: typeof LayoutDashboard }[];
  patients: Patient[];
  employees: Employee[];
  beds: HospitalBed[];
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigate: (tab: NavTab) => void;
  onSelectEmployee: (emp: Employee) => void;
  onQuickAction: (action: 'admit' | 'bed' | 'payroll') => void;
}

export function CommandPalette({
  open,
  onClose,
  navItems,
  patients,
  employees,
  beds,
  isDark,
  onToggleTheme,
  onNavigate,
  onSelectEmployee,
  onQuickAction,
}: CommandPaletteProps) {
  const { t, pick, digits, toggleLang, patientStatus, bedStatus } = useI18n();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const q = query.trim().toLowerCase();
    const list: CommandItem[] = [];

    const actions: CommandItem[] = [
      {
        id: 'act-admit',
        group: t('commandGroupActions'),
        title: t('actionAdmitPatient'),
        icon: Plus,
        onSelect: () => {
          onQuickAction('admit');
          onClose();
        },
      },
      {
        id: 'act-bed',
        group: t('commandGroupActions'),
        title: t('actionAddBed'),
        icon: BedDouble,
        onSelect: () => {
          onQuickAction('bed');
          onClose();
        },
      },
      {
        id: 'act-payroll',
        group: t('commandGroupActions'),
        title: t('actionNewPayroll'),
        icon: Plus,
        onSelect: () => {
          onQuickAction('payroll');
          onClose();
        },
      },
      {
        id: 'act-theme',
        group: t('commandGroupActions'),
        title: t('commandToggleTheme'),
        icon: isDark ? Sun : Moon,
        onSelect: () => {
          onToggleTheme();
          onClose();
        },
      },
      {
        id: 'act-lang',
        group: t('commandGroupActions'),
        title: t('commandToggleLang'),
        icon: Languages,
        onSelect: () => {
          toggleLang();
          onClose();
        },
      },
    ];

    const modules: CommandItem[] = navItems.map((m) => ({
      id: `mod-${m.id}`,
      group: t('commandGroupModules'),
      title: t(m.labelKey),
      icon: m.icon,
      onSelect: () => {
        onNavigate(m.id);
        onClose();
      },
    }));

    const patientItems: CommandItem[] = patients.map((p) => ({
      id: `pat-${p.id}`,
      group: t('commandGroupPatients'),
      title: pick(p.fullName, p.fullNameBn),
      subtitle: `${pick(p.primaryDiagnosis, p.primaryDiagnosisBn)} · ${patientStatus(p.status)}`,
      code: p.mrn,
      icon: ClipboardList,
      onSelect: () => {
        onNavigate('patients');
        onClose();
      },
    }));

    const staffItems: CommandItem[] = employees.map((e) => ({
      id: `emp-${e.id}`,
      group: t('commandGroupStaff'),
      title: pick(e.fullName, e.fullNameBn),
      subtitle: pick(e.roleTitle, e.roleTitleBn),
      code: digits(e.employeeCode),
      icon: Users,
      onSelect: () => {
        onSelectEmployee(e);
        onClose();
      },
    }));

    const bedItems: CommandItem[] = beds.map((b) => ({
      id: `bed-${b.id}`,
      group: t('commandGroupBeds'),
      title: `${b.bedCode} · ${pick(b.wardName, b.wardNameBn)}`,
      subtitle: bedStatus(b.status),
      icon: BedDouble,
      onSelect: () => {
        onNavigate('beds');
        onClose();
      },
    }));

    const allCandidates = [...modules, ...patientItems, ...staffItems, ...bedItems, ...actions];
    if (!q) {
      return [...actions.slice(0, 3), ...modules.slice(0, 5), ...patientItems.slice(0, 3)];
    }

    for (const item of allCandidates) {
      const hay = `${item.title} ${item.subtitle ?? ''} ${item.code ?? ''} ${item.group}`.toLowerCase();
      if (hay.includes(q)) {
        list.push(item);
      }
      if (list.length >= 14) break;
    }
    return list;
  }, [
    query,
    navItems,
    patients,
    employees,
    beds,
    isDark,
    t,
    pick,
    digits,
    patientStatus,
    bedStatus,
    onToggleTheme,
    toggleLang,
    onNavigate,
    onSelectEmployee,
    onQuickAction,
    onClose,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (items.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % items.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      items[activeIndex]?.onSelect();
    }
  };

  return (
    <AnimatedModal open={open} onClose={onClose} maxWidthClass="max-w-xl">
      <div className="flex items-center gap-3 px-4 py-3.5 border-b border-zinc-200 dark:border-zinc-800">
        <Search className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t('commandSearchPlaceholder')}
          className="flex-1 bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none"
        />
        <button
          type="button"
          onClick={onClose}
          aria-label={t('close')}
          className="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-lg cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="max-h-96 overflow-y-auto p-2 space-y-1">
        {items.length === 0 ? (
          <div className="py-10 text-center text-xs text-zinc-500 dark:text-zinc-400">
            {t('commandNoResults')}
          </div>
        ) : (
          items.map((item, idx) => {
            const Icon = item.icon;
            const active = idx === activeIndex;
            const prevGroup = idx > 0 ? items[idx - 1].group : null;
            const showGroupHeading = item.group !== prevGroup;

            return (
              <div key={item.id}>
                {showGroupHeading && (
                  <p className="px-3 pt-2 pb-1 text-[11px] font-semibold text-zinc-400 dark:text-zinc-500">
                    {item.group}
                  </p>
                )}
                <button
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={item.onSelect}
                  className={`relative w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                    active
                      ? 'text-zinc-900 dark:text-zinc-50'
                      : 'text-zinc-700 dark:text-zinc-300'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="cmd-active-bg"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 bg-blue-500/10 dark:bg-blue-500/15 border border-blue-500/20 rounded-xl"
                      aria-hidden="true"
                    />
                  )}
                  <div className="relative z-10 flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-blue-600 dark:text-blue-400' : 'text-zinc-400'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{item.title}</p>
                      {item.subtitle && (
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                          {item.subtitle}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="relative z-10 flex items-center gap-2 shrink-0">
                    {item.code && (
                      <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                        {item.code}
                      </span>
                    )}
                    <ArrowRight
                      className={`w-3.5 h-3.5 transition-opacity ${
                        active ? 'opacity-100 text-blue-600 dark:text-blue-400' : 'opacity-0'
                      }`}
                    />
                  </div>
                </button>
              </div>
            );
          })
        )}
      </div>
    </AnimatedModal>
  );
}
