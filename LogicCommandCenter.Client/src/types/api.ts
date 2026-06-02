// API Types matching backend models

export interface GtdMetrics {
  tasksCompleted: number;
  totalTasks: number;
  velocityPercentage: number;
  averageVelocity: number;
  syncStatus: string;
  lastSync: string;
}

export interface WorkoutLog {
  id: number;
  date: string;
  description: string;
  durationMinutes: number;
  impression: string;
}

export interface GymStatus {
  currentStreak: number;
  sleepQuality: number;
  recoveryPercentage: number;
  status: string;
  recentWorkouts: WorkoutLog[];
}

export interface SystemMetrics {
  activeProjects: number;
  codeCommits: number;
  uptimePercentage: number;
  commitTrend: string;
  projectTrend: string;
}

export interface SystemStatusResponse {
  gtd: GtdMetrics;
  gym: GymStatus;
  system: SystemMetrics;
  timestamp: string;
}
