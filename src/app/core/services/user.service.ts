import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type UserStatus = 'ACTIVE' | 'SUSPENDED' | 'CLOSED';
export type RegistrationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type Role = 'ADMIN' | 'EMPLOYEE' | 'CUSTOMER';

export interface UserResponse {
  id: number;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  role: Role;
  status: UserStatus;
  registrationStatus: RegistrationStatus;
  createdAt: string;
}

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
}

export interface UserStats {
  activeUsers: number;
}

export interface AdminCreateUserRequest {
  username: string;
  password: string;
  firstName: string;
  lastName: string;
  email: string;
  dateOfBirth: string;
  role: Role;
  openAccount?: boolean;
  initialBalance?: number;
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/users`;

  getMe(): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${this.baseUrl}/me`);
  }

  getById(id: number): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${this.baseUrl}/${id}`);
  }

  // Il filtro per stato e' applicato server-side quando fornito (vedi admin-users.component.ts).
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
