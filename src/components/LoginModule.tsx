import {
  Activity,
  CheckCircle2,
  KeyRound,
  Languages,
  Lock,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  UserCheck,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import type { Employee, StaffCategory } from '../../shared/types.ts';
import { useI18n } from '../lib/i18n.tsx';
import { LiveHospitalHeartbeatLogo } from './AnimatedIcons.tsx';
import { CLINICAL_EASE } from './MotionPrimitives.tsx';
import { StaffAvatar } from './StaffAvatar.tsx';

export interface AuthUser {
  id: string;
  employeeCode: string;
  fullName: string;
  fullNameBn?: string;
  roleTitle: string;
  roleTitleBn?: string;
  departmentId: string;
  departmentName: string;
  departmentNameBn?: string;
  email: string;
  avatarUrl?: string;
  category: StaffCategory;
  authenticatedAt: string;
}

interface LoginModuleProps {
  employees: Employee[];
  isDark: boolean;
  onToggleTheme: () => void;
  onLoginSuccess: (user: AuthUser) => void;
}

export function LoginModule({
  employees,
  isDark,
  onToggleTheme,
  onLoginSuccess,
}: LoginModuleProps) {
  const { lang, setLang, t, pick } = useI18n();
  const [activeTab, setActiveTab] = useState<'quick' | 'manual'>('quick');
  const [selectedStaffId, setSelectedStaffId] = useState<string>('emp_01');
  const [staffCodeInput, setStaffCodeInput] = useState('DSH-1001');
  const [pinInput, setPinInput] = useState('1234');
  const [authenticating, setAuthenticating] = useState(false);
  const [authStage, setAuthStage] = useState<'idle' | 'verifying' | 'granted'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Curated prominent clinical staff members for quick login demo
  const quickStaff = employees.filter((e) =>
    ['emp_01', 'emp_02', 'emp_03', 'emp_04', 'emp_15'].includes(e.id)
  );

  const handleQuickLogin = (emp: Employee) => {
    setSelectedStaffId(emp.id);
    setStaffCodeInput(emp.employeeCode);
    executeLoginSequence(emp);
  };

  const executeLoginSequence = (emp: Employee) => {
    setErrorMsg(null);
    setAuthenticating(true);
    setAuthStage('verifying');

    setTimeout(() => {
      setAuthStage('granted');
      setTimeout(() => {
        const authUser: AuthUser = {
          id: emp.id,
          employeeCode: emp.employeeCode,
          fullName: emp.fullName,
          fullNameBn: emp.fullNameBn,
          roleTitle: emp.roleTitle,
          roleTitleBn: emp.roleTitleBn,
          departmentId: emp.departmentId,
          departmentName: 'Specialized Clinical Services',
          email: emp.email,
          avatarUrl: emp.avatarUrl,
          category: emp.category,
          authenticatedAt: new Date().toISOString(),
        };
        onLoginSuccess(authUser);
      }, 550);
    }, 850);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = staffCodeInput.trim().toLowerCase();
    const emp = employees.find(
      (em) =>
        em.employeeCode.toLowerCase() === query ||
        em.email.toLowerCase() === query ||
        em.fullName.toLowerCase().includes(query)
    );

    if (!emp) {
      setErrorMsg(
        lang === 'bn'
          ? 'কর্মী কোড বা ইমেইল সঠিক নয়। অনুগ্রহ করে আবার চেষ্টা করুন।'
          : 'Invalid Staff ID or Hospital Email. Please check credentials.'
      );
      return;
    }

    if (pinInput.trim() !== '1234' && pinInput.trim().length < 4) {
      setErrorMsg(
        lang === 'bn'
          ? 'নিরাপত্তা পিনটি ৪ সংখ্যার হতে হবে (ডেমো পিন: 1234)'
          : 'Security PIN must be at least 4 digits (Demo PIN: 1234)'
      );
      return;
    }

    executeLoginSequence(emp);
  };

  return (
    <div className="min-h-screen bg-[#F4F4F6] dark:bg-[#09090B] clinical-canvas text-zinc-900 dark:text-zinc-100 flex flex-col justify-between p-4 sm:p-6 md:p-8">
      {/* Top Header Utilities */}
      <header className="flex items-center justify-between max-w-5xl w-full mx-auto">
        <div className="flex items-center gap-3">
          <LiveHospitalHeartbeatLogo size={36} />
          <div>
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-50 leading-tight">
              {t('hospitalBrandFull')}
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono">
              Dhaka, Bangladesh · 24/7 Clinical Network
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Language Switcher */}
          <div className="inline-flex items-center p-0.5 bg-white/90 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xs">
            <Languages className="w-3.5 h-3.5 text-zinc-400 ml-2 mr-1 hidden sm:block" />
            {(['en', 'bn'] as const).map((code) => {
              const active = lang === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                  }`}
                >
                  {code === 'en' ? 'EN' : 'বাংলা'}
                </button>
              );
            })}
          </div>

          {/* Theme Switcher */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Light Mode' : 'Dark Mode'}
            className="p-2 text-zinc-600 dark:text-zinc-300 bg-white/90 dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800 shadow-xs cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-zinc-600" />}
          </button>
        </div>
      </header>

      {/* Main Authentication Card */}
      <main className="max-w-xl w-full mx-auto my-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: CLINICAL_EASE }}
          className="bg-white/95 dark:bg-[#151519]/95 border border-zinc-200/90 dark:border-zinc-800/90 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden"
        >
          {/* Top Decorative Ambient Glow Bar */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-emerald-500 to-indigo-600" />

          <div className="text-center space-y-1.5 mb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 text-blue-700 dark:text-blue-300 text-xs font-medium mb-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>
                {lang === 'bn' ? 'সুরক্ষিত কর্মী পোর্টাল লগইন' : 'Secure Clinical & Workforce Portal'}
              </span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              {lang === 'bn' ? 'কর্মকর্তা অনুমোদন পোর্টাল' : 'Authorized Personnel Login'}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {lang === 'bn'
                ? 'হাসপাতাল তথ্য ব্যবস্থা, কর্মী রেকর্ড ও রোগীর ফাইল অ্যাক্সেস করতে প্রবেশ করুন।'
                : 'Select an authorized hospital staff profile or enter credentials to open terminal.'}
            </p>
          </div>

          {/* Tab Switcher: Quick Staff Select vs Manual Login */}
          <div className="flex p-1 bg-zinc-100 dark:bg-zinc-900 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => setActiveTab('quick')}
              className={`flex-1 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === 'quick'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 shadow-xs font-semibold'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'দ্রুত কর্মী নির্বাচন (ডেমো)' : '1-Click Staff Pass'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('manual')}
              className={`flex-1 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === 'manual'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 shadow-xs font-semibold'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'আইডি ও পিন লগইন' : 'Staff ID & PIN'}</span>
            </button>
          </div>

          {errorMsg && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-3 mb-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300"
            >
              {errorMsg}
            </motion.div>
          )}

          {/* Authenticating Screen Overlay */}
          <AnimatePresence>
            {authenticating && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-30 bg-white/95 dark:bg-[#151519]/95 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center"
              >
                <motion.div
                  animate={{
                    scale: authStage === 'granted' ? [1, 1.2, 1] : [1, 1.1, 1],
                    rotate: authStage === 'granted' ? 0 : [0, 180, 360],
                  }}
                  transition={{
                    scale: { duration: 0.4 },
                    rotate: { duration: 1.5, repeat: Infinity, ease: 'linear' },
                  }}
                  className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-4 ${
                    authStage === 'granted'
                      ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30'
                      : 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
                  }`}
                >
                  {authStage === 'granted' ? (
                    <CheckCircle2 className="w-8 h-8" />
                  ) : (
                    <Activity className="w-7 h-7" />
                  )}
                </motion.div>

                <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">
                  {authStage === 'granted'
                    ? lang === 'bn'
                      ? 'অনুমোদন সফল হয়েছে!'
                      : 'Access Verified & Granted'
                    : lang === 'bn'
                      ? 'বায়োমেট্রিক ও কর্মী সনদ যাচাই হচ্ছে...'
                      : 'Verifying Clinical Credentials...'}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 font-mono">
                  {lang === 'bn'
                    ? 'ঢাকা স্পেশালাইজড হাসপাতাল সার্ভারে সেশন যুক্ত হচ্ছে...'
                    : 'Initializing Dhaka Hospital Clinical Workspace...'}
                </p>

                {/* Loading indicator bar */}
                <div className="w-48 h-1.5 bg-zinc-100 dark:bg-zinc-800 rounded-full mt-4 overflow-hidden">
                  <motion.div
                    initial={{ x: '-100%' }}
                    animate={{ x: authStage === 'granted' ? '0%' : '100%' }}
                    transition={{ duration: 0.8, repeat: authStage === 'granted' ? 0 : Infinity }}
                    className="h-full w-full bg-blue-600"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Quick Staff Select List */}
          {activeTab === 'quick' && (
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              <p className="text-[11px] font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-2">
                {lang === 'bn'
                  ? 'একটি কর্মী একাউন্ট নির্বাচন করুন (সরাসরি প্রবেশ)'
                  : 'Select an authorized staff member (Instant Sign-in)'}
              </p>
              {quickStaff.map((emp) => {
                const isSelected = selectedStaffId === emp.id;
                return (
                  <motion.button
                    key={emp.id}
                    type="button"
                    whileHover={{ scale: 1.01, x: 2 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleQuickLogin(emp)}
                    className={`w-full text-left p-3 rounded-2xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30 dark:border-blue-500 ring-2 ring-blue-500/20'
                        : 'border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 hover:border-zinc-300 dark:hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <StaffAvatar
                        fullName={pick(emp.fullName, emp.fullNameBn)}
                        avatarUrl={emp.avatarUrl}
                        size="md"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                          {pick(emp.fullName, emp.fullNameBn)}
                        </p>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                          {pick(emp.roleTitle, emp.roleTitleBn)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-mono text-[11px] text-blue-600 dark:text-blue-400 font-medium px-2 py-0.5 rounded-lg bg-blue-100/70 dark:bg-blue-900/40">
                        {emp.employeeCode}
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          )}

          {/* Manual Sign-In Form */}
          {activeTab === 'manual' && (
            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  {lang === 'bn' ? 'কর্মী আইডি বা অফিসিয়াল ইমেইল' : 'Staff Employee ID or Work Email'}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={staffCodeInput}
                    onChange={(e) => setStaffCodeInput(e.target.value)}
                    placeholder="e.g. DSH-1001 or f.rahman@dhakaspecialized.bd"
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:border-blue-500"
                  />
                </div>
                <p className="text-[11px] text-zinc-400 mt-1">
                  Demo hint: <span className="font-mono">DSH-1001</span> (Cardiology) or{' '}
                  <span className="font-mono">DSH-1074</span> (HR & Payroll)
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                  {lang === 'bn' ? 'নিরাপত্তা পাসকোড / পিন' : 'Security Passcode / PIN'}
                </label>
                <div className="relative">
                  <input
                    type="password"
                    required
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="••••"
                    className="w-full px-3.5 py-2.5 text-sm font-mono tracking-widest bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:border-blue-500"
                  />
                </div>
                <p className="text-[11px] text-zinc-400 mt-1">
                  Default demo PIN: <span className="font-mono">1234</span>
                </p>
              </div>

              <motion.button
                type="submit"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-blue-600 rounded-xl hover:bg-blue-500 shadow-md shadow-blue-500/20 cursor-pointer flex items-center justify-center gap-2 mt-2"
              >
                <Lock className="w-4 h-4" />
                <span>
                  {lang === 'bn' ? 'টার্মিনালে প্রবেশ করুন' : 'Unlock Clinical Terminal'}
                </span>
              </motion.button>
            </form>
          )}

          {/* Footer note */}
          <div className="mt-6 pt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-[11px] text-zinc-400">
            <span className="flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-500" />
              <span>Dhaka Healthnet Encrypted</span>
            </span>
            <span className="font-mono">BMDC & BNMC Compliant</span>
          </div>
        </motion.div>
      </main>

      {/* Hospital Footer */}
      <footer className="text-center text-xs text-zinc-400 dark:text-zinc-500 py-2">
        <p>© 2026 Dhaka Specialized Hospital Limited. All rights reserved.</p>
      </footer>
    </div>
  );
}
