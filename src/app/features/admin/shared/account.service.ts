import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AccountStats, AdminAccount } from './account.model';
import { PageResponse } from '../users/user.model';

@Injectable({ providedIn: 'root' })
export class AccountService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  getAccounts(page = 0, size = 200): Observable<PageResponse<AdminAccount>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<PageResponse<AdminAccount>>(`${this.baseUrl}/conti`, { params });
  }

  getStats(): Observable<AccountStats> {
    return this.http.get<AccountStats>(`${this.baseUrl}/conti/stats`);
  }

  approveAccount(id: number, approved: boolean): Observable<unknown> {
    return this.http.patch(`${this.baseUrl}/conti/${id}/approve`, { approved });
  }

  changeStatus(id: number, status: AdminAccount['status']): Observable<AdminAccount> {
    return this.http.patch<AdminAccount>(`${this.baseUrl}/conti/${id}/status`, { status });
  }
}
