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

export interface Achievement {
  id: number;
  title: string;
  category: 'Academic' | 'Tech' | 'Olympiads';
  year: string;
  context?: string;
  impact?: string;
  featured: boolean;
}

export interface AchievementsResponse {
  achievements: Achievement[];
  totalCount: number;
  featuredCount: number;
}

// Logic Stream node types
export interface LogicNode {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  connections: number[];
  label?: string;
  type: 'Default' | 'Project' | 'Skill' | 'Achievement' | 'Connection';
}

export interface NodeUpdateMessage {
  action: 'add' | 'update' | 'remove';
  node: LogicNode;
  timestamp: string;
}

export interface ConnectionMessage {
  connectionId: string;
  action: 'connected' | 'disconnected';
  activeConnections: number;
  timestamp: string;
}
