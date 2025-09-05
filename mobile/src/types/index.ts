// User types
export interface User {
  id: string;
  email: string;
  name: string;
  bio?: string;
  avatarUrl?: string;
  createdAt: string;
  token?: string;
}

// Program types
export interface Program {
  id: string;
  title: string;
  description?: string;
  content?: string;
  type: string;
  tags: string[];
  isPublic: boolean;
  likes: number;
  createdAt: string;
  updatedAt: string;
  ownerId: string;
  planId?: string;
  owner: {
    id: string;
    name: string;
    email: string;
  };
  plan?: Plan;
  logs: Log[];
}

// Plan types (renamed from Folder)
export interface Plan {
  id: string;
  title: string;
  description?: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  programs: Program[];
}

// Log types (simplified - no sessionId)
export interface Log {
  id: string;
  userId: string;
  programId: string;
  scheduledFor?: string;
  completed: boolean;
  completedAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  program: {
    id: string;
    title: string;
    type: string;
  };
}

// Navigation types
export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  ProgramDetail: { programId: string };
  PlanDetail: { planId: string };
  CreateProgram: undefined;
  CreatePlan: undefined;
  Settings: undefined;
};

export type MainTabParamList = {
  Profile: undefined;
  Calendar: undefined;
  Search: undefined;
};

// API Response types
export interface ApiResponse<T> {
  data: T;
  error?: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

// Form types
export interface LoginForm {
  email: string;
  password: string;
}

export interface SignupForm {
  email: string;
  password: string;
  name: string;
  bio?: string;
}

export interface CreateProgramForm {
  title: string;
  description?: string;
  content?: string;
  type: string;
  tags: string[];
  isPublic: boolean;
  planId?: string;
}

export interface CreatePlanForm {
  title: string;
  description?: string;
}