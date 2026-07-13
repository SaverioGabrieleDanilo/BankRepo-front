import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface RegisterRequest {
  username: string;
  password: string;
  firstName: string;
  lastName: string;
  email: string;
  dateOfBirth: string; // formato ISO yyyy-MM-dd
}

/**
 * Il login non passa piu' di qui: e' un redirect a Keycloak (vedi
 * core/auth/keycloak.service.ts), non una chiamata HTTP al backend.
 * register() resta: la creazione dell'utente e' comunque una POST al
 * backend, che a sua volta parla con Keycloak lato server.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  register(request: RegisterRequest): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/utenti/registra`, request);
  }
}
