import type { StudyActivityDay, Subject, Unit, YouTubeResource } from '../types/studyhub';

export interface UnitProgress {
  totalTopics: number;
  completedTopics: number;
  inProgressTopics: number;
  percentage: number;
  isCompleted: boolean;
}

export interface SubjectProgress {
  totalUnits: number;
  completedUnits: number;
  totalTopics: number;
  completedTopics: number;
  inProgressTopics: number;
  percentage: number;
}

export function getUnitProgress(unit: Unit): UnitProgress {
  const totalTopics = unit.topics.length;
  if (totalTopics === 0) {
    return { totalTopics: 0, completedTopics: 0, inProgressTopics: 0, percentage: 0, isCompleted: false };
  }
  const completedTopics = unit.topics.filter((t) => t.status === 'completed').length;
  const inProgressTopics = unit.topics.filter((t) => t.status === 'in_progress').length;
  const percentage = Math.round((completedTopics / totalTopics) * 100);
  return {
    totalTopics,
    completedTopics,
    inProgressTopics,
    percentage,
    isCompleted: completedTopics === totalTopics,
  };
}

export function getSubjectProgress(subject: Subject): SubjectProgress {
  const totalUnits = subject.units.length;
  let completedUnits = 0;
  let totalTopics = 0;
  let completedTopics = 0;
  let inProgressTopics = 0;

  for (const unit of subject.units) {
    const up = getUnitProgress(unit);
    if (up.isCompleted && up.totalTopics > 0) completedUnits += 1;
    totalTopics += up.totalTopics;
    completedTopics += up.completedTopics;
    inProgressTopics += up.inProgressTopics;
  }

  const percentage = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  return {
    totalUnits,
    completedUnits,
    totalTopics,
    completedTopics,
    inProgressTopics,
    percentage,
  };
}

export function getOverallProgress(subjects: Subject[], resources: YouTubeResource[]) {
  let totalUnits = 0;
  let completedUnits = 0;
  let totalTopics = 0;
  let completedTopics = 0;

  for (const subj of subjects) {
    const sp = getSubjectProgress(subj);
    totalUnits += sp.totalUnits;
    completedUnits += sp.completedUnits;
    totalTopics += sp.totalTopics;
    completedTopics += sp.completedTopics;
  }

  const completedLectures = resources.reduce(
    (sum, res) => sum + res.lectures.filter((l) => l.completed).length,
    0
  );

  const percentage = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  return {
    totalSubjects: subjects.length,
    totalUnits,
    completedUnits,
    totalTopics,
    completedTopics,
    completedLectures,
    percentage,
  };
}

export function calculateLearningStreak(activityDays: StudyActivityDay[]): number {
  if (!activityDays.length) return 0;
  const activeSet = new Set(
    activityDays
      .filter((d) => d.minutesWatched > 0 || d.lecturesCompleted > 0)
      .map((d) => d.date)
  );
  if (activeSet.size === 0) return 0;

  let streak = 0;
  const cursor = new Date();
  for (let i = 0; i < 365; i++) {
    const y = cursor.getFullYear();
    const m = String(cursor.getMonth() + 1).padStart(2, '0');
    const d = String(cursor.getDate()).padStart(2, '0');
    const iso = `${y}-${m}-${d}`;
    if (activeSet.has(iso)) {
      streak += 1;
    } else if (i > 0) {
      break;
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
