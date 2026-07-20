import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AdminUser, PageResponse, UserStats, UserStatus } from './user.model';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  getUsers(page = 0, size = 50, status?: UserStatus): Observable<PageResponse<AdminUser>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<PageResponse<AdminUser>>(`${this.baseUrl}/utenti`, { params });
  }

  changeStatus(id: number, status: UserStatus): Observable<AdminUser> {
    return this.http.patch<AdminUser>(`${this.baseUrl}/utenti/${id}/status`, { status });
  }

  getStats(): Observable<UserStats> {
    return this.http.get<UserStats>(`${this.baseUrl}/utenti/stats`);
  }
}
