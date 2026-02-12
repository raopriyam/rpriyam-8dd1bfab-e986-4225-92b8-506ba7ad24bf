import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TaskBoardComponent } from './task-board.component';
import { TaskService } from '../../core/task.service';
import { AuthService } from '../../core/auth.service';
import { of } from 'rxjs';

class TaskServiceMock {
  tasks$ = of([]);
  loadTasks() {
    return of({ tasks: [], total: 0 });
  }
  createTask() {
    return of({});
  }
  updateTask() {
    return of({});
  }
  deleteTask() {
    return of({});
  }
}

class AuthServiceMock {
  currentUser = { roleName: 'Owner' };
}

describe('TaskBoardComponent', () => {
  let fixture: ComponentFixture<TaskBoardComponent>;
  let component: TaskBoardComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TaskBoardComponent],
      providers: [
        { provide: TaskService, useClass: TaskServiceMock },
        { provide: AuthService, useClass: AuthServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TaskBoardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('creates component', () => {
    expect(component).toBeTruthy();
  });
});
