import React from 'react';
import { BarChart3, CheckCircle2, Clock, Flame, Layers } from 'lucide-react';
import { useStudyHub } from '../context/StudyHubContext';
import {
  calculateLearningStreak,
  getOverallProgress,
  getSubjectProgress,
  getUnitProgress,
} from '../utils/progress';
import { formatRelativeDate } from '../utils/id';
import { AnimatedProgressBar } from '../components/ui/MotionPrimitives';

export const AnalyticsPage: React.FC = () => {
  const { db, openInStudio } = useStudyHub();
  const overall = getOverallProgress(db.subjects, db.resources);
  const streak = calculateLearningStreak(db.activityDays);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
          Progress Analytics
        </h1>
        <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
          Calculated directly from your completed syllabus topics, units, and lectures.
        </p>
      </div>

      {/* Top Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="surface-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Overall Completion</span>
            <BarChart3 className="h-4 w-4 text-blue-500" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
            {overall.percentage}%
          </div>
          <div className="mt-2">
            <AnimatedProgressBar value={overall.percentage} />
          </div>
        </div>

        <div className="surface-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Completed Units</span>
            <Layers className="h-4 w-4 text-violet-500" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
            {overall.completedUnits}
            <span className="text-sm font-normal text-[var(--text-muted)]">
              /{overall.totalUnits}
            </span>
          </div>
        </div>

        <div className="surface-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Completed Topics</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
            {overall.completedTopics}
            <span className="text-sm font-normal text-[var(--text-muted)]">
              /{overall.totalTopics}
            </span>
          </div>
        </div>

        <div className="surface-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Active Streak</span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
            {streak} {streak === 1 ? 'day' : 'days'}
          </div>
        </div>
      </div>

      {/* Subject-by-Subject Unit Breakdown */}
      <div className="space-y-4">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">
          Subject & Unit Breakdown
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {db.subjects.map((subj) => {
            const sp = getSubjectProgress(subj);
            return (
              <div key={subj.id} className="surface-card rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-mono text-blue-400">{subj.code}</span>
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">{subj.name}</h3>
                  </div>
                  <span className="text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                    {sp.percentage}%
                  </span>
                </div>

                <div className="space-y-2.5">
                  {subj.units.map((u) => {
                    const up = getUnitProgress(u);
                    return (
                      <div key={u.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[var(--text-secondary)] truncate pr-2">
                            Unit {u.number}: {u.title}
                          </span>
                          <span className="font-mono text-[11px] text-[var(--text-muted)] shrink-0">
                            {up.completedTopics}/{up.totalTopics}
                          </span>
                        </div>
                        <AnimatedProgressBar
                          value={up.percentage}
                          barClassName={up.isCompleted ? 'bg-emerald-500' : 'bg-blue-500'}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Watch History */}
      <div className="surface-card rounded-xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
          <Clock className="h-4 w-4 text-blue-400" />
          <span>Recent Watch History</span>
        </div>
        {db.watchHistory.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] py-4">
            No lectures watched yet. Open Learning Studio to start watching your playlists.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {db.watchHistory.slice(0, 10).map((w) => (
              <div key={w.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    openInStudio({
                      resourceId: w.resourceId,
                      subjectId: w.subjectId,
                      unitId: w.unitId,
                      lectureIndex: w.playlistIndex,
                      videoId: w.videoId,
                    })
                  }
                  className="text-left font-medium text-[var(--text-primary)] hover:text-blue-400 truncate"
                >
                  {w.title}
                </button>
                <span className="text-[11px] text-[var(--text-muted)] shrink-0">
                  {formatRelativeDate(w.watchedAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
