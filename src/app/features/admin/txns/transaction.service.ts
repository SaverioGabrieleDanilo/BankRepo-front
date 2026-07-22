import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { AdminTransaction } from './transaction.model';
import { Page } from '../../../core/services/user.service';

@Injectable({ providedIn: 'root' })
export class TransactionService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  getTransactions(page = 0, size = 20): Observable<Page<AdminTransaction>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<Page<AdminTransaction>>(`${this.baseUrl}/transactions`, { params });
  }
}
