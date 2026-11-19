import React, { useRef, useState, useEffect } from 'react';
import { AppSettings, UserProfile, SecurityConfig, Goal, Habit, TodoItem } from '../types';
import { storage } from '../utils/storage';
import { sound, triggerHaptic } from '../utils/sound';
import { downloadCalendarICS } from '../utils/calendarExport';
import { downloadHabitsCSV, downloadGoalsCSV, downloadMarkdownSummary } from '../utils/dataExport';
import { generateRandomGamerTag, cleanGamerTag } from '../utils/gamerNames';
import { APP_VERSION, APP_BUILD, APP_EDITION, RELEASE_HIGHLIGHTS } from '../utils/version';
import {
  ArrowLeft,
  Moon,
  Sun,
  Volume2,
  VolumeX,
  Smartphone,
  Download,
  Upload,
  RotateCcw,
  Check,
  Palette,
  Sliders,
  Database,
  Info,
  Lock,
  KeyRound,
  User,
  Calendar,
  ShieldCheck,
  AlertCircle,
  Zap,
  Sparkles,
  Copy,
  CheckCheck,
  FileSpreadsheet,
  FileText,
  Dices,
  Bell,
  Clock,
  Flame,
  Shield,
} from 'lucide-react';
import { notificationManager } from '../utils/notifications';

interface SettingsScreenProps {
  settings: AppSettings;
  onUpdateSettings: (updates: Partial<AppSettings>) => void;
  onBack: () => void;
  onResetAllData: () => void;
  totalGoalsCount: number;
  profile: UserProfile;
  onUpdateProfile: (updates: Partial<UserProfile>) => void;
  security: SecurityConfig;
  onUpdateSecurity: (updates: Partial<SecurityConfig>) => void;
  onReplayTour: () => void;
  onLockNow: () => void;
  onRestoreBackup?: (backupData: {
    goals: Goal[];
    habits: Habit[];
    todos?: TodoItem[];
    profile: UserProfile;
    settings: AppSettings;
    security: SecurityConfig;
  }) => void;
  onResetDailyHabits?: () => void;
  onOpenCalendar?: () => void;
  habits?: Habit[];
  goals?: Goal[];
  isReverseZone?: boolean;
  onToggleReverseZone?: (active: boolean) => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  onUpdateSettings,
  onBack,
  onResetAllData,
  totalGoalsCount,
  profile,
  onUpdateProfile,
  security,
  onUpdateSecurity,
  onReplayTour,
  onLockNow,
  onRestoreBackup,
  onResetDailyHabits,
  onOpenCalendar,
  habits = [],
  goals = [],
  isReverseZone,
  onToggleReverseZone,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [backupSuccessMsg, setBackupSuccessMsg] = useState<string | null>(null);
  const [backupErrorMsg, setBackupErrorMsg] = useState<string | null>(null);

  // Profile Edit Modal State
  const [isEditingProfile, setIsEditingProfile] = useState<boolean>(false);
  const [editName, setEditName] = useState<string>(profile.name);
  const [editAge, setEditAge] = useState<string>(profile.age ? String(profile.age) : '');
  const [profileSaveSuccess, setProfileSaveSuccess] = useState<boolean>(false);

