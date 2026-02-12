import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { LoginComponent } from './login.component';
import { AuthService } from '../../core/auth.service';

class AuthServiceMock {
  login() {
    return of({
      accessToken: 'token',
      user: {
        id: '1',
        email: 'owner@acme.com',
        organizationId: 'org-1',
        roleName: 'Owner',
      },
    });
  }
}

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let component: LoginComponent;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useClass: AuthServiceMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.returnValue(Promise.resolve(true));
  });

  it('submits login and navigates', () => {
    component.form.setValue({
      email: 'owner@acme.com',
      password: 'password123',
    });

    component.submit();
    expect(router.navigate).toHaveBeenCalledWith(['/tasks']);
  });

  it('shows error on failed login', () => {
    const authService = TestBed.inject(AuthService);
    spyOn(authService, 'login').and.returnValue(throwError(() => new Error('fail')));

    component.form.setValue({
      email: 'owner@acme.com',
      password: 'bad',
    });

    component.submit();
    expect(component.errorMessage).toBe('Invalid email or password.');
  });
});
