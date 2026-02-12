import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, map, Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { LoginResponse, RoleName, UserProfile } from './models';

const TOKEN_KEY = 'task-auth-token';
const USER_KEY = 'task-auth-user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly userSubject = new BehaviorSubject<UserProfile | null>(
    this.readUserFromStorage(),
  );

  readonly user$ = this.userSubject.asObservable();

  constructor(private readonly http: HttpClient) {
    if (this.isBrowser() && !this.userSubject.value) {
      this.ensureUserFromStorage();
    }
  }

  ensureUserFromStorage(): void {
    if (!this.isBrowser() || this.userSubject.value) {
      return;
    }

    const restored = this.readUserFromStorage();
    if (restored) {
      this.userSubject.next(restored);
    }
  }

  login(email: string, password: string): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${environment.apiUrl}/auth/login`, {
        email,
        password,
      })
      .pipe(
        tap((response) => {
          if (this.isBrowser()) {
            localStorage.setItem(TOKEN_KEY, response.accessToken);
            localStorage.setItem(USER_KEY, JSON.stringify(response.user));
          }
          this.userSubject.next(response.user);
        }),
      );
  }

  register(email: string, password: string) {
    return this.http.post(`${environment.apiUrl}/auth/register`, {
      email,
      password,
    });
  }

  logout(): void {
    if (this.isBrowser()) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
    this.userSubject.next(null);
  }

  get token(): string | null {
    if (!this.isBrowser()) {
      return null;
    }
    return localStorage.getItem(TOKEN_KEY);
  }

  get currentUser(): UserProfile | null {
    return this.userSubject.value;
  }

  isAuthenticated(): boolean {
    return Boolean(this.token);
  }

  canViewAudit(user: UserProfile | null): boolean {
    return user?.roleName === 'Owner' || user?.roleName === 'Admin';
  }

  roleRank(role?: RoleName): number {
    if (!role) {
      return 0;
    }

    return role === 'Owner' ? 3 : role === 'Admin' ? 2 : 1;
  }

  private readUserFromStorage(): UserProfile | null {
    if (!this.isBrowser()) {
      return null;
    }
    const userRaw = localStorage.getItem(USER_KEY);
    if (userRaw) {
      try {
        return JSON.parse(userRaw) as UserProfile;
      } catch {
        return null;
      }
    }

    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      return null;
    }

    const payload = this.parseJwt(token);
    if (!payload) {
      return null;
    }

    return {
      id: payload.sub,
      email: payload.email,
      organizationId: payload.organizationId,
      roleName: payload.roleName as RoleName,
    };
  }

  private parseJwt(token: string): {
    sub: string;
    email: string;
    organizationId: string;
    roleName: string;
  } | null {
    try {
      const payload = token.split('.')[1];
      const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
      const decoded = this.decodeBase64(normalized);
      return JSON.parse(decoded) as {
        sub: string;
        email: string;
        organizationId: string;
        roleName: string;
      };
    } catch {
      return null;
    }
  }

  private isBrowser(): boolean {
    return typeof window !== 'undefined' && typeof localStorage !== 'undefined';
  }

  private decodeBase64(value: string): string {
    if (typeof atob !== 'undefined') {
      return atob(value);
    }

    return Buffer.from(value, 'base64').toString('utf-8');
  }
}
