import React, { useEffect, useState } from 'react';
import { Award, Calendar, CheckCircle2, Pause, Play, Plus, Repeat, RotateCcw, Route, Timer, Trash2 } from 'lucide-react';
import { useStudyHub } from '../context/StudyHubContext';
import { formatDateTime, todayIsoDate } from '../utils/id';
import { getOverallProgress } from '../utils/progress';

export const PomodoroPage: React.FC = () => {
  const { db, recordStudySession, studySessions, pushNotification } = useStudyHub();
  const [workMins, setWorkMins] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [subjectId, setSubjectId] = useState(db.subjects[0]?.id || '');

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          const now = new Date().toISOString();
          void recordStudySession({
            subjectId,
            mode: 'pomodoro',
            durationMinutes: workMins,
            startedAt: new Date(Date.now() - workMins * 60000).toISOString(),
            endedAt: now,
          });
          pushNotification('Focus Session Complete', `Logged ${workMins} minutes of study.`, 'success');
          return workMins * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running, workMins, subjectId, recordStudySession, pushNotification]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="w-full px-4 sm:px-6 py-5 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[var(--text-primary)]">Pomodoro & Focus Timer</h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          Timed study sessions automatically log to your Study History and Activity Streak.
        </p>
      </div>

      <div className="surface-card rounded-2xl p-8 text-center space-y-5">
        <div className="flex justify-center gap-2">
          {[15, 25, 45, 60].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setRunning(false);
                setWorkMins(m);
                setSecondsLeft(m * 60);
              }}
              className={`h-8 px-3 rounded-full text-xs font-medium ${
                workMins === m
                  ? 'bg-blue-600 text-white'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              {m} min
            </button>
          ))}
        </div>

        <div className="text-6xl sm:text-7xl font-bold font-mono tabular-nums tracking-tight text-[var(--text-primary)]">
          {mins}:{secs}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="h-10 px-3 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs"
          >
            {db.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.shortName} — {s.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-2 h-10 px-6 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium"
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
            {running ? 'Pause' : 'Start Focus'}
          </button>

          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setSecondsLeft(workMins * 60);
            }}
            className="h-10 w-10 rounded-full border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-secondary)]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="surface-card rounded-xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Timer className="h-4 w-4 text-blue-400" />
          <span>Logged Focus Sessions ({studySessions.length})</span>
        </div>
        {studySessions.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">Complete a timer session to log it here.</p>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {studySessions.slice(0, 8).map((s) => {
              const subj = db.subjects.find((x) => x.id === s.subjectId);
              return (
                <div key={s.id} className="py-2 flex justify-between text-xs">
                  <span>
                    {subj?.shortName || 'Study'} · {s.durationMinutes} min
                  </span>
                  <span className="text-[var(--text-muted)]">{formatDateTime(s.endedAt)}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export const RevisionAndExamsPage: React.FC = () => {
  const { examSchedule, addExam, deleteExam, revisions, addRevision, toggleRevision, deleteRevision } =
    useStudyHub();
  const [exTitle, setExTitle] = useState('');
  const [exDate, setExDate] = useState(todayIsoDate());
  const [exType, setExType] = useState<'Mid-Sem' | 'End-Sem' | 'Assignment' | 'Quiz' | 'Lab'>('End-Sem');
  const [revTitle, setRevTitle] = useState('');
  const [revDate, setRevDate] = useState(todayIsoDate());

  const daysUntil = (iso: string) => {
    const diff = Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
    return diff >= 0 ? `${diff}d left` : 'Past';
  };

  return (
    <div className="w-full px-4 sm:px-6 py-5 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[var(--text-primary)]">
          Exam Countdowns & Revision Reminders
        </h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          Track exam dates, assignment deadlines, and spaced-repetition revision tasks.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Exams & Deadlines */}
        <div className="surface-card rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Calendar className="h-4 w-4 text-rose-400" />
            <span>Exam & Assignment Countdowns</span>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!exTitle.trim()) return;
              await addExam({ title: exTitle.trim(), examDate: exDate, type: exType });
              setExTitle('');
            }}
            className="flex flex-wrap gap-2"
          >
            <input
              required
              value={exTitle}
              onChange={(e) => setExTitle(e.target.value)}
              placeholder="Exam or assignment name..."
              className="flex-1 min-w-[160px] h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs"
            />
            <input
              type="date"
              value={exDate}
              onChange={(e) => setExDate(e.target.value)}
              className="h-9 px-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs"
            />
            <select
              value={exType}
              onChange={(e) => setExType(e.target.value as typeof exType)}
              className="h-9 px-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs"
            >
              <option value="End-Sem">End-Sem</option>
              <option value="Mid-Sem">Mid-Sem</option>
              <option value="Assignment">Assignment</option>
              <option value="Lab">Lab</option>
            </select>
            <button type="submit" className="h-9 px-3.5 rounded-lg bg-blue-600 text-white text-xs font-medium">
              Add
            </button>
          </form>

          <div className="space-y-2">
            {examSchedule.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-4">No exams or deadlines added yet.</p>
            ) : (
              examSchedule.map((ex) => (
                <div key={ex.id} className="flex items-center justify-between p-3 rounded-lg bg-[var(--bg-elevated)] text-xs">
                  <div>
                    <div className="font-semibold">{ex.title}</div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {ex.type} · {ex.examDate}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-rose-500/15 text-rose-400 px-2.5 py-0.5 font-mono text-[11px]">
                      {daysUntil(ex.examDate)}
                    </span>
                    <button type="button" onClick={() => void deleteExam(ex.id)} className="text-[var(--text-muted)] hover:text-rose-400">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Revision Reminders */}
        <div className="surface-card rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Repeat className="h-4 w-4 text-violet-400" />
            <span>Revision Queue</span>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!revTitle.trim()) return;
              await addRevision({
                title: revTitle.trim(),
                dueDate: revDate,
                intervalDays: 3,
                completed: false,
              });
              setRevTitle('');
            }}
            className="flex flex-wrap gap-2"
          >
            <input
              required
              value={revTitle}
              onChange={(e) => setRevTitle(e.target.value)}
              placeholder="Topic to revise..."
              className="flex-1 min-w-[160px] h-9 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs"
            />
            <input
              type="date"
              value={revDate}
              onChange={(e) => setRevDate(e.target.value)}
              className="h-9 px-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs"
            />
            <button type="submit" className="h-9 px-3.5 rounded-lg bg-blue-600 text-white text-xs font-medium">
              Add
            </button>
          </form>

          <div className="space-y-2">
            {revisions.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-4">No revision reminders scheduled.</p>
            ) : (
              revisions.map((r) => (
                <div key={r.id} className="flex items-center justify-between p-3 rounded-lg bg-[var(--bg-elevated)] text-xs">
                  <button type="button" onClick={() => void toggleRevision(r.id)} className="flex items-center gap-2 text-left">
                    <CheckCircle2 className={`h-4 w-4 ${r.completed ? 'text-emerald-400' : 'text-[var(--text-muted)]'}`} />
                    <span className={r.completed ? 'line-through text-[var(--text-muted)]' : ''}>
                      {r.title} ({r.dueDate})
                    </span>
                  </button>
                  <button type="button" onClick={() => void deleteRevision(r.id)} className="text-[var(--text-muted)] hover:text-rose-400">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const AchievementsPage: React.FC = () => {
  const { db, studySessions, flashcards, quizzes } = useStudyHub();
  const overall = getOverallProgress(db.subjects, db.resources);

  const badges = [
    { title: 'First Topic Mastered', unlocked: overall.completedTopics >= 1, desc: 'Complete at least 1 syllabus topic' },
    { title: 'Unit Finisher', unlocked: overall.completedUnits >= 1, desc: 'Complete all topics in a syllabus unit' },
    { title: 'Deep Focus', unlocked: studySessions.length >= 1, desc: 'Finish a Pomodoro or focus timer session' },
    { title: 'Note Taker', unlocked: db.notes.length >= 3, desc: 'Save 3+ study notes' },
    { title: 'Quiz Challenger', unlocked: quizzes.length >= 1, desc: 'Complete an AI-generated quiz' },
    { title: 'Flashcard Builder', unlocked: flashcards.length >= 5, desc: 'Create 5+ flashcards' },
  ];

  return (
    <div className="w-full px-4 sm:px-6 py-5 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[var(--text-primary)]">Achievements & Activity Heatmap</h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          Earned strictly from your real completed topics, sessions, notes, and quizzes.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {badges.map((b) => (
          <div
            key={b.title}
            className={`surface-card rounded-xl p-4 flex items-start gap-3 ${
              b.unlocked ? 'border-amber-500/40' : 'opacity-55'
            }`}
          >
            <div
              className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 ${
                b.unlocked ? 'bg-amber-500/20 text-amber-400' : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
              }`}
            >
              <Award className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-[var(--text-primary)]">{b.title}</div>
              <div className="text-xs text-[var(--text-secondary)] mt-0.5">{b.desc}</div>
              <div className="mt-1.5 text-[10px] font-mono uppercase text-amber-400">
                {b.unlocked ? 'Unlocked' : 'Locked'}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Activity Days */}
      <div className="surface-card rounded-xl p-5 space-y-3">
        <div className="text-sm font-semibold">Recent Study Activity Days ({db.activityDays.length})</div>
        {db.activityDays.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">Watch lectures or finish Pomodoro sessions to build your heatmap.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {db.activityDays.map((d) => (
              <div key={d.date} className="rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1.5 text-xs">
                <div className="font-mono text-[11px] text-emerald-300">{d.date}</div>
                <div className="text-[10px] text-[var(--text-secondary)]">
                  {d.minutesWatched}m · {d.lecturesCompleted} lectures
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const CoursesPage: React.FC = () => {
  const { db, learningPaths, addLearningPath, toggleLearningPathStep, deleteLearningPath } = useStudyHub();
  const [title, setTitle] = useState('');
  const [stepsText, setStepsText] = useState('');
  const [subjId, setSubjId] = useState(db.subjects[0]?.id || '');

  return (
    <div className="w-full px-4 sm:px-6 py-5 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[var(--text-primary)]">Courses & Custom Learning Paths</h1>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
          Build step-by-step study roadmaps and track milestones across your semester.
        </p>
      </div>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!title.trim() || !stepsText.trim()) return;
          const steps = stepsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
            .map((s, idx) => ({ id: `st_${idx}_${Date.now()}`, title: s, completed: false }));
          await addLearningPath({ title: title.trim(), subjectId: subjId, steps });
          setTitle('');
          setStepsText('');
        }}
        className="surface-card rounded-xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-2.5"
      >
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Learning path title (e.g., 30-Day ML Foundation)"
          className="h-9.5 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs"
        />
        <input
          required
          value={stepsText}
          onChange={(e) => setStepsText(e.target.value)}
          placeholder="Milestones (comma separated)"
          className="sm:col-span-2 h-9.5 px-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs"
        />
        <div className="flex gap-2">
          <select
            value={subjId}
            onChange={(e) => setSubjId(e.target.value)}
            className="flex-1 h-9.5 px-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs"
          >
            {db.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.shortName}
              </option>
            ))}
          </select>
          <button type="submit" className="inline-flex items-center gap-1 px-3.5 h-9.5 rounded-lg bg-blue-600 text-white text-xs font-medium">
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {learningPaths.length === 0 ? (
          <div className="md:col-span-2 surface-card rounded-xl py-14 text-center">
            <Route className="h-8 w-8 text-[var(--text-muted)] mx-auto mb-2" />
            <p className="text-sm font-medium">No custom learning paths yet</p>
          </div>
        ) : (
          learningPaths.map((lp) => (
            <div key={lp.id} className="surface-card rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">{lp.title}</h3>
                <button type="button" onClick={() => void deleteLearningPath(lp.id)} className="text-[var(--text-muted)] hover:text-rose-400">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="space-y-1.5">
                {lp.steps.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => void toggleLearningPathStep(lp.id, st.id)}
                    className="w-full flex items-center gap-2 text-left p-2 rounded-lg bg-[var(--bg-elevated)] text-xs"
                  >
                    <CheckCircle2 className={`h-4 w-4 shrink-0 ${st.completed ? 'text-emerald-400' : 'text-[var(--text-muted)]'}`} />
                    <span className={st.completed ? 'line-through text-[var(--text-muted)]' : ''}>{st.title}</span>
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
