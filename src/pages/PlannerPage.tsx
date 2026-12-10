import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';
import { useStudyHub } from '../context/StudyHubContext';
import { todayIsoDate } from '../utils/id';

export const PlannerPage: React.FC = () => {
  const { db, addPlannerTask, togglePlannerTask, deletePlannerTask } = useStudyHub();
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(db.subjects[0]?.id || '');
  const [targetDate, setTargetDate] = useState(todayIsoDate());
  const [goalType, setGoalType] = useState<'daily' | 'weekly'>('daily');
  const [filterDate, setFilterDate] = useState<string>('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addPlannerTask({
      title: title.trim(),
      subjectId: subjectId || undefined,
      targetDate,
      goalType,
      completed: false,
    });
    setTitle('');
  };

  const visibleTasks = useMemo(() => {
    return db.plannerTasks.filter((t) => (!filterDate ? true : t.targetDate === filterDate));
  }, [db.plannerTasks, filterDate]);

  const pendingTasks = visibleTasks.filter((t) => !t.completed);
  const completedTasks = visibleTasks.filter((t) => t.completed);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
          Study Planner
        </h1>
        <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
          Plan your own daily study goals and weekly targets. Nothing is auto-generated.
        </p>
      </div>

      {/* Add Task Form */}
      <form onSubmit={handleSubmit} className="surface-card rounded-xl p-4 sm:p-5 space-y-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Add Study Goal
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Complete Unit 1 PCA lecture & notes"
            className="lg:col-span-2 h-9.5 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-blue-500"
          />
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="h-9.5 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-primary)]"
          >
            {db.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.shortName} — {s.name}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="h-9.5 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-primary)]"
          />
          <div className="flex gap-2">
            <select
              value={goalType}
              onChange={(e) => setGoalType(e.target.value as 'daily' | 'weekly')}
              className="flex-1 h-9.5 px-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-primary)]"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 px-3.5 h-9.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
        </div>
      </form>

      {/* Date Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          <Calendar className="h-4 w-4 text-blue-400" />
          <span>Filter by date:</span>
          <input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="h-8 px-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
          />
          {filterDate && (
            <button
              type="button"
              onClick={() => setFilterDate('')}
              className="text-xs text-blue-400 hover:underline"
            >
              Clear
            </button>
          )}
        </div>
        <div className="text-xs text-[var(--text-muted)]">
          {pendingTasks.length} upcoming · {completedTasks.length} completed
        </div>
      </div>

      {/* Tasks Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="surface-card rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Upcoming & Active ({pendingTasks.length})
          </h3>
          {pendingTasks.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-6 text-center">
              No pending tasks. Add a goal above to organize your study session.
            </p>
          ) : (
            <div className="space-y-2">
              {pendingTasks.map((t) => {
                const subj = db.subjects.find((s) => s.id === t.subjectId);
                return (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 py-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button type="button" onClick={() => togglePlannerTask(t.id)}>
                        <Circle className="h-4 w-4 text-[var(--text-muted)] hover:text-blue-400" />
                      </button>
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                          {t.title}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {subj?.shortName || 'General'} · {t.goalType} · {t.targetDate}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deletePlannerTask(t.id)}
                      className="text-[var(--text-muted)] hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="surface-card rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Completed ({completedTasks.length})
          </h3>
          {completedTasks.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-6 text-center">
              Completed goals will appear here.
            </p>
          ) : (
            <div className="space-y-2">
              {completedTasks.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 px-3 py-2.5 opacity-75"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button type="button" onClick={() => togglePlannerTask(t.id)}>
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    </button>
                    <div className="min-w-0">
                      <div className="text-xs line-through text-[var(--text-muted)] truncate">
                        {t.title}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">{t.targetDate}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deletePlannerTask(t.id)}
                    className="text-[var(--text-muted)] hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
