import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Task, TaskStatus } from './models';

interface TaskListResponse {
  tasks: Task[];
  total: number;
}

@Injectable({ providedIn: 'root' })
export class TaskService {
  private readonly tasksSubject = new BehaviorSubject<Task[]>([]);
  readonly tasks$ = this.tasksSubject.asObservable();

  constructor(private readonly http: HttpClient) {}

  loadTasks(params?: {
    status?: TaskStatus;
    category?: string;
    sortBy?: 'createdAt' | 'title';
    order?: 'ASC' | 'DESC';
  }): Observable<TaskListResponse> {
    let httpParams = new HttpParams();
    if (params?.status) {
      httpParams = httpParams.set('status', params.status);
    }
    if (params?.category) {
      httpParams = httpParams.set('category', params.category);
    }
    if (params?.sortBy) {
      httpParams = httpParams.set('sortBy', params.sortBy);
    }
    if (params?.order) {
      httpParams = httpParams.set('order', params.order);
    }

    return this.http
      .get<TaskListResponse>(`${environment.apiUrl}/tasks`, { params: httpParams })
      .pipe(tap((response) => this.tasksSubject.next(response.tasks)));
  }

  createTask(input: {
    title: string;
    description?: string;
    status: TaskStatus;
    category: string;
  }) {
    return this.http
      .post<Task>(`${environment.apiUrl}/tasks`, input)
      .pipe(
        tap((task) => {
          this.tasksSubject.next([task, ...this.tasksSubject.value]);
        }),
      );
  }

  updateTask(id: string, input: Partial<Task>) {
    return this.http
      .put<Task>(`${environment.apiUrl}/tasks/${id}`, input)
      .pipe(
        tap((updated) => {
          const tasks = this.tasksSubject.value.map((task) =>
            task.id === id ? updated : task,
          );
          this.tasksSubject.next(tasks);
        }),
      );
  }

  deleteTask(id: string) {
    return this.http.delete(`${environment.apiUrl}/tasks/${id}`).pipe(
      tap(() => {
        this.tasksSubject.next(
          this.tasksSubject.value.filter((task) => task.id !== id),
        );
      }),
    );
  }

  clearTasks(): void {
    this.tasksSubject.next([]);
  }
}
