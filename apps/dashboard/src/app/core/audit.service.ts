import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuditLog } from './models';

interface AuditLogResponse {
  logs: AuditLog[];
  total: number;
}

@Injectable({ providedIn: 'root' })
export class AuditService {
  constructor(private readonly http: HttpClient) {}

  loadLogs(params?: {
    action?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
  }): Observable<AuditLogResponse> {
    let httpParams = new HttpParams();
    if (params?.action) {
      httpParams = httpParams.set('action', params.action);
    }
    if (params?.startDate) {
      httpParams = httpParams.set('startDate', params.startDate);
    }
    if (params?.endDate) {
      httpParams = httpParams.set('endDate', params.endDate);
    }
    if (params?.limit) {
      httpParams = httpParams.set('limit', String(params.limit));
    }

    return this.http.get<AuditLogResponse>(`${environment.apiUrl}/audit-log`, {
      params: httpParams,
    });
  }

  deleteLog(id: string) {
    return this.http.delete(`${environment.apiUrl}/audit-log/${id}`);
  }
}
