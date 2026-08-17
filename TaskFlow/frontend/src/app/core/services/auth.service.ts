import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginResponse, UserRole } from '../../shared/models/models';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private readonly TOKEN_KEY = 'taskflow_token';
  private readonly USER_KEY = 'taskflow_user';

  currentUser = signal<LoginResponse | null>(this.getStoredUser());

  login(username: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, { username, password }).pipe(
      tap(res => {
        if ((res.role as any) === 0 || (res.role as any) === '0') res.role = 'ADMIN';
        if ((res.role as any) === 1 || (res.role as any) === '1') res.role = 'EMPLOYEE';
        localStorage.setItem(this.TOKEN_KEY, res.token);
        localStorage.setItem(this.USER_KEY, JSON.stringify(res));
        this.currentUser.set(res);
      })
    );
  }

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  getRole(): UserRole | null {
    const rawRole = this.currentUser()?.role;
    if ((rawRole as any) === 0 || (rawRole as any) === '0' || rawRole === 'ADMIN') return 'ADMIN';
    if ((rawRole as any) === 1 || (rawRole as any) === '1' || rawRole === 'EMPLOYEE') return 'EMPLOYEE';
    return (rawRole as unknown as UserRole) || null;
  }

  isAdmin(): boolean {
    return this.getRole() === 'ADMIN';
  }

  private getStoredUser(): LoginResponse | null {
    const data = localStorage.getItem(this.USER_KEY);
    if (!data) return null;
    try {
      const user = JSON.parse(data);
      if (user.role === 0 || user.role === '0') user.role = 'ADMIN';
      if (user.role === 1 || user.role === '1') user.role = 'EMPLOYEE';
      return user;
    } catch {
      return null;
    }
  }
}
