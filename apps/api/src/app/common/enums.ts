export enum RoleName {
  Owner = 'Owner',
  Admin = 'Admin',
  Viewer = 'Viewer',
}

export enum TaskStatus {
  Todo = 'TODO',
  InProgress = 'IN_PROGRESS',
  Done = 'DONE',
}

export enum AuditAction {
  LoginSuccess = 'LOGIN_SUCCESS',
  LoginFailed = 'LOGIN_FAILED',
  UserRegister = 'USER_REGISTER',
  TaskCreate = 'TASK_CREATE',
  TaskUpdate = 'TASK_UPDATE',
  TaskDelete = 'TASK_DELETE',
  PermissionDenied = 'PERMISSION_DENIED',
}
