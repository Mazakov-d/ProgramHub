export interface User {
  id: string;
  email: string;
  name: string;
  bio?: string;
  avatarUrl?: string;
  createdAt: string;
  token?: string;
}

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
  owner: User;
  plan?: Plan;
  logs?: Log[];
  userLikes: Array<{
    id: string;
    userId: string;
  }>;
}

export interface Plan {
  id: string;
  title: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  ownerId: string;
  owner: User;
  programs: Program[];
}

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
  user: User;
  program: {
    id: string;
    title: string;
    type: string;
  };
}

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

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface ApiError {
  error: string;
  message?: string;
}