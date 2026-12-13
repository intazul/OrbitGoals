import React, { useMemo, useState } from 'react';
import { Goal, Habit } from '../types';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  CheckCircle2,
  Target,
  Repeat,
  Flame,
  Check,
  Plus,
  Search,
  X,
  CheckCheck,
  Clock,
} from 'lucide-react';
import { GoalIcon } from './GoalIcon';
import { sound, triggerHaptic } from '../utils/sound';
import { XP_PER_HABIT } from '../utils/gamification';

interface GoalCalendarScreenProps {
  goals: Goal[];
  habits?: Habit[];
  selectedGoalId?: string;
  todayStr?: string;
  onBack: () => void;
  currency: string;
  onToggleHabitForDate?: (habitId: string, dateStr: string) => void;
  onMarkAllMissingHabitsForDate?: (dateStr: string) => void;
}

export const GoalCalendarScreen: React.FC<GoalCalendarScreenProps> = ({
  goals,
  habits = [],
  todayStr: propTodayStr,
  onBack,
  currency,
  onToggleHabitForDate,
  onMarkAllMissingHabitsForDate,
}) => {
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [viewFilter, setViewFilter] = useState<'all' | 'habits' | 'goals'>('all');

  const todayStr = propTodayStr || new Date().toISOString().split('T')[0];
  const yesterdayStr = useMemo(() => {
    const d = new Date(`${todayStr}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - 1);
    return d.toISOString().split('T')[0];
  }, [todayStr]);

  const [selectedDayStr, setSelectedDayStr] = useState<string>(todayStr);
  const [missingSearch, setMissingSearch] = useState<string>('');
  const [catchupNotice, setCatchupNotice] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setCatchupNotice(msg);
    setTimeout(() => {
      setCatchupNotice((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthName = currentDate.toLocaleString('default', { month: 'long' });

  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
    sound.playPop();
    triggerHaptic('light');
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
    sound.playPop();
    triggerHaptic('light');
  };

  // Calendar calculations
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay();

  // Build maps of completions (YYYY-MM-DD)
  const habitCompletionsMap: Record<string, Habit[]> = {};
  habits.forEach((h) => {
    (h.completedDates || []).forEach((d) => {
      if (!habitCompletionsMap[d]) habitCompletionsMap[d] = [];
      if (!habitCompletionsMap[d].some((existing) => existing.id === h.id)) {
        habitCompletionsMap[d].push(h);
      }
    });
  });

  const goalCompletionsMap: Record<string, { goal: Goal; value: number }[]> = {};
  goals.forEach((g) => {
    (g.history || []).forEach((item) => {
      if (item.value > 0) {
        if (!goalCompletionsMap[item.date]) goalCompletionsMap[item.date] = [];
        if (!goalCompletionsMap[item.date].some((entry) => entry.goal.id === g.id)) {
          goalCompletionsMap[item.date].push({ goal: g, value: item.value });
        }
      }
    });

    (g.completedDates || []).forEach((d) => {
      if (!goalCompletionsMap[d]) goalCompletionsMap[d] = [];
      if (!goalCompletionsMap[d].some((entry) => entry.goal.id === g.id)) {
        goalCompletionsMap[d].push({ goal: g, value: g.targetValue });
      }
    });
  });

  // Calculate monthly stats
  let totalHabitCheckinsInMonth = 0;
  let totalGoalAdvancesInMonth = 0;
  let activeDaysCount = 0;

  for (let d = 1; d <= daysInMonth; d++) {
    const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const hCount = (habitCompletionsMap[dStr] || []).length;
    const gCount = (goalCompletionsMap[dStr] || []).length;
    if (hCount > 0 || gCount > 0) activeDaysCount++;
    totalHabitCheckinsInMonth += hCount;
    totalGoalAdvancesInMonth += gCount;
  }

  // Selected Day Details
  const selectedDayHabits = habitCompletionsMap[selectedDayStr] || [];
  const selectedDayHabitIds = new Set(selectedDayHabits.map((h) => h.id));
  const missingHabitsForSelectedDay = habits.filter((h) => !selectedDayHabitIds.has(h.id));
  const filteredMissingHabits = missingSearch.trim()
    ? missingHabitsForSelectedDay.filter(
        (h) =>
          h.title.toLowerCase().includes(missingSearch.trim().toLowerCase()) ||
          (h.category && h.category.toLowerCase().includes(missingSearch.trim().toLowerCase()))
      )
    : missingHabitsForSelectedDay;

  const selectedDayGoals = goalCompletionsMap[selectedDayStr] || [];
  const isSelectedToday = selectedDayStr === todayStr;
  const isSelectedYesterday = selectedDayStr === yesterdayStr;
  const isSelectedFuture = selectedDayStr > todayStr;
  const isSelectedPast = selectedDayStr < todayStr;

  const formatSelectedDateHeader = (dStr: string) => {
    if (dStr === todayStr) return 'Today';
    if (dStr === yesterdayStr) return 'Yesterday';
    const parts = dStr.split('-');
    if (parts.length === 3) {
      const dateObj = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
      return dateObj.toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
    }
    return dStr;
  };

  const handleToggleDayHabit = (habit: Habit, isCurrentlyDone: boolean) => {
    if (isSelectedFuture || !onToggleHabitForDate) return;
    onToggleHabitForDate(habit.id, selectedDayStr);
    const labelDate = formatSelectedDateHeader(selectedDayStr);
    if (!isCurrentlyDone) {
      showNotice(`Logged "${habit.title}" for ${labelDate}`);
    } else {
      showNotice(`Removed "${habit.title}" from ${labelDate}`);
    }
  };

  const handleLogAllMissing = () => {
    if (isSelectedFuture || !onMarkAllMissingHabitsForDate || missingHabitsForSelectedDay.length === 0) return;
    const count = missingHabitsForSelectedDay.length;
    onMarkAllMissingHabitsForDate(selectedDayStr);
    showNotice(`Logged ${count} missed habit${count > 1 ? 's' : ''} for ${formatSelectedDateHeader(selectedDayStr)}`);
  };

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-surface text-on-surface animate-noir-enter">
      {/* Top Header */}
      <header
        style={{ marginTop: '32px', marginLeft: '0px' }}
        className="sticky top-0 z-40 bg-surface/95 backdrop-blur-md border-b border-outline-variant/20 px-4 mt-8 pt-6 pb-3 shrink-0 flex items-center justify-between gap-3"
      >
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 py-2 px-3 rounded-2xl bg-surface-container text-on-surface hover:bg-surface-container-high active:scale-95 transition-all cursor-pointer font-bold text-sm min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4 text-primary stroke-[2.5]" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-primary text-on-primary flex items-center justify-center font-bold shadow-xs">
            <CalendarIcon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-black text-on-surface tracking-tight leading-none whitespace-nowrap">
              Progress Calendar
            </h1>
          </div>
        </div>

        <div className="w-16" />
      </header>

      {/* Main Content */}
      <div className="flex-1 px-4 pt-3 pb-12 space-y-4 overflow-y-auto">
        {catchupNotice && (
          <div className="p-3 rounded-2xl bg-primary text-on-primary border border-primary text-xs font-bold flex items-center gap-2 shadow-xs">
            <Check className="w-4 h-4 shrink-0 stroke-[3]" />
            <span className="truncate">{catchupNotice}</span>
          </div>
        )}

        {/* Month Summary Bar (Solid vs Outlined Contrast) */}
        <div className="grid grid-cols-3 gap-2">
          <div className="p-3 rounded-2xl bg-primary text-on-primary border border-primary flex flex-col justify-between shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">
                Habits
              </span>
              <Repeat className="w-3.5 h-3.5" />
            </div>
            <div className="mt-1">
              <span className="text-xl font-black font-mono tabular-nums">
                {totalHabitCheckinsInMonth}
              </span>
              <span className="text-[10px] opacity-80 block font-medium">
                Check-ins
              </span>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-surface border-2 border-on-surface/80 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface">
                Goals
              </span>
              <Target className="w-3.5 h-3.5 text-on-surface" />
            </div>
            <div className="mt-1">
              <span className="text-xl font-black font-mono text-on-surface tabular-nums">
                {totalGoalAdvancesInMonth}
              </span>
              <span className="text-[10px] text-on-surface-variant block font-medium">
                Log entries
              </span>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-surface-container border border-outline-variant/40 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
                Consistency
              </span>
              <Flame className="w-3.5 h-3.5 text-on-surface" />
            </div>
            <div className="mt-1">
              <span className="text-xl font-black font-mono text-on-surface tabular-nums">
                {activeDaysCount}
              </span>
              <span className="text-[10px] text-on-surface-variant block font-medium">
                Active Days
              </span>
            </div>
          </div>
        </div>

        {/* View Filter Segmented Controls */}
        <div className="flex items-center justify-between p-1 rounded-2xl bg-surface-container border border-outline-variant/30 text-xs font-bold gap-1">
          <button
            type="button"
            onClick={() => {
              setViewFilter('all');
              sound.playPop();
              triggerHaptic('light');
            }}
            className={`flex-1 py-2 px-2 rounded-xl transition-all cursor-pointer text-center min-h-[40px] ${
              viewFilter === 'all'
                ? 'bg-primary text-on-primary shadow-xs font-black'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => {
              setViewFilter('habits');
              sound.playPop();
              triggerHaptic('light');
            }}
            className={`flex-1 py-2 px-2 rounded-xl transition-all cursor-pointer text-center flex items-center justify-center gap-1 min-h-[40px] ${
              viewFilter === 'habits'
                ? 'bg-primary text-on-primary shadow-xs font-black'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Check className="w-3 h-3 stroke-[3]" />
            <span>Habits</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setViewFilter('goals');
              sound.playPop();
              triggerHaptic('light');
            }}
            className={`flex-1 py-2 px-2 rounded-xl transition-all cursor-pointer text-center flex items-center justify-center gap-1 min-h-[40px] ${
              viewFilter === 'goals'
                ? 'bg-primary text-on-primary shadow-xs font-black'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Target className="w-3 h-3" />
            <span>Goals</span>
          </button>
        </div>

        {/* Calendar Surface Card */}
        <div className="bg-gradient-to-b from-surface to-surface-container-low border border-outline-variant/40 rounded-3xl p-4 shadow-xs space-y-3">
          {/* Month Navigation */}
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-base font-black text-on-surface truncate">
                {monthName} {year}
              </h2>
              <span className="text-[10px] text-on-surface-variant font-medium block truncate">
                Tap any past day to add missed habits
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={prevMonth}
                className="w-9 h-9 rounded-xl bg-surface border border-outline-variant/40 flex items-center justify-center text-on-surface hover:bg-surface-container active:scale-95 cursor-pointer transition-all"
                title="Previous Month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setCurrentDate(new Date());
                  setSelectedDayStr(todayStr);
                  setMissingSearch('');
                  sound.playPop();
                }}
                className="px-2.5 h-9 rounded-xl bg-surface border border-outline-variant/40 text-[11px] font-bold text-primary hover:bg-surface-container active:scale-95 cursor-pointer transition-all"
              >
                Today
              </button>
              <button
                type="button"
                onClick={nextMonth}
                className="w-9 h-9 rounded-xl bg-surface border border-outline-variant/40 flex items-center justify-center text-on-surface hover:bg-surface-container active:scale-95 cursor-pointer transition-all"
                title="Next Month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* High Contrast Legend */}
          <div className="flex items-center justify-center gap-5 py-1.5 text-[11px] font-bold border-y border-outline-variant/20">
            <div className="flex items-center gap-1.5 text-on-surface">
              <span className="w-2.5 h-2.5 rounded-full bg-primary shadow-xs inline-block" />
              <span>Habits (Solid)</span>
            </div>
            <div className="flex items-center gap-1.5 text-on-surface">
              <span className="w-2.5 h-2.5 rounded-full border-2 border-on-surface bg-surface shadow-xs inline-block" />
              <span>Goals (Outlined)</span>
            </div>
          </div>

          {/* Days of Week Header */}
          <div className="grid grid-cols-7 gap-1 text-center">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, idx) => (
              <span
                key={idx}
                className="text-[11px] font-bold text-on-surface-variant/80 py-1"
              >
                {day}
              </span>
            ))}
          </div>

          {/* Month Calendar Grid */}
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: firstDayIndex }).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-13 rounded-2xl" />
            ))}

            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
              const isToday = dateStr === todayStr;
              const isFuture = dateStr > todayStr;
              const isSelected = dateStr === selectedDayStr;

              const habitsCompleted = habitCompletionsMap[dateStr] || [];
              const goalsAdvanced = goalCompletionsMap[dateStr] || [];

              const hasHabits = habitsCompleted.length > 0;
              const hasGoals = goalsAdvanced.length > 0;

              const showHabits = viewFilter === 'all' || viewFilter === 'habits';
              const showGoals = viewFilter === 'all' || viewFilter === 'goals';

              const activeHabit = showHabits && hasHabits;
              const activeGoal = showGoals && hasGoals;

              return (
                <button
                  type="button"
                  key={`day-${dayNum}`}
                  onClick={() => {
                    setSelectedDayStr(dateStr);
                    setMissingSearch('');
                    sound.playPop();
                    triggerHaptic('light');
                  }}
                  className={`h-13 rounded-2xl p-1 flex flex-col items-center justify-between text-xs transition-all cursor-pointer relative border ${
                    isSelected
                      ? 'ring-2 ring-primary border-primary bg-primary/10 shadow-sm font-black'
                      : isToday
                      ? 'border-primary/60 bg-surface'
                      : isFuture
                      ? 'border-outline-variant/15 bg-surface/35 opacity-45 hover:opacity-75'
                      : 'border-outline-variant/25 bg-surface/80 hover:bg-surface hover:border-primary/40'
                  }`}
                >
                  {/* Day Number */}
                  <div className="flex items-center justify-between w-full px-1">
                    <span
                      className={`text-[11px] font-mono tabular-nums font-bold ${
                        isSelected
                          ? 'text-primary font-black'
                          : isToday
                          ? 'text-primary font-bold'
                          : 'text-on-surface'
                      }`}
                    >
                      {dayNum}
                    </span>
                    {isToday && (
                      <span className="w-1.5 h-1.5 rounded-full bg-primary" title="Today" />
                    )}
                  </div>

                  {/* High Contrast Indicators */}
                  <div className="w-full flex items-center justify-center gap-1 mt-auto pb-0.5">
                    {activeHabit && (
                      <div
                        className="flex items-center justify-center h-3.5 min-w-[14px] px-0.5 rounded-full bg-primary text-on-primary font-black font-mono text-[9px] shadow-xs tabular-nums"
                        title={`${habitsCompleted.length} Habit(s) Completed`}
                      >
                        ✓{habitsCompleted.length > 1 ? habitsCompleted.length : ''}
                      </div>
                    )}

                    {activeGoal && (
                      <div
                        className="flex items-center justify-center h-3.5 min-w-[14px] px-0.5 rounded-full bg-surface text-on-surface border-[1.5px] border-on-surface font-black font-mono text-[9px] shadow-xs tabular-nums"
                        title={`${goalsAdvanced.length} Goal(s) Advanced`}
                      >
                        ◎{goalsAdvanced.length > 1 ? goalsAdvanced.length : ''}
                      </div>
                    )}

                    {!activeHabit && !activeGoal && <span className="h-3.5 w-1" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Inspector + Retroactive Habit Catch-Up */}
        <div className="p-4 rounded-3xl bg-gradient-to-b from-surface to-surface-container-low border border-outline-variant/40 shadow-xs space-y-4">
          {/* Inspector Header */}
          <div className="flex items-center justify-between gap-2 border-b border-outline-variant/25 pb-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-primary text-on-primary flex items-center justify-center font-bold text-xs shrink-0">
                <CalendarIcon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-black text-on-surface truncate">
                  {formatSelectedDateHeader(selectedDayStr)}
                </h3>
                <div className="flex items-center gap-1.5 text-[10px] font-mono text-on-surface-variant tabular-nums">
                  <span>
                    {selectedDayHabits.length}/{habits.length} habits
                  </span>
                  {!isSelectedFuture && missingHabitsForSelectedDay.length > 0 && (
                    <>
                      <span>·</span>
                      <span className="font-bold text-on-surface">
                        {missingHabitsForSelectedDay.length} missed
                      </span>
                    </>
                  )}
                  <span>·</span>
                  <span>{selectedDayGoals.length} goals</span>
                </div>
              </div>
            </div>

            <span className="text-[10px] font-mono font-black uppercase tracking-wider text-on-surface-variant shrink-0">
              {isSelectedToday
                ? 'Today'
                : isSelectedYesterday
                ? 'Yesterday'
                : isSelectedFuture
                ? 'Upcoming'
                : 'Catch-Up'}
            </span>
          </div>

          {/* 1. Habits Section (Completed + Missed Catch-Up) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 uppercase text-[10px] font-black tracking-wider text-on-surface">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Habits Completed</span>
              </span>
              <span className="text-[11px] font-mono font-bold tabular-nums text-on-surface-variant">
                {selectedDayHabits.length} of {habits.length}
              </span>
            </div>

            {selectedDayHabits.length > 0 ? (
              <div className="space-y-2">
                {selectedDayHabits.map((h) => (
                  <div
                    key={h.id}
                    className="p-2.5 rounded-2xl bg-gradient-to-b from-surface-container to-surface-container-low border border-primary/50 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <button
                        type="button"
                        disabled={isSelectedFuture || !onToggleHabitForDate}
                        onClick={() => handleToggleDayHabit(h, true)}
                        className="w-9 h-9 rounded-xl bg-primary text-on-primary flex items-center justify-center shrink-0 cursor-pointer active:scale-90 transition-all shadow-xs disabled:opacity-50"
                        title={`Remove "${h.title}" from ${formatSelectedDateHeader(selectedDayStr)}`}
                      >
                        <Check className="w-4 h-4 stroke-[3]" />
                      </button>

                      <div className="w-7 h-7 rounded-lg bg-surface text-on-surface border border-outline-variant/40 flex items-center justify-center shrink-0">
                        <GoalIcon iconId={h.icon} className="w-3.5 h-3.5" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <span className="text-xs font-black text-on-surface block truncate">
                          {h.title}
                        </span>
                        <span className="text-[10px] font-mono text-on-surface-variant capitalize block truncate">
                          {h.category} · {h.timeOfDay}
                        </span>
                      </div>
                    </div>

                    <span className="text-[10px] font-black font-mono tabular-nums text-on-surface shrink-0 flex items-center gap-0.5">
                      <Flame className="w-3 h-3 fill-current" />
                      {h.streakDays || 0}d
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-3 rounded-2xl bg-surface border border-outline-variant/25 text-center text-xs text-on-surface-variant font-medium">
                {isSelectedFuture
                  ? 'No habits scheduled in advance for this date.'
                  : 'No habits ticked yet for this date.'}
              </div>
            )}

            {/* Retroactive Missing Habits Picker (Past Days & Today) */}
            {isSelectedFuture ? (
              <div className="p-3 rounded-2xl bg-surface-container border border-outline-variant/30 flex items-center gap-2.5 text-xs text-on-surface-variant">
                <Clock className="w-4 h-4 text-on-surface shrink-0" />
                <span>Select today or a previous day to add any missed habits.</span>
              </div>
            ) : habits.length === 0 ? (
              <div className="p-3 rounded-2xl bg-surface border border-dashed border-outline-variant/40 text-center text-xs text-on-surface-variant">
                Create habits on the dashboard to track or catch up on past days here.
              </div>
            ) : missingHabitsForSelectedDay.length > 0 ? (
              <div className="pt-2.5 border-t border-outline-variant/25 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] font-black uppercase tracking-wider text-on-surface block">
                      {isSelectedPast ? 'Missed Habits · Tap to Tick' : 'Remaining Today · Tap to Tick'}
                    </span>
                    <span className="text-[10px] text-on-surface-variant font-medium block">
                      {isSelectedPast
                        ? 'Forgot to check off a habit? Log it now to update streaks & XP.'
                        : 'Check off any remaining habits for today.'}
                    </span>
                  </div>

                  {missingHabitsForSelectedDay.length > 1 && onMarkAllMissingHabitsForDate && (
                    <button
                      type="button"
                      onClick={handleLogAllMissing}
                      className="px-3 py-2 rounded-xl bg-primary text-on-primary text-[11px] font-black flex items-center gap-1.5 shrink-0 cursor-pointer active:scale-95 transition-all shadow-xs min-h-[40px] whitespace-nowrap"
                      title={`Log all ${missingHabitsForSelectedDay.length} missed habits for ${formatSelectedDateHeader(selectedDayStr)}`}
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      <span>Log All ({missingHabitsForSelectedDay.length})</span>
                    </button>
                  )}
                </div>

                {/* Quick Search when 5+ missing habits exist */}
                {missingHabitsForSelectedDay.length >= 5 && (
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={missingSearch}
                      onChange={(e) => setMissingSearch(e.target.value)}
                      placeholder="Find a missed habit..."
                      className="w-full pl-8 pr-8 py-2 rounded-xl bg-surface border border-outline-variant/40 text-xs font-semibold text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary min-h-[40px]"
                    />
                    {missingSearch && (
                      <button
                        type="button"
                        onClick={() => setMissingSearch('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-on-surface-variant hover:text-on-surface cursor-pointer"
                        title="Clear filter"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}

                <div className="space-y-2">
                  {filteredMissingHabits.map((habit) => {
                    const habitXp = habit.xpPerSet || (habit.unit === 'videos' ? 50 : XP_PER_HABIT);
                    return (
                      <button
                        key={habit.id}
                        type="button"
                        onClick={() => handleToggleDayHabit(habit, false)}
                        className="w-full p-2.5 rounded-2xl bg-surface border border-dashed border-outline-variant/60 hover:border-primary hover:bg-surface-container/60 active:scale-[0.99] transition-all flex items-center justify-between gap-2.5 text-left cursor-pointer min-h-[54px]"
                        title={`Log "${habit.title}" for ${formatSelectedDateHeader(selectedDayStr)}`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <div className="w-9 h-9 rounded-xl border-2 border-outline-variant bg-surface-container-low text-on-surface flex items-center justify-center shrink-0">
                            <Plus className="w-4 h-4 stroke-[2.5]" />
                          </div>

                          <div className="w-7 h-7 rounded-lg bg-surface-container-high text-on-surface border border-outline-variant/40 flex items-center justify-center shrink-0">
                            <GoalIcon iconId={habit.icon} className="w-3.5 h-3.5" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <span className="text-xs font-black text-on-surface block truncate">
                              {habit.title}
                            </span>
                            <span className="text-[10px] font-mono text-on-surface-variant capitalize block truncate">
                              {habit.category} · {habit.timeOfDay} · +{habitXp} XP
                            </span>
                          </div>
                        </div>

                        <span className="px-2.5 py-1.5 rounded-lg bg-primary text-on-primary text-[10px] font-black shrink-0 whitespace-nowrap">
                          Add
                        </span>
                      </button>
                    );
                  })}

                  {filteredMissingHabits.length === 0 && (
                    <div className="p-3 rounded-2xl bg-surface border border-outline-variant/25 text-center text-xs text-on-surface-variant">
                      No missed habits match "{missingSearch}".
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-2xl bg-surface-container border border-outline-variant/35 flex items-center justify-center gap-2 text-xs font-bold text-on-surface">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>All {habits.length} habits logged for {formatSelectedDateHeader(selectedDayStr)}.</span>
              </div>
            )}
          </div>

          {/* 2. Goals Section (Outlined Monochrome) */}
          <div className="space-y-2 pt-3 border-t border-outline-variant/25">
            <div className="flex items-center justify-between text-xs font-bold text-on-surface">
              <span className="flex items-center gap-1.5 uppercase text-[10px] font-black tracking-wider">
                <Target className="w-3.5 h-3.5" />
                <span>Goals Advanced / Reached</span>
              </span>
              <span className="text-[11px] font-mono font-bold tabular-nums text-on-surface-variant">
                {selectedDayGoals.length} active
              </span>
            </div>

            {selectedDayGoals.length > 0 ? (
              <div className="space-y-2">
                {selectedDayGoals.map(({ goal, value }) => {
                  const pct = Math.min(100, Math.round((value / Math.max(goal.targetValue, 1)) * 100));
                  return (
                    <div
                      key={goal.id}
                      className="p-3 rounded-2xl bg-surface border-2 border-on-surface/70 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-6 h-6 rounded-lg bg-surface-container-high text-on-surface border border-outline-variant/40 flex items-center justify-center shrink-0">
                            <GoalIcon iconId={goal.icon} className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-xs font-bold text-on-surface truncate">
                            {goal.title}
                          </span>
                        </div>
                        <span className="text-xs font-mono font-bold text-on-surface tabular-nums shrink-0">
                          {goal.category === 'finance' ? currency : ''}
                          {value.toLocaleString()} / {goal.category === 'finance' ? currency : ''}
                          {goal.targetValue.toLocaleString()} {goal.unit}
                        </span>
                      </div>

                      <div className="w-full bg-surface-container rounded-full h-1.5 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-3 rounded-2xl bg-surface border border-outline-variant/20 text-center text-xs text-on-surface-variant font-medium">
                No goal milestones logged for this date.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
