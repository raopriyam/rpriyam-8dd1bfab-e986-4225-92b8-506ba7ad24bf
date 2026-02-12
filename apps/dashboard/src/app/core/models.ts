export type RoleName = 'Owner' | 'Admin' | 'Viewer';

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';

export interface UserProfile {
  id: string;
  email: string;
  organizationId: string;
  roleName: RoleName;
}

export interface LoginResponse {
  accessToken: string;
  user: UserProfile;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  category: string;
  order: number;
  createdById: string;
  organizationId: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  userId: string | null;
  action: string;
  resource: string;
  details: Record<string, unknown> | null;
  timestamp: string;
  user?: {
    id: string;
    email: string;
  } | null;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
}
