import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('stores token and user on login', () => {
    service.login('owner@acme.com', 'password123').subscribe();

    const req = httpMock.expectOne('http://localhost:3333/api/auth/login');
    expect(req.request.method).toBe('POST');

    req.flush({
      accessToken: 'test.token.value',
      user: {
        id: 'user-1',
        email: 'owner@acme.com',
        organizationId: 'org-1',
        roleName: 'Owner',
      },
    });

    expect(service.token).toBe('test.token.value');
    expect(service.currentUser?.email).toBe('owner@acme.com');
  });
});
