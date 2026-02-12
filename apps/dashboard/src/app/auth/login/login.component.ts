import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent {
  private readonly formBuilder = inject(FormBuilder);

  readonly form = this.formBuilder.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  errorMessage = '';
  isSubmitting = false;
  mode: 'login' | 'signup' = 'login';

  constructor(
    private readonly authService: AuthService,
    private readonly router: Router,
  ) {}

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { email, password } = this.form.getRawValue();
    this.errorMessage = '';
    this.isSubmitting = true;

    if (this.mode === 'signup') {
      const emailValue = (email ?? '').trim();
      const passwordValue = password ?? '';

      if (!/@acme\.com$/i.test(emailValue)) {
        this.isSubmitting = false;
        this.errorMessage = 'follow the required format with acme.com email';
        return;
      }

      if (!/^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/.test(passwordValue)) {
        this.isSubmitting = false;
        this.errorMessage = "password reuirements do't match";
        return;
      }

      this.authService.register(emailValue, passwordValue).subscribe({
        next: () => {
          this.isSubmitting = false;
          this.mode = 'login';
          this.errorMessage = '';
          this.router.navigate(['/login']);
          alert('new user created succesfully');
        },
        error: (err) => {
          this.isSubmitting = false;
          const message = Array.isArray(err?.error?.message)
            ? err.error.message.join(' ')
            : err?.error?.message;

          if (typeof message === 'string') {
            if (message.includes('Email must be an @acme.com address')) {
              this.errorMessage = 'follow the required format with acme.com email';
              return;
            }
            if (message.includes('Password must be at least 8 characters and alphanumeric')) {
              this.errorMessage = "password reuirements do't match";
              return;
            }
          }

          this.errorMessage =
            message ??
            'Unable to register. Use an @acme.com email and alphanumeric password.';
        },
      });
      return;
    }

    const emailValue = (email ?? '').trim();
    const passwordValue = password ?? '';

    if (!emailValue || !passwordValue) {
      this.isSubmitting = false;
      this.errorMessage = 'Invalid email or password.';
      this.form.reset({ email: '', password: '' });
      return;
    }

    this.authService.login(emailValue, passwordValue).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.router.navigate(['/tasks']);
      },
      error: () => {
        this.isSubmitting = false;
        this.errorMessage = 'Invalid email or password.';
        this.form.reset({ email: '', password: '' });
      },
    });
  }

  switchMode(mode: 'login' | 'signup') {
    this.mode = mode;
    this.errorMessage = '';
  }
}
