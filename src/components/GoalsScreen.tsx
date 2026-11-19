import React, { useState } from 'react';
import { Goal } from '../types';
import { ArrowLeft, Plus, Minus, Target, Calendar, Sparkles, LayoutGrid, List } from 'lucide-react';
import { sound } from '../utils/sound';
import { GoalIcon } from './GoalIcon';

interface GoalsScreenProps {
  goals: Goal[];
  onBack: () => void;
  onOpenCalendar: (goalId?: string) => void;
  onUpdateGoalValue: (goalId: string, delta: number) => void;
  onDeleteGoal: (goalId: string) => void;
  onEditGoal?: (goal: Goal) => void;
  onSelectGoal?: (goal: Goal) => void;
  currency: string;
}

export const GoalsScreen: React.FC<GoalsScreenProps> = ({
  goals,
  onBack,
  onOpenCalendar,
  onUpdateGoalValue,
  onSelectGoal,
  currency,
}) => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-surface text-on-surface animate-noir-enter">
      {/* Top Header */}
      <header
        style={{ marginTop: '32px', marginLeft: '0px' }}
        className="sticky top-0 z-40 bg-surface/95 backdrop-blur-md border-b border-outline-variant/20 px-4 mt-8 pt-6 pb-3 shrink-0 flex items-center justify-between gap-3"
      >
        <button
          onClick={onBack}
          className="flex items-center gap-2 py-2 px-3 rounded-2xl bg-surface-container text-on-surface hover:bg-surface-container-high active:scale-95 transition-all cursor-pointer font-bold text-sm min-h-[44px]"
        >
          <ArrowLeft className="w-5 h-5 text-primary stroke-[2.5]" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-primary text-on-primary flex items-center justify-center font-bold">
            <Target className="w-4 h-4" />
          </div>
          <h1
            style={{ fontSize: '16px' }}
            className="text-lg font-black text-on-surface tracking-tight"
          >
            My Goals
          </h1>
        </div>

        {/* Calendar launcher icon */}
        <button
          onClick={() => onOpenCalendar()}
          className="w-10 h-10 rounded-2xl bg-surface-container text-on-surface hover:bg-surface-container-high active:scale-95 transition-all cursor-pointer flex items-center justify-center border border-outline-variant/30 shadow-2xs"
          title="Open Progress Calendar"
        >
          <Calendar className="w-4 h-4 text-primary" />
        </button>
      </header>

      {/* Main Content */}
      <div className="flex-1 px-4 py-4 space-y-3 overflow-y-auto pb-10">
        <div className="flex items-center justify-between px-1 gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">
            All Goals ({goals.length})
          </span>

          <button
            type="button"
            onClick={() => {
              setViewMode((prev) => (prev === 'grid' ? 'list' : 'grid'));
              sound.playPop();
            }}
            className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all min-h-[36px] ${
              viewMode === 'grid'
                ? 'bg-primary text-on-primary border-primary shadow-xs'
                : 'bg-surface-container border-outline-variant/40 text-on-surface hover:bg-surface-container-high'
            }`}
            title={viewMode === 'grid' ? 'Switch to list view' : 'Switch to 2-per-row square cards'}
          >
            {viewMode === 'grid' ? <LayoutGrid className="w-3.5 h-3.5" /> : <List className="w-3.5 h-3.5" />}
            <span>{viewMode === 'grid' ? '2×2' : 'List'}</span>
          </button>
        </div>

        {viewMode === 'grid' ? (
          <div className="grid grid-cols-2 gap-2.5">
            {goals.map((goal) => {
              const target =
                typeof goal.targetValue === 'number' && !isNaN(goal.targetValue) && goal.targetValue > 0
                  ? goal.targetValue
                  : 1;
              const current =
                typeof goal.currentValue === 'number' && !isNaN(goal.currentValue)
                  ? Math.max(0, goal.currentValue)
                  : 0;
              const pct = Math.min(100, Math.max(0, Math.round((current / target) * 100)));
              const remaining = Math.max(0, target - current);
              const subtasksTotal = (goal.subtasks || []).length;
              const subtasksDone = (goal.subtasks || []).filter((s) => s.completed).length;
              const recentHistory = (goal.history || []).slice(-6);
              const maxHistVal = Math.max(target, ...recentHistory.map((h) => h.value || 0), 1);

              return (
                <div
                  key={goal.id}
                  onClick={() => {
                    if (onSelectGoal) {
                      onSelectGoal(goal);
                      sound.playPop();
                    }
                  }}
                  className={`noir-card relative min-h-[176px] rounded-2xl border p-3 shadow-xs flex flex-col justify-between gap-2 transition-all cursor-pointer overflow-hidden active:scale-[0.99] ${
                    pct === 100
                      ? 'bg-gradient-to-b from-surface-container to-surface-container-low border-primary/60 shadow-sm'
                      : 'bg-gradient-to-b from-surface to-surface-container-low border-outline-variant/45 hover:border-primary/60 hover:shadow-sm'
                  }`}
                >
                  {/* Top Row: Icon + Sparkbars + Micro Progress Ring */}
                  <div className="flex items-center justify-between gap-1.5">
                    <div
                      className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 border ${
                        pct === 100
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-surface-container-high text-on-surface border-outline-variant/40'
                      }`}
                    >
                      <GoalIcon iconId={goal.icon} className="w-3.5 h-3.5" />
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {recentHistory.length > 1 && (
                        <div className="flex items-end gap-[2px] h-5" title="Recent progress trend">
                          {recentHistory.map((h, i) => {
                            const barPct = Math.max(20, Math.round(((h.value || 0) / maxHistVal) * 100));
                            return (
                              <div
                                key={`${h.date}-${i}`}
                                className={`w-[3px] rounded-full ${
                                  i === recentHistory.length - 1 ? 'bg-primary' : 'bg-outline-variant/70'
                                }`}
                                style={{ height: `${barPct}%` }}
                              />
                            );
                          })}
                        </div>
                      )}

                      <div className="relative w-7 h-7 flex items-center justify-center">
                        <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                          <path
                            className="text-surface-container-highest"
                            strokeWidth="3.5"
                            stroke="currentColor"
                            fill="none"
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          />
                          <path
                            className="text-primary transition-all duration-300"
                            strokeDasharray={`${pct}, 100`}
                            strokeLinecap="round"
                            strokeWidth="3.5"
                            stroke="currentColor"
                            fill="none"
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          />
                        </svg>
                        <span className="absolute text-[8px] font-mono font-black tabular-nums text-on-surface leading-none">
                          {pct}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Title + Analytic Telemetry */}
                  <div className="min-w-0 space-y-1">
                    <span className="text-[13px] font-black text-on-surface leading-tight line-clamp-2 block">
                      {goal.title}
                    </span>
                    <div className="text-[10px] font-mono tabular-nums font-bold text-on-surface truncate">
                      {goal.category === 'finance' ? currency : ''}
                      {current.toLocaleString()} / {goal.category === 'finance' ? currency : ''}
                      {target.toLocaleString()} {goal.unit || ''}
                    </div>
                    <div className="flex items-center gap-1 text-[9px] font-mono text-on-surface-variant tabular-nums truncate">
                      <span>
                        {remaining === 0
                          ? 'Target reached'
                          : `${goal.category === 'finance' ? currency : ''}${remaining.toLocaleString()} left`}
                      </span>
                      {subtasksTotal > 0 ? (
                        <>
                          <span>·</span>
                          <span>
                            {subtasksDone}/{subtasksTotal} tasks
                          </span>
                        </>
                      ) : (
                        <>
                          <span>·</span>
                          <span>+{goal.xpReward || 50} XP</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Bottom Controls */}
                  <div className="space-y-1.5 pt-1 border-t border-outline-variant/25">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpdateGoalValue(goal.id, -1);
                        }}
                        disabled={current <= 0}
                        className="flex-1 h-7 flex items-center justify-center rounded-lg bg-surface text-on-surface hover:bg-surface-container font-bold active:scale-95 transition-all border border-outline-variant/40 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                        title="Subtract 1 unit (-1)"
                      >
                        <Minus className="w-3 h-3 stroke-[2.5]" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpdateGoalValue(goal.id, 1);
                        }}
                        className="flex-1 h-7 flex items-center justify-center rounded-lg bg-primary text-on-primary font-black active:scale-95 transition-all cursor-pointer shadow-xs hover:opacity-90"
                        title="Add 1 unit (+1)"
                      >
                        <Plus className="w-3 h-3 stroke-[3]" />
                      </button>
                    </div>
                    <div className="w-full bg-surface-container-highest rounded-full h-1.5 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 bg-primary ${
                          pct === 100 ? 'noir-shimmer' : ''
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2.5">
            {goals.map((goal) => {
              const target =
                typeof goal.targetValue === 'number' && !isNaN(goal.targetValue) && goal.targetValue > 0
                  ? goal.targetValue
                  : 1;
              const current =
                typeof goal.currentValue === 'number' && !isNaN(goal.currentValue)
                  ? Math.max(0, goal.currentValue)
                  : 0;
              const pct = Math.min(100, Math.max(0, Math.round((current / target) * 100)));
              const remaining = Math.max(0, target - current);
              const subtasksTotal = (goal.subtasks || []).length;
              const subtasksDone = (goal.subtasks || []).filter((s) => s.completed).length;
              const recentHistory = (goal.history || []).slice(-6);
              const maxHistVal = Math.max(target, ...recentHistory.map((h) => h.value || 0), 1);

              return (
                <div
                  key={goal.id}
                  onClick={() => {
                    if (onSelectGoal) {
                      onSelectGoal(goal);
                      sound.playPop();
                    }
                  }}
                  className={`noir-card rounded-2xl border p-3.5 shadow-xs space-y-2.5 transition-all cursor-pointer active:scale-[0.99] ${
                    pct === 100
                      ? 'bg-gradient-to-b from-surface-container to-surface-container-low border-primary/60 shadow-sm'
                      : 'bg-gradient-to-b from-surface to-surface-container-low border-outline-variant/45 hover:border-primary/60 hover:shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                          pct === 100
                            ? 'bg-primary text-on-primary border-primary'
                            : 'bg-surface-container-high text-on-surface border-outline-variant/40'
                        }`}
                      >
                        <GoalIcon iconId={goal.icon} className="w-4 h-4" />
                      </div>

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-black text-on-surface truncate">
                            {goal.title}
                          </span>
                          {goal.linkedHabitId && (
                            <span className="inline-flex items-center gap-0.5 text-[9px] font-black uppercase tracking-wider text-on-surface-variant">
                              <Sparkles className="w-2.5 h-2.5 text-on-surface" />
                              <span>Synced</span>
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 text-[11px] font-mono tabular-nums truncate">
                          <span className="font-bold text-on-surface">
                            {goal.category === 'finance' ? currency : ''}
                            {current.toLocaleString()} / {goal.category === 'finance' ? currency : ''}
                            {target.toLocaleString()} {goal.unit || 'units'}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 text-[10px] font-mono text-on-surface-variant tabular-nums truncate">
                          <span>
                            {remaining === 0
                              ? 'Target reached'
                              : `${goal.category === 'finance' ? currency : ''}${remaining.toLocaleString()} left`}
                          </span>
                          {subtasksTotal > 0 && (
                            <>
                              <span>·</span>
                              <span>
                                {subtasksDone}/{subtasksTotal} tasks
                              </span>
                            </>
                          )}
                          <span>·</span>
                          <span>+{goal.xpReward || 50} XP</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {recentHistory.length > 1 && (
                        <div className="hidden xs:flex items-end gap-[2px] h-6" title="Recent progress trend">
                          {recentHistory.map((h, i) => {
                            const barPct = Math.max(20, Math.round(((h.value || 0) / maxHistVal) * 100));
                            return (
                              <div
                                key={`${h.date}-${i}`}
                                className={`w-[3px] rounded-full ${
                                  i === recentHistory.length - 1 ? 'bg-primary' : 'bg-outline-variant/70'
                                }`}
                                style={{ height: `${barPct}%` }}
                              />
                            );
                          })}
                        </div>
                      )}

                      <div className="relative w-8 h-8 flex items-center justify-center">
                        <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                          <path
                            className="text-surface-container-highest"
                            strokeWidth="3.5"
                            stroke="currentColor"
                            fill="none"
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          />
                          <path
                            className="text-primary transition-all duration-300"
                            strokeDasharray={`${pct}, 100`}
                            strokeLinecap="round"
                            strokeWidth="3.5"
                            stroke="currentColor"
                            fill="none"
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          />
                        </svg>
                        <span className="absolute text-[9px] font-mono font-black tabular-nums text-on-surface leading-none">
                          {pct}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateGoalValue(goal.id, -1);
                          }}
                          disabled={current <= 0}
                          className="w-8 h-8 flex items-center justify-center rounded-lg bg-surface text-on-surface hover:bg-surface-container font-bold active:scale-95 transition-all border border-outline-variant/40 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                          title="Subtract 1 unit (-1)"
                        >
                          <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateGoalValue(goal.id, 1);
                          }}
                          className="w-8 h-8 flex items-center justify-center rounded-lg bg-primary text-on-primary font-black active:scale-95 transition-all cursor-pointer shadow-xs hover:opacity-90"
                          title="Add 1 unit (+1)"
                        >
                          <Plus className="w-3.5 h-3.5 stroke-[3]" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="w-full bg-surface-container-highest rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 bg-primary ${
                        pct === 100 ? 'noir-shimmer' : ''
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {goals.length === 0 && (
          <div className="text-center py-16 bg-surface-container-low rounded-3xl border border-dashed border-outline-variant/40 p-8 space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-primary/15 text-primary flex items-center justify-center mx-auto">
              <Target className="w-7 h-7" />
            </div>
            <h3 className="text-base font-black text-on-surface">No goals created yet</h3>
            <p className="text-xs text-on-surface-variant max-w-xs mx-auto leading-relaxed">
              Add your first goal from the dashboard to track your progress and heat zone.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
