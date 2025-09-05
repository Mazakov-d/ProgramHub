// User types
export interface User {
  id: string;
  email: string;
  name: string;
  bio?: string;
  avatarUrl?: string;
  createdAt: string;
}

// Program types
export interface Program {
  id: string;
  title: string;
  description: string;
  readme: string;
  isPublic: boolean;
  likes: number;
  createdAt: string;
  ownerId: string;
  parentProgramId?: string;
  folderId?: string;
  owner: {
    id: string;
    name: string;
    email: string;
  };
  folder?: {
    id: string;
    title: string;
  };
  sessions: Session[];
  forks: Program[];
}

// Folder types
export interface Folder {
  id: string;
  title: string;
  readme?: string;
  ownerId: string;
  parentFolderId?: string;
  createdAt: string;
  programs: Program[];
  subFolders: Folder[];
}

// Session types
export interface Session {
  id: string;
  title: string;
  notes?: string;
  duration?: number;
  programId: string;
  createdAt: string;
  program: {
    id: string;
    title: string;
  };
  logs: Log[];
}

// Log types
export interface Log {
  id: string;
  userId: string;
  sessionId: string;
  completed: boolean;
  notes?: string;
  createdAt: string;
  session: {
    id: string;
    title: string;
    program: {
      id: string;
      title: string;
    };
  };
}

// Navigation types
export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  ProgramDetail: { programId: string };
  FolderDetail: { folderId: string };
  CreateProgram: undefined;
  CreateFolder: undefined;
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
  description: string;
  readme: string;
  isPublic: boolean;
  folderId?: string;
}

export interface CreateFolderForm {
  title: string;
  readme?: string;
  parentFolderId?: string;
}
