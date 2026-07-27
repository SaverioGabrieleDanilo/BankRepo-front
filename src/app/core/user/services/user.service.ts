import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AdminCreateUserRequest, Page, UserResponse, UserStats, UserStatus, RegistrationStatus } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/users`;

  getMe(): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${this.baseUrl}/me`);
  }

  getPaginated(page = 0, size = 20, status?: UserStatus): Observable<Page<UserResponse>> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<Page<UserResponse>>(this.baseUrl, { params });
  }

  updateStatus(id: number, status: UserStatus): Observable<UserResponse> {
    return this.http.patch<UserResponse>(`${this.baseUrl}/${id}/status`, { status });
  }

  updateRegistrationStatus(id: number, registrationStatus: RegistrationStatus): Observable<UserResponse> {
    return this.http.patch<UserResponse>(`${this.baseUrl}/${id}/registration-status`, { registrationStatus });
  }

  getStats(): Observable<UserStats> {
    return this.http.get<UserStats>(`${this.baseUrl}/stats`);
  }

  create(request: AdminCreateUserRequest): Observable<UserResponse> {
    return this.http.post<UserResponse>(`${this.baseUrl}/admin/create`, request);
  }
}
