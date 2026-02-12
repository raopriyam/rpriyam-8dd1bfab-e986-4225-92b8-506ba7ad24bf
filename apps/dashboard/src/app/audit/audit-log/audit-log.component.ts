import {
  Component,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  DestroyRef,
  PLATFORM_ID,
  inject,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { AuditService } from '../../core/audit.service';
import { AuthService } from '../../core/auth.service';
import { AuditLog } from '../../core/models';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-audit-log',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './audit-log.component.html',
  styleUrl: './audit-log.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuditLogComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  readonly filters = this.formBuilder.group({
    action: [''],
    startDate: [''],
    endDate: [''],
  });

  logs: AuditLog[] = [];
  total = 0;
  errorMessage = '';

  constructor(
    private readonly auditService: AuditService,
    private readonly authService: AuthService,
    private readonly cdr: ChangeDetectorRef,
    private readonly destroyRef: DestroyRef,
  ) {
    this.authService.ensureUserFromStorage();

    if (this.isBrowser) {
      this.authService.user$
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((user) => {
          if (!user) {
            this.logs = [];
            this.total = 0;
            this.errorMessage = '';
            this.cdr.markForCheck();
            return;
          }

          this.loadLogs();
        });
    }
  }

  get canView(): boolean {
    const user = this.authService.currentUser;
    return this.authService.canViewAudit(user);
  }

  get canDelete(): boolean {
    return this.authService.currentUser?.roleName === 'Owner';
  }

  loadLogs(): void {
    if (!this.canView) {
      this.errorMessage = 'You do not have access to audit logs.';
      this.cdr.markForCheck();
      return;
    }

    const { action, startDate, endDate } = this.filters.getRawValue();
    this.auditService
      .loadLogs({
        action: action || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        limit: 100,
      })
      .subscribe({
        next: (response) => {
          this.logs = response.logs;
          this.total = response.total;
          this.cdr.markForCheck();
        },
        error: () => {
          this.errorMessage = 'Unable to load audit logs.';
          this.cdr.markForCheck();
        },
      });
  }

  deleteLog(log: AuditLog): void {
    if (!this.canDelete) {
      return;
    }

    if (!confirm('Delete this audit log entry?')) {
      return;
    }

    this.auditService.deleteLog(log.id).subscribe({
      next: () => {
        this.logs = this.logs.filter((item) => item.id !== log.id);
        this.total = Math.max(0, this.total - 1);
        this.cdr.markForCheck();
      },
      error: () => {
        this.errorMessage = 'Unable to delete audit log.';
        this.cdr.markForCheck();
      },
    });
  }
}
