import {
  Component,
  ChangeDetectionStrategy,
  DestroyRef,
  ChangeDetectorRef,
  inject,
  PLATFORM_ID,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { isPlatformBrowser } from '@angular/common';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  CdkDragDrop,
  CdkDropList,
  CdkDrag,
  CdkDropListGroup,
  moveItemInArray,
  transferArrayItem,
} from '@angular/cdk/drag-drop';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TaskService } from '../../core/task.service';
import { AuthService } from '../../core/auth.service';
import { Task, TaskStatus } from '../../core/models';

@Component({
  selector: 'app-task-board',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    CdkDropList,
    CdkDrag,
    CdkDropListGroup,
  ],
  templateUrl: './task-board.component.html',
  styleUrl: './task-board.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskBoardComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  readonly statusOrder: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'DONE'];
  readonly statusLabels: Record<TaskStatus, string> = {
    TODO: 'To do',
    IN_PROGRESS: 'In progress',
    DONE: 'Done',
  };

  readonly filters = this.formBuilder.group({
    status: ['' as TaskStatus | ''],
    category: [''],
  });

  readonly editor = this.formBuilder.group({
    title: ['', [Validators.required, Validators.maxLength(80)]],
    description: [''],
    status: ['TODO' as TaskStatus, [Validators.required]],
    category: ['Work', [Validators.required]],
  });

  tasksByStatus: Record<TaskStatus, Task[]> = {
    TODO: [],
    IN_PROGRESS: [],
    DONE: [],
  };

  isLoading = false;
  errorMessage = '';
  editingTaskId: string | null = null;

  constructor(
    private readonly taskService: TaskService,
    private readonly authService: AuthService,
    private readonly destroyRef: DestroyRef,
    private readonly cdr: ChangeDetectorRef,
  ) {
    this.authService.ensureUserFromStorage();

    this.taskService.tasks$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((tasks) => {
        this.syncBuckets(tasks);
        this.cdr.markForCheck();
      });

    if (this.isBrowser) {
      this.authService.user$
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((user) => {
          if (!user) {
            this.taskService.clearTasks();
            this.cdr.markForCheck();
            return;
          }

          this.loadTasks();
        });
    }
  }

  get canEdit(): boolean {
    const user = this.authService.currentUser;
    return user?.roleName === 'Owner' || user?.roleName === 'Admin';
  }

  loadTasks(): void {
    this.isLoading = true;
    this.errorMessage = '';

    const { status, category } = this.filters.getRawValue();

    this.taskService
      .loadTasks({
        status: status || undefined,
        category: category || undefined,
      })
      .subscribe({
        next: () => {
          this.isLoading = false;
          this.cdr.markForCheck();
        },
        error: () => {
          this.isLoading = false;
          this.errorMessage = 'Unable to load tasks.';
          this.cdr.markForCheck();
        },
      });
  }

  resetFilters(): void {
    this.filters.reset({ status: '', category: '' });
    this.loadTasks();
  }

  editTask(task: Task): void {
    this.editingTaskId = task.id;
    this.editor.setValue({
      title: task.title,
      description: task.description ?? '',
      status: task.status,
      category: task.category,
    });
  }

  cancelEdit(): void {
    this.editingTaskId = null;
    this.editor.reset({ status: 'TODO', category: 'Work' });
  }

  submitTask(): void {
    if (this.editor.invalid) {
      this.editor.markAllAsTouched();
      return;
    }

    const payload = this.editor.getRawValue();
    const normalized = {
      title: payload.title ?? '',
      description: payload.description ?? '',
      status: payload.status ?? 'TODO',
      category: payload.category ?? 'Work',
    };

    this.errorMessage = '';

    if (this.editingTaskId) {
      this.taskService
        .updateTask(this.editingTaskId, normalized)
        .subscribe({
          next: () => {
            this.cancelEdit();
            this.cdr.markForCheck();
          },
          error: () => {
            this.errorMessage = 'Unable to update task.';
            this.cdr.markForCheck();
          },
        });
      return;
    }

    this.taskService.createTask(normalized).subscribe({
      next: () => {
        this.editor.reset({ status: 'TODO', category: 'Work' });
        this.cdr.markForCheck();
      },
      error: () => {
        this.errorMessage = 'Unable to create task.';
        this.cdr.markForCheck();
      },
    });
  }

  deleteTask(task: Task): void {
    if (!confirm('Delete this task?')) {
      return;
    }

    this.taskService.deleteTask(task.id).subscribe({
      error: () => {
        this.errorMessage = 'Unable to delete task.';
        this.cdr.markForCheck();
      },
    });
  }

  drop(event: CdkDragDrop<Task[]>, targetStatus: TaskStatus): void {
    if (!this.canEdit) {
      return;
    }

    const task = event.item.data as Task;
    if (!task) {
      return;
    }

    if (event.previousContainer === event.container) {
      moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
    } else {
      transferArrayItem(
        event.previousContainer.data,
        event.container.data,
        event.previousIndex,
        event.currentIndex,
      );
    }

    task.status = targetStatus;
    task.order = event.currentIndex;

    const updated: Partial<Task> = {
      status: targetStatus,
      order: event.currentIndex,
    };

    this.taskService.updateTask(task.id, updated).subscribe({
      error: () => {
        this.errorMessage = 'Unable to move task.';
        this.cdr.markForCheck();
      },
    });
  }

  trackTask(index: number, task: Task): string {
    return task.id;
  }

  private syncBuckets(tasks: Task[]): void {
    const sorted = [...tasks].sort((a, b) => a.order - b.order);
    this.tasksByStatus = {
      TODO: sorted.filter((task) => task.status === 'TODO'),
      IN_PROGRESS: sorted.filter((task) => task.status === 'IN_PROGRESS'),
      DONE: sorted.filter((task) => task.status === 'DONE'),
    };
  }
}
