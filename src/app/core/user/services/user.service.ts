import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private http = inject(HttpClient);
  private readonly baseUrl = 'http://localhost:8080/api/user';
  
  // Signal pronto per salvare le info dell'utente loggato (es. Nome, Ruolo)
  readonly currentUser = signal<any>(null);
}