  // Feature 7: Calendar .ics Export Handler
  const handleCalendarExport = () => {
    try {
      downloadCalendarICS(habits, goals);
      sound.playSuccessChime();
      triggerHaptic('success');
      setBackupSuccessMsg(`Calendar schedule (.ics) exported! (${habits.length} habits, ${goals.length} goals)`);
      setBackupErrorMsg(null);
      setTimeout(() => setBackupSuccessMsg(null), 4000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setBackupErrorMsg(`Calendar export error: ${msg}`);
      setTimeout(() => setBackupErrorMsg(null), 4000);
    }
  };

  // Feature 8: Full Data Export Handlers
  const handleHabitsCSVExport = () => {
    try {
      downloadHabitsCSV(habits);
      sound.playSuccessChime();
      triggerHaptic('success');
      setBackupSuccessMsg(`Habits CSV exported successfully! (${habits.length} records)`);
      setBackupErrorMsg(null);
      setTimeout(() => setBackupSuccessMsg(null), 4000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setBackupErrorMsg(`Habits CSV export error: ${msg}`);
      setTimeout(() => setBackupErrorMsg(null), 4000);
    }
  };

  const handleGoalsCSVExport = () => {
    try {
      downloadGoalsCSV(goals);
      sound.playSuccessChime();
      triggerHaptic('success');
      setBackupSuccessMsg(`Goals CSV exported successfully! (${goals.length} records)`);
      setBackupErrorMsg(null);
      setTimeout(() => setBackupSuccessMsg(null), 4000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setBackupErrorMsg(`Goals CSV export error: ${msg}`);
      setTimeout(() => setBackupErrorMsg(null), 4000);
    }
  };

  const handleMarkdownExport = () => {
    try {
      downloadMarkdownSummary(habits, goals, profile);
      sound.playSuccessChime();
      triggerHaptic('success');
      setBackupSuccessMsg('Markdown summary report (.md) downloaded! Compatible with Notion & Obsidian.');
      setBackupErrorMsg(null);
      setTimeout(() => setBackupSuccessMsg(null), 4000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setBackupErrorMsg(`Markdown export error: ${msg}`);
      setTimeout(() => setBackupErrorMsg(null), 4000);
    }
  };

  // Change PIN Modal State
  const [isChangingPin, setIsChangingPin] = useState<boolean>(false);
  const [newPin, setNewPin] = useState<string>('');
  const [confirmPin, setConfirmPin] = useState<string>('');
  const [pinChangeError, setPinChangeError] = useState<string | null>(null);
  const [pinChangeSuccess, setPinChangeSuccess] = useState<boolean>(false);

  // Smooth JSON Backup Export
  const handleExport = () => {
    try {
      const dataStr = storage.exportFullBackup();
      const blob = new Blob([dataStr], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `orbitgoals_backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      sound.playSuccessChime();
      triggerHaptic('success');
      setBackupSuccessMsg('Backup JSON exported and downloaded successfully!');
      setBackupErrorMsg(null);
      setTimeout(() => setBackupSuccessMsg(null), 3500);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setBackupErrorMsg(`Export error: ${msg}`);
      setTimeout(() => setBackupErrorMsg(null), 4000);
    }
  };

  // Copy JSON Backup to Clipboard
  const handleCopyBackup = () => {
    try {
      const dataStr = storage.exportFullBackup();
      navigator.clipboard?.writeText(dataStr);
      sound.playSuccessChime();
      triggerHaptic('success');
      setBackupSuccessMsg('Backup JSON copied to clipboard!');
      setBackupErrorMsg(null);
      setTimeout(() => setBackupSuccessMsg(null), 3000);
    } catch {
      setBackupErrorMsg('Could not copy to clipboard.');
      setTimeout(() => setBackupErrorMsg(null), 3000);
    }
  };

  // Smooth JSON Backup Import (Deep validation, zero reload freeze)
  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input value so same file can be selected again if needed
    e.target.value = '';

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const result = storage.importFullBackup(content);

      if (result.success && result.data) {
        sound.playSuccessChime();
        triggerHaptic('success');

        // Immediately update React state smoothly without requiring hard reload
        if (onRestoreBackup) {
          onRestoreBackup(result.data);
        }

        setBackupSuccessMsg(
          `Backup restored smoothly! Restored ${result.counts?.goals || 0} Goals & ${
            result.counts?.habits || 0
          } Habits.`
        );
        setBackupErrorMsg(null);
        setTimeout(() => setBackupSuccessMsg(null), 5000);
      } else {
        sound.playErrorTone();
        triggerHaptic('medium');
        setBackupErrorMsg(result.error || 'Invalid backup file format. Please use a valid OrbitGoals JSON.');
        setTimeout(() => setBackupErrorMsg(null), 5000);
      }
    };

    reader.onerror = () => {
      setBackupErrorMsg('Failed to read the selected file.');
      setTimeout(() => setBackupErrorMsg(null), 4000);
    };

    reader.readAsText(file);
  };

  const handleThemeChange = (newTheme: 'dark' | 'light' | 'system') => {
    onUpdateSettings({ theme: newTheme });
    sound.playPop();
    triggerHaptic('light');
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = cleanGamerTag(editName) || generateRandomGamerTag();
    const cleanAge = parseInt(editAge, 10);

    onUpdateProfile({
      name: cleanName,
      age: isNaN(cleanAge) ? null : cleanAge,
    });

    sound.playSuccessChime();
    triggerHaptic('success');
    setProfileSaveSuccess(true);
    setTimeout(() => {
      setProfileSaveSuccess(false);
      setIsEditingProfile(false);
    }, 800);
  };

  const handleSavePin = (e: React.FormEvent) => {
    e.preventDefault();
    setPinChangeError(null);

    if (newPin.length !== 4 || !/^\d{4}$/.test(newPin)) {
      setPinChangeError('PIN must be exactly 4 numeric digits.');
      sound.playErrorTone();
      triggerHaptic('medium');
      return;
    }

    if (newPin !== confirmPin) {
      setPinChangeError('Passcodes do not match.');
      sound.playErrorTone();
      triggerHaptic('medium');
      return;
    }

    onUpdateSecurity({ pin: newPin });
    sound.playSuccessChime();
    triggerHaptic('success');
    setPinChangeSuccess(true);
    setTimeout(() => {
      setPinChangeSuccess(false);
      setIsChangingPin(false);
      setNewPin('');
      setConfirmPin('');
    }, 1000);
  };

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-surface text-on-surface animate-noir-enter">
      {/* Settings Top Header with Back Button - Space Upwards */}
      <header
        style={{ marginTop: '32px', marginLeft: '0px' }}
        className="sticky top-0 z-40 bg-surface/95 backdrop-blur-md border-b border-outline-variant/30 px-4 mt-8 pt-6 pb-3 shrink-0 flex items-center justify-between gap-3"
      >
        <button
          onClick={onBack}
          className="flex items-center gap-2 py-2 px-3 rounded-2xl bg-surface-container text-on-surface hover:bg-surface-container-high active:scale-95 transition-all cursor-pointer font-bold text-sm min-h-[44px] border border-outline-variant/30"
        >
          <ArrowLeft className="w-5 h-5 text-on-surface stroke-[2.5]" />
          <span>Back</span>
        </button>

        <h1 className="text-lg font-black text-on-surface tracking-tight">
          Settings
        </h1>

        <span className="text-[10px] font-mono font-black text-on-surface-variant px-2 py-1 rounded-lg bg-surface-container border border-outline-variant/30">
          v{APP_VERSION}
        </span>
      </header>

      {/* Main Settings Scrollable Body */}
      <div className="flex-1 px-4 pt-3 pb-10 space-y-4 overflow-y-auto">
        {backupSuccessMsg && (
          <div className="p-3.5 rounded-2xl bg-primary text-on-primary text-xs font-bold flex items-center gap-2 shadow-sm animate-in fade-in">
            <Check className="w-4 h-4 shrink-0 stroke-[3]" />
            <span>{backupSuccessMsg}</span>
          </div>
        )}

        {backupErrorMsg && (
          <div className="p-3.5 rounded-2xl bg-surface-container-high border-2 border-on-surface text-on-surface text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 stroke-[2.5]" />
            <span>{backupErrorMsg}</span>
          </div>
        )}

        {/* 1. Profile Details Card (Name and Age) - No Avatar */}
        <div className="bg-surface-container-low border border-outline-variant/30 rounded-3xl p-4.5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-primary uppercase tracking-wider">
              <User className="w-4 h-4" />
              <span>User Profile</span>
            </div>
            <button
              onClick={() => {
                setEditName(profile.name);
                setEditAge(profile.age ? String(profile.age) : '');
                setIsEditingProfile(true);
              }}
              className="text-xs font-bold text-primary hover:underline cursor-pointer"
            >
              Edit Details
            </button>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-2xl bg-surface border border-outline-variant/20">
            <div className="w-11 h-11 rounded-2xl bg-primary/15 border border-primary/25 flex items-center justify-center text-primary font-black text-lg shrink-0">
              {profile.name ? profile.name.trim().charAt(0).toUpperCase() : 'G'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black text-on-surface truncate">
                  {profile.name || 'Guest User'}
                </h3>
                {(!profile.name || profile.name.toLowerCase().includes('guest')) && (
                  <span className="px-1.5 py-0.5 rounded-md bg-primary/10 text-primary text-[10px] font-bold">
                    Guest Mode
                  </span>
                )}
              </div>
              <p className="text-xs text-on-surface-variant font-medium">
                {profile.age ? `Age: ${profile.age} years old` : 'Age not specified'}
              </p>
            </div>
          </div>
        </div>

        {/* 1b. Instant Guest Access Card (No Signup/Login Required) */}
        <div className="bg-surface-container-low border border-outline-variant/30 rounded-3xl p-4.5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-primary uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>Instant Guest Access</span>
            </div>
            <span className="text-[10px] font-mono font-black uppercase tracking-wider text-on-surface">
              Active
            </span>
          </div>

          <p className="text-xs text-on-surface-variant leading-relaxed">
            No login, signup, or email is ever required. OrbitGoals runs 100% locally and privately on your device.
          </p>

          <button
            onClick={() => {
              const gamerTag = generateRandomGamerTag();
              onUpdateProfile({ name: gamerTag, age: 24, title: 'Goal Pioneer' });
              onUpdateSecurity({ enabled: false });
              sound.playSuccessChime();
              triggerHaptic('success');
              setBackupSuccessMsg(`Generated unique gamer tag: ${gamerTag}!`);
              setTimeout(() => setBackupSuccessMsg(null), 3000);
            }}
            className="w-full py-2.5 px-3 rounded-2xl bg-surface border border-outline-variant/30 hover:bg-surface-container text-primary font-bold text-xs flex items-center justify-center gap-2 active:scale-98 transition-all cursor-pointer"
          >
            <Dices className="w-4 h-4" />
            <span>Generate New Gamer Tag (No Signup / No Login)</span>
          </button>
        </div>

        {/* 2. Security & App Lock (Passcode & Auto-Lock Timer) */}
        <div className="bg-surface-container-low border border-outline-variant/30 rounded-3xl p-4.5 space-y-3.5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-primary uppercase tracking-wider">
              <Lock className="w-4 h-4" />
              <span>Security & App Lock</span>
            </div>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
              security.enabled
                ? 'bg-primary/10 text-primary border border-primary/20'
                : 'bg-surface-container text-on-surface-variant'
            }`}>
              {security.enabled ? 'Protected' : 'Disabled'}
            </span>
          </div>

          <div className="space-y-3">
            {/* Lock on opening app toggle */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-surface border border-outline-variant/20">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-surface-container text-primary flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div>
                  <span className="text-sm font-bold text-on-surface block leading-tight">
                    Require App Passcode
                  </span>
                  <span className="text-xs text-on-surface-variant">
                    Require 4-digit passcode to protect habits & goals
                  </span>
                </div>
              </div>

              <input
                type="checkbox"
                checked={security.enabled}
                onChange={(e) => {
                  onUpdateSecurity({ enabled: e.target.checked });
                  sound.playPop();
                  triggerHaptic('light');
                }}
                className="w-5 h-5 rounded text-primary focus:ring-primary cursor-pointer"
              />
            </div>

            {/* Auto-Lock Duration Selection: Immediately or within minutes */}
            {security.enabled && (
              <div className="p-3 rounded-2xl bg-surface border border-outline-variant/20 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-on-surface flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-primary" />
                    <span>Auto-Lock Timeout</span>
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                    {security.autoLockMinutes === 0
                      ? '⚡ Immediately'
                      : security.autoLockMinutes === -1
                      ? 'Manual Only'
                      : `⏱️ Within ${security.autoLockMinutes} min`}
                  </span>
                </div>

                <p className="text-[11px] text-on-surface-variant leading-tight">
                  Choose when to automatically lock the app after switching or leaving:
                </p>

                <div className="grid grid-cols-4 gap-1.5 pt-0.5">
                  {[
                    { minutes: 0, label: 'Immediate' },
                    { minutes: 1, label: '1 min' },
                    { minutes: 5, label: '5 min' },
                    { minutes: 15, label: '15 min' },
                  ].map((opt) => {
                    const isSelected = security.autoLockMinutes === opt.minutes;
                    return (
                      <button
                        key={opt.minutes}
                        type="button"
                        style={opt.minutes === 0 ? { fontSize: '8px' } : undefined}
                        onClick={() => {
                          onUpdateSecurity({ autoLockMinutes: opt.minutes });
                          sound.playPop();
                          triggerHaptic('light');
                        }}
                        className={`py-2 px-1 rounded-xl text-[10px] font-bold transition-all border text-center cursor-pointer ${
                          isSelected
                            ? 'bg-primary text-on-primary border-primary shadow-xs scale-102'
                            : 'bg-surface-container border-outline-variant/30 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Change Passcode & Lock Now Buttons */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={() => {
                  setNewPin('');
                  setConfirmPin('');
                  setPinChangeError(null);
                  setIsChangingPin(true);
                }}
                className="py-2.5 px-3 rounded-2xl bg-surface border border-outline-variant/30 hover:bg-surface-container text-on-surface font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5 text-primary" />
                <span>Change Passcode</span>
              </button>

              <button
                onClick={onLockNow}
                className="py-2.5 px-3 rounded-2xl bg-primary/10 border border-primary/30 hover:bg-primary/20 text-primary font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Lock App Now</span>
              </button>
            </div>
          </div>
        </div>

        {/* 3. Daily Habit Reset (00:00 Midnight) */}
        <div className="bg-surface-container-low border border-outline-variant/30 rounded-3xl p-4.5 space-y-3.5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-on-surface uppercase tracking-wider">
              <RotateCcw className="w-4 h-4 stroke-[2.5]" />
              <span>Daily Habit Reset</span>
            </div>
            <span className="text-[10px] font-mono font-bold text-on-surface-variant">
              Active · 00:00 AM
            </span>
          </div>

          <p className="text-xs text-on-surface-variant leading-relaxed">
            All daily habits automatically reset their check-in progress at 00:00:01 midnight. Your active streaks are preserved, and missed habits are guarded by your Streak Shields ({profile.streakShields ?? 2} available).
          </p>

          <div className="p-3 rounded-2xl bg-surface border border-outline-variant/25 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-on-surface flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-on-surface" />
                <span>Automatic Schedule:</span>
              </span>
              <span style={{ fontSize: '11px' }} className="font-mono font-bold text-on-surface">Everyday at 00:00 AM</span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-on-surface flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-on-surface" />
                <span>Streak Shield Protection:</span>
              </span>
              <span style={{ fontSize: '11px' }} className="font-mono font-bold text-on-surface">
                {profile.streakShields ?? 2} Shields Active
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (onResetDailyHabits) {
                onResetDailyHabits();
              } else {
                storage.resetDailyHabitsProgress();
              }
              sound.playSuccessChime();
              triggerHaptic('success');
              setBackupSuccessMsg('Daily habits progress reset! Ready for fresh check-ins today.');
              setTimeout(() => setBackupSuccessMsg(null), 3500);
            }}
            className="w-full py-2.5 px-3 rounded-2xl bg-surface border border-outline-variant/40 hover:bg-surface-container text-on-surface font-bold text-xs flex items-center justify-center gap-2 active:scale-98 transition-all cursor-pointer shadow-2xs"
          >
            <RotateCcw className="w-4 h-4 stroke-[2.5]" />
            <span>Reset Daily Habits Now (Manual Test/Reset)</span>
          </button>
        </div>


        {/* 4. Appearance & Theme */}
        <div className="bg-surface-container-low border border-outline-variant/30 rounded-3xl p-4.5 space-y-3.5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-primary uppercase tracking-wider">
              <Palette className="w-4 h-4" />
              <span>Appearance & Theme</span>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-surface-container-high text-on-surface border border-outline-variant/30">
              High-Contrast B&W
            </span>
          </div>

          <p className="text-xs text-on-surface-variant leading-relaxed">
            Ultra-sharp contrasting black and white theme with crisp fonts, deep pitch blacks, and clean monochrome shades.
          </p>

          <div className="grid grid-cols-3 gap-2 pt-1">
            {[
              { id: 'light' as const, label: 'Light (B&W)', desc: 'Pure White · Default', icon: Sun },
              { id: 'dark' as const, label: 'Dark (B&W)', desc: 'Pitch Black', icon: Moon },
              { id: 'system' as const, label: 'System', desc: 'Auto Match', icon: Sliders },
            ].map((t) => {
              const Icon = t.icon;
              const isSelected = settings.theme === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => handleThemeChange(t.id)}
                  className={`py-3 px-2 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer min-h-[64px] ${
                    isSelected
                      ? 'border-primary bg-primary text-on-primary font-bold shadow-xs scale-102'
                      : 'border-outline-variant/30 bg-surface text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-xs font-bold leading-tight">{t.label}</span>
                  <span className={`text-[9px] ${isSelected ? 'text-on-primary/70' : 'text-on-surface-variant/80'}`}>
                    {t.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 5. Audio & Haptics Feedback */}
        <div className="bg-surface-container-low border border-outline-variant/30 rounded-3xl p-4.5 space-y-3.5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-primary uppercase tracking-wider">
            <Volume2 className="w-4 h-4" />
            <span>Sound & Feedback</span>
          </div>

          <div className="space-y-2.5">
            {/* Sound Toggle */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-surface border border-outline-variant/20">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-surface-container text-on-surface flex items-center justify-center">
                  {settings.soundEnabled ? <Volume2 className="w-4 h-4 text-primary" /> : <VolumeX className="w-4 h-4 text-on-surface-variant" />}
                </div>
                <div>
                  <span className="text-sm font-bold text-on-surface block leading-tight">Sound Effects</span>
                  <span className="text-xs text-on-surface-variant">Play audio chimes on completion</span>
                </div>
              </div>

              <input
                type="checkbox"
                checked={settings.soundEnabled}
                onChange={(e) => {
                  onUpdateSettings({ soundEnabled: e.target.checked });
                  sound.playPop();
                }}
                className="w-5 h-5 rounded text-primary focus:ring-primary cursor-pointer"
              />
            </div>

            {/* Haptic Vibration Toggle */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-surface border border-outline-variant/20">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-surface-container text-on-surface flex items-center justify-center">
                  <Smartphone className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <span className="text-sm font-bold text-on-surface block leading-tight">Haptic Vibration</span>
                  <span className="text-xs text-on-surface-variant">Tactile click when tapping goals</span>
                </div>
              </div>

              <input
                type="checkbox"
                checked={settings.hapticsEnabled}
                onChange={(e) => {
                  onUpdateSettings({ hapticsEnabled: e.target.checked });
                  triggerHaptic('light');
                }}
                className="w-5 h-5 rounded text-primary focus:ring-primary cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* 6. Push & Alert Notifications Settings */}
        <div className="bg-surface-container-low border border-outline-variant/30 rounded-3xl p-4.5 space-y-3.5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-primary uppercase tracking-wider">
              <Bell className="w-4 h-4" />
              <span>Push & Alert Notifications</span>
            </div>
            <span className="text-[10px] font-mono font-bold text-on-surface-variant">
              {notificationManager.permission === 'granted' ? 'Push Granted' : 'In-App Active'}
            </span>
          </div>

          <p className="text-xs text-on-surface-variant leading-relaxed">
            Customize alert reminders individually per habit or goal, including custom reminder times, repeat days, alert chimes, and browser push notifications.
          </p>

          <div className="p-3 rounded-2xl bg-surface border border-outline-variant/25 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-on-surface flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5 text-on-surface" />
                <span>Web Push Status:</span>
              </span>
              <span className="font-mono font-bold capitalize text-on-surface">
                {notificationManager.hasNativeSupport ? notificationManager.permission : 'In-App Only'}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-on-surface flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-on-surface" />
                <span>Active Reminders Configured:</span>
              </span>
              <span className="font-mono font-bold text-on-surface">
                {habits.filter((h) => h.reminderEnabled).length} Habits · {goals.filter((g) => g.reminderEnabled).length} Goals
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={async () => {
                if (notificationManager.hasNativeSupport) {
                  const granted = await notificationManager.requestPermission();
                  if (granted) {
                    notificationManager.sendNotification(
                      'Push Notifications Granted! 🔔',
                      'OrbitGoals will now alert you at your scheduled habit and goal times.',
                      'reminder'
                    );
                    setBackupSuccessMsg('Push notification permission granted!');
                    setTimeout(() => setBackupSuccessMsg(null), 3500);
                  } else {
                    setBackupErrorMsg('Push notifications were not enabled in your browser settings.');
                    setTimeout(() => setBackupErrorMsg(null), 3500);
                  }
                } else {
                  notificationManager.sendNotification(
                    'In-App Alert Active',
                    'Your browser uses in-app audio-haptic alerts and toasts.',
                    'reminder'
                  );
                }
              }}
              className="py-2.5 px-3 rounded-2xl bg-primary text-on-primary font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer shadow-xs"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>{notificationManager.permission === 'granted' ? 'Push Enabled' : 'Request Push'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                notificationManager.testAlert(
                  'OrbitGoals Alert System',
                  'Test notification popup, sound chime & haptic feedback are working perfectly! 🚀',
                  'chime',
                  'reminder'
                );
                sound.playSuccessChime();
                triggerHaptic('success');
              }}
              className="py-2.5 px-3 rounded-2xl bg-surface border border-outline-variant/30 hover:bg-surface-container text-on-surface font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5 text-primary" />
              <span>Send Test Alert</span>
            </button>
          </div>
        </div>

        {/* 6b. XP Step Rates & Gamification Tuning */}
        <div className="bg-surface-container-low border border-outline-variant/30 rounded-3xl p-4.5 space-y-3.5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-on-surface uppercase tracking-wider">
              <Zap className="w-4 h-4 fill-current" />
              <span>XP Step Rates & Gamification</span>
            </div>
          </div>

          <p className="text-xs text-on-surface-variant leading-relaxed">
            Customize the amount of XP earned per goal step and habit set. Tune progression speed to match your routine.
          </p>

          {/* Goal XP per Step Setting */}
          <div className="p-3 rounded-2xl bg-surface border border-outline-variant/25 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-on-surface flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-on-surface" />
                <span>Goal Step XP Reward</span>
              </span>
              <span className="text-xs font-black font-mono text-on-surface">
                +{settings.goalXpPerStep ?? 15} XP / step
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5 pt-0.5">
              {[10, 15, 25, 50].map((xpVal) => {
                const isSelected = (settings.goalXpPerStep ?? 15) === xpVal;
                return (
                  <button
                    key={xpVal}
                    type="button"
                    onClick={() => {
                      onUpdateSettings({ goalXpPerStep: xpVal });
                      sound.playPop();
                      triggerHaptic('light');
                    }}
                    className={`py-2 px-1 rounded-xl text-xs font-bold transition-all border text-center cursor-pointer ${
                      isSelected
                        ? 'bg-primary text-on-primary border-primary shadow-xs scale-102'
                        : 'bg-surface-container border-outline-variant/30 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                    }`}
                  >
                    +{xpVal} XP
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <span className="text-[11px] text-on-surface-variant font-medium shrink-0">Custom XP:</span>
              <input
                type="number"
                min={1}
                max={500}
                value={settings.goalXpPerStep ?? 15}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!isNaN(val) && val >= 1) {
                    onUpdateSettings({ goalXpPerStep: Math.min(500, val) });
                  }
                }}
                className="w-full py-1.5 px-3 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface font-mono text-xs font-bold focus:outline-none focus:border-primary"
                placeholder="Enter custom XP (1-500)"
              />
            </div>
          </div>

          {/* Habit XP per Set Setting */}
          <div className="p-3 rounded-2xl bg-surface border border-outline-variant/25 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-on-surface flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-on-surface fill-current" />
                <span>Habit Set XP Reward</span>
              </span>
              <span className="text-xs font-black font-mono text-on-surface">
                +{settings.habitXpPerSet ?? 8} XP / set
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5 pt-0.5">
              {[5, 8, 12, 20].map((xpVal) => {
                const isSelected = (settings.habitXpPerSet ?? 8) === xpVal;
                return (
                  <button
                    key={xpVal}
                    type="button"
                    onClick={() => {
                      onUpdateSettings({ habitXpPerSet: xpVal });
                      sound.playPop();
                      triggerHaptic('light');
                    }}
                    className={`py-2 px-1 rounded-xl text-xs font-bold transition-all border text-center cursor-pointer ${
                      isSelected
                        ? 'bg-primary text-on-primary border-primary shadow-xs scale-102'
                        : 'bg-surface-container border-outline-variant/30 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                    }`}
                  >
                    +{xpVal} XP
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <span className="text-[11px] text-on-surface-variant font-medium shrink-0">Custom XP:</span>
              <input
                type="number"
                min={1}
                max={250}
                value={settings.habitXpPerSet ?? 8}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!isNaN(val) && val >= 1) {
                    onUpdateSettings({ habitXpPerSet: Math.min(250, val) });
                  }
                }}
                className="w-full py-1.5 px-3 rounded-xl bg-surface-container border border-outline-variant/30 text-on-surface font-mono text-xs font-bold focus:outline-none focus:border-primary"
                placeholder="Enter custom XP (1-250)"
              />
            </div>
          </div>
        </div>

        {/* 6c. Reverse XP Deletion Mode Setting */}
        {(() => {
          const isReverseActive = typeof isReverseZone === 'boolean' ? isReverseZone : storage.getReverseZoneActive();
          const handleToggleReverse = () => {
            const nextVal = !isReverseActive;
            storage.saveReverseZoneActive(nextVal);
            onUpdateSettings({ reverseZoneActive: nextVal });
            if (onToggleReverseZone) {
              onToggleReverseZone(nextVal);
            }
            sound.playPop();
            triggerHaptic('medium');
          };

          return (
            <div className="bg-surface-container-low border border-outline-variant/30 rounded-3xl p-4.5 space-y-3.5 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-on-surface uppercase tracking-wider">
                  <Flame className="w-4 h-4 fill-current" />
                  <span>Reverse XP Deletion Mode</span>
                </div>
                <span className="text-[10px] font-mono font-bold text-on-surface-variant">
                  {isReverseActive ? 'Active (-XP ON)' : 'OFF (Protected)'}
                </span>
              </div>

              <p className="text-xs text-on-surface-variant leading-relaxed">
                When enabled, uncompleted daily habits deduct XP at the 11:59 PM deadline. Turn this <strong>OFF</strong> to protect your level and prevent any XP from being deleted when habits are missed.
              </p>

              <div className="p-3.5 rounded-2xl bg-surface border border-outline-variant/25 flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-on-surface block leading-tight">
                    Reverse XP Deletion
                  </span>
                  <span className="text-[11px] text-on-surface-variant">
                    {isReverseActive
                      ? 'Penalty Mode ON: Missed habits reduce XP at 11:59 PM'
                      : 'Safe Mode: XP deletion is disabled. Never lose XP from missed habits'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleToggleReverse}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border border-outline-variant/40 transition-colors duration-200 ease-in-out focus:outline-none ${
                    isReverseActive ? 'bg-primary' : 'bg-surface-container-highest'
                  }`}
                  role="switch"
                  aria-checked={isReverseActive}
                  title={isReverseActive ? 'Turn OFF Reverse XP Deletion' : 'Turn ON Reverse XP Deletion'}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full shadow-lg ring-0 transition duration-200 ease-in-out ${
                      isReverseActive ? 'translate-x-5 bg-on-primary' : 'translate-x-0 bg-on-surface'
                    }`}
                  />
                </button>
              </div>

              {/* Quick Preset Buttons */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    if (isReverseActive) {
                      handleToggleReverse();
                    }
                  }}
                  disabled={!isReverseActive}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all border text-center flex items-center justify-center gap-1.5 ${
                    !isReverseActive
                      ? 'bg-primary text-on-primary border-primary cursor-default shadow-xs'
                      : 'bg-surface-container border-outline-variant/30 text-on-surface hover:bg-surface-container-high cursor-pointer active:scale-98'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>Safe Mode (OFF)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!isReverseActive) {
                      handleToggleReverse();
                    }
                  }}
                  disabled={isReverseActive}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all border text-center flex items-center justify-center gap-1.5 ${
                    isReverseActive
                      ? 'bg-primary text-on-primary border-primary cursor-default shadow-xs'
                      : 'bg-surface-container border-outline-variant/30 text-on-surface hover:bg-surface-container-high cursor-pointer active:scale-98'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>Reverse Mode (ON)</span>
                </button>
              </div>
            </div>
          );
        })()}

        {/* 7. Google Calendar & Apple Calendar Sync (.ics Export) */}
        <div className="bg-surface-container-low border border-outline-variant/30 rounded-3xl p-4.5 space-y-3.5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-primary uppercase tracking-wider">
              <Calendar className="w-4 h-4" />
              <span>Google & Apple Calendar Sync</span>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
              RFC 5545 .ics Standard
            </span>
          </div>

          <p className="text-xs text-on-surface-variant leading-relaxed">
            Export your entire daily routine and goal targets into a universal calendar file (.ics). Easily import into Google Calendar, Apple Calendar, Outlook, and mobile calendar apps to keep your routines synced everywhere.
          </p>

          {/* Schedule Summary & Download Action */}
          <div className="p-3.5 rounded-2xl bg-surface border border-outline-variant/20 space-y-3">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-on-surface block leading-tight">
                  Schedule Snapshot (.ics)
                </span>
                <span className="text-[11px] text-on-surface-variant font-mono">
                  {habits.length} recurring habits · {goals.length} target goals
                </span>
              </div>

              <button
                type="button"
                onClick={handleCalendarExport}
                className="py-2 px-3.5 rounded-xl bg-primary text-on-primary font-bold text-xs flex items-center gap-1.5 shadow-xs active:scale-95 transition-all cursor-pointer hover:brightness-105"
                title="Download standard calendar file (.ics)"
              >
                <Download className="w-4 h-4" />
                <span>Download .ics</span>
              </button>
            </div>

            {/* Quick Helper Pills for compatibility */}
            <div className="pt-2 border-t border-outline-variant/20 flex items-center justify-between flex-wrap gap-2 text-[10px] text-on-surface-variant font-medium">
              <span className="flex items-center gap-1">
                <span>🗓️</span> Compatible with Google Calendar, Apple Calendar, Outlook & Android
              </span>
              {onOpenCalendar && (
                <button
                  type="button"
                  onClick={onOpenCalendar}
                  className="text-primary hover:underline font-bold flex items-center gap-1 cursor-pointer"
                >
                  <span>Open Calendar View</span>
                  <span>→</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 8. Full Data Export (CSV Spreadsheets & Markdown Report) */}
        <div className="bg-surface-container-low border border-outline-variant/30 rounded-3xl p-4.5 space-y-3.5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-on-surface uppercase tracking-wider">
              <FileSpreadsheet className="w-4 h-4" />
              <span>Full Data Export</span>
            </div>
            <span className="text-[10px] font-mono font-bold text-on-surface-variant">
              CSV · Markdown
            </span>
          </div>

          <p className="text-xs text-on-surface-variant leading-relaxed">
            Extract your habits, milestones, and daily progress into universal formats for Excel, Google Sheets, Notion, or Obsidian.
          </p>

          <div className="space-y-2">
            {/* Export Habits CSV */}
            <button
              type="button"
              onClick={handleHabitsCSVExport}
              className="w-full p-3.5 rounded-2xl bg-surface border border-outline-variant/30 hover:bg-surface-container flex items-center justify-between active:scale-98 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <FileSpreadsheet className="w-5 h-5 text-on-surface" />
                <div className="text-left">
                  <span className="text-sm font-bold text-on-surface block leading-tight">Export Habits (CSV)</span>
                  <span className="text-xs text-on-surface-variant">Frequencies, streaks, sets, categories ({habits.length} habits)</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-on-surface px-2.5 py-1 rounded-xl bg-surface-container border border-outline-variant/30">.CSV</span>
            </button>

            {/* Export Goals CSV */}
            <button
              type="button"
              onClick={handleGoalsCSVExport}
              className="w-full p-3.5 rounded-2xl bg-surface border border-outline-variant/30 hover:bg-surface-container flex items-center justify-between active:scale-98 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <FileSpreadsheet className="w-5 h-5 text-on-surface" />
                <div className="text-left">
                  <span className="text-sm font-bold text-on-surface block leading-tight">Export Goals (CSV)</span>
                  <span className="text-xs text-on-surface-variant">Targets, current value, completion %, deadlines ({goals.length} goals)</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-on-surface px-2.5 py-1 rounded-xl bg-surface-container border border-outline-variant/30">.CSV</span>
            </button>

            {/* Export Markdown Summary */}
            <button
              type="button"
              onClick={handleMarkdownExport}
              className="w-full p-3.5 rounded-2xl bg-surface border border-outline-variant/30 hover:bg-surface-container flex items-center justify-between active:scale-98 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-on-surface" />
                <div className="text-left">
                  <span className="text-sm font-bold text-on-surface block leading-tight">Export Markdown Report</span>
                  <span className="text-xs text-on-surface-variant">Formatted audit & progress report for Notion, Obsidian & Docs</span>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-on-surface px-2.5 py-1 rounded-xl bg-surface-container border border-outline-variant/30">.MD</span>
            </button>
          </div>
        </div>

        {/* 9. Full JSON Backup & Storage */}
        <div className="bg-surface-container-low border border-outline-variant/30 rounded-3xl p-4.5 space-y-3.5 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-on-surface uppercase tracking-wider">
            <Database className="w-4 h-4" />
            <span>Full JSON Backup & Storage</span>
          </div>

          <div className="space-y-2.5">
            <button
              onClick={handleExport}
              className="w-full p-3.5 rounded-2xl bg-surface border border-outline-variant/30 hover:bg-surface-container flex items-center justify-between active:scale-98 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Download className="w-5 h-5 text-on-surface" />
                <div className="text-left">
                  <span className="text-sm font-bold text-on-surface block leading-tight">Export JSON Backup</span>
                  <span className="text-xs text-on-surface-variant">Download complete backup file (.json)</span>
                </div>
              </div>
              <span className="text-xs font-bold text-on-primary px-2.5 py-1 rounded-xl bg-primary">Download</span>
            </button>

            <button
              onClick={handleCopyBackup}
              className="w-full p-3.5 rounded-2xl bg-surface border border-outline-variant/30 hover:bg-surface-container flex items-center justify-between active:scale-98 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Copy className="w-5 h-5 text-on-surface" />
                <div className="text-left">
                  <span className="text-sm font-bold text-on-surface block leading-tight">Copy Backup JSON</span>
                  <span className="text-xs text-on-surface-variant">Copy full backup text to device clipboard</span>
                </div>
              </div>
              <span className="text-xs font-bold text-on-surface px-2.5 py-1 rounded-xl bg-surface-container border border-outline-variant/30">Copy</span>
            </button>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full p-3.5 rounded-2xl bg-surface border border-outline-variant/30 hover:bg-surface-container flex items-center justify-between active:scale-98 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Upload className="w-5 h-5 text-on-surface" />
                <div className="text-left">
                  <span className="text-sm font-bold text-on-surface block leading-tight">Restore from Backup</span>
                  <span className="text-xs text-on-surface-variant">Import an existing OrbitGoals JSON file</span>
                </div>
              </div>
              <span className="text-xs font-bold text-on-surface px-2.5 py-1 rounded-xl bg-surface-container border border-outline-variant/30">Import</span>
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleImport}
              accept=".json,application/json"
              className="hidden"
            />

            {/* Clear All Goals Data */}
            <button
              onClick={onResetAllData}
              className="w-full p-3.5 rounded-2xl bg-surface border border-on-surface/40 hover:bg-primary hover:text-on-primary text-on-surface flex items-center justify-between active:scale-98 transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <RotateCcw className="w-5 h-5" />
                <div className="text-left">
                  <span className="text-sm font-bold block leading-tight">Reset All Goals</span>
                  <span className="text-xs opacity-75">Clears current list ({totalGoalsCount} goals)</span>
                </div>
              </div>
              <span className="text-xs font-bold uppercase tracking-wider">Reset</span>
            </button>
          </div>
        </div>

        {/* 10. Advanced Release & System Diagnostics */}
        <div className="bg-surface-container-low border border-outline-variant/30 rounded-3xl p-4.5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-primary text-on-primary flex items-center justify-center font-black text-xs font-mono">
                {APP_VERSION.split('.').slice(0, 2).join('.')}
              </div>
              <div>
                <span className="text-sm font-black text-on-surface block leading-tight">
                  OrbitGoals v{APP_VERSION}
                </span>
                <span className="text-[11px] font-mono text-on-surface-variant block">
                  Build {APP_BUILD} · {APP_EDITION}
                </span>
              </div>
            </div>
            <span className="text-[10px] font-mono font-bold text-on-surface px-2 py-0.5 rounded-md bg-surface border border-outline-variant/40">
              {(() => {
                try {
                  const bytes = Object.keys(localStorage).reduce(
                    (acc, k) => acc + (localStorage.getItem(k)?.length || 0) * 2,
                    0
                  );
                  return `${(bytes / 1024).toFixed(1)} KB`;
                } catch {
                  return 'Local';
                }
              })()}
            </span>
          </div>

          <div className="pt-2 border-t border-outline-variant/25 space-y-2">
            {RELEASE_HIGHLIGHTS.map((item, idx) => (
              <div key={idx} className="flex items-start gap-2 text-[11px] text-on-surface-variant">
                <span className="text-on-surface font-mono font-bold shrink-0">0{idx + 1}</span>
                <div className="leading-snug">
                  <span className="text-on-surface font-bold block">{item.title}</span>
                  <span>{item.detail}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Edit Profile Modal */}
      {isEditingProfile && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveProfile}
            className="bg-surface border border-outline-variant/30 rounded-3xl p-5 max-w-xs w-full space-y-4 shadow-xl animate-in zoom-in-95 duration-200"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-on-surface">Edit Profile Details</h3>
              {profileSaveSuccess && (
                <span className="text-xs text-on-surface font-bold flex items-center gap-1 font-mono">
                  <Check className="w-3.5 h-3.5" /> Saved
                </span>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-on-surface block">
                    Gamer Tag (Username)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const tag = generateRandomGamerTag();
                      setEditName(tag);
                      sound.playPop();
                      triggerHaptic('light');
                    }}
                    className="text-[11px] font-bold text-primary hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Dices className="w-3.5 h-3.5" />
                    <span>Roll Tag</span>
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(cleanGamerTag(e.target.value))}
                  placeholder="e.g. ApexStriker404"
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/40 text-on-surface text-sm font-mono font-bold focus:outline-none focus:border-primary"
                />
                <span className="text-[10px] text-on-surface-variant block mt-1">
                  Letters & numbers only · No spaces (e.g. CyberPhantom718)
                </span>
              </div>

              <div>
                <label className="text-xs font-bold text-on-surface block mb-1">
                  Your Age
                </label>
                <input
                  type="number"
                  min="1"
                  max="120"
                  value={editAge}
                  onChange={(e) => setEditAge(e.target.value)}
                  placeholder="e.g. 24"
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/40 text-on-surface text-sm font-semibold focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 py-2.5 px-3 rounded-xl bg-primary text-on-primary font-bold text-xs cursor-pointer hover:brightness-105 active:scale-98 transition-all"
              >
                Save Profile
              </button>
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                className="py-2.5 px-3 rounded-xl bg-surface-container text-on-surface font-semibold text-xs cursor-pointer hover:bg-surface-container-high transition-all"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Change Passcode Modal */}
      {isChangingPin && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSavePin}
            className="bg-surface border border-outline-variant/30 rounded-3xl p-5 max-w-xs w-full space-y-4 shadow-xl animate-in zoom-in-95 duration-200"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-on-surface">Change 4-Digit PIN</h3>
              {pinChangeSuccess && (
                <span className="text-xs text-on-surface font-bold flex items-center gap-1 font-mono">
                  <Check className="w-3.5 h-3.5" /> Updated
                </span>
              )}
            </div>

            {pinChangeError && (
              <p className="text-xs text-on-surface font-bold flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{pinChangeError}</span>
              </p>
            )}

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-on-surface block mb-1">
                  New 4-Digit Passcode
                </label>
                <input
                  type="password"
                  maxLength={4}
                  pattern="[0-9]{4}"
                  required
                  value={newPin}
                  onChange={(e) => {
                    setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                    setPinChangeError(null);
                  }}
                  placeholder="••••"
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/40 text-center font-mono font-bold tracking-widest text-base focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-on-surface block mb-1">
                  Confirm New Passcode
                </label>
                <input
                  type="password"
                  maxLength={4}
                  pattern="[0-9]{4}"
                  required
                  value={confirmPin}
                  onChange={(e) => {
                    setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                    setPinChangeError(null);
                  }}
                  placeholder="••••"
                  className="w-full px-3 py-2 rounded-xl bg-surface-container border border-outline-variant/40 text-center font-mono font-bold tracking-widest text-base focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 py-2.5 px-3 rounded-xl bg-primary text-on-primary font-bold text-xs cursor-pointer hover:brightness-105 active:scale-98 transition-all"
              >
                Update PIN
              </button>
              <button
                type="button"
                onClick={() => setIsChangingPin(false)}
                className="py-2.5 px-3 rounded-xl bg-surface-container text-on-surface font-semibold text-xs cursor-pointer hover:bg-surface-container-high transition-all"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};
