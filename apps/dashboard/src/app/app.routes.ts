import { Route } from '@angular/router';
import { AuthGuard } from './core/auth.guard';

export const appRoutes: Route[] = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./auth/login/login.component').then(m => m.LoginComponent),
  },
  {
    path: 'tasks',
    canActivate: [AuthGuard],
    loadComponent: () =>
      import('./tasks/task-board/task-board.component').then(
        m => m.TaskBoardComponent
      ),
  },
  {
    path: 'audit',
    canActivate: [AuthGuard],
    loadComponent: () =>
      import('./audit/audit-log/audit-log.component').then(
        m => m.AuditLogComponent
      ),
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
