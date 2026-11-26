import { HttpClient, HttpHeaders } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

interface LoginResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly tokenState = signal(this.tokenSalvo());
  readonly token = this.tokenState.asReadonly();
  readonly autenticado = computed(() => this.tokenState() !== null);

  entrar(usuario: string, senha: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>('/api/auth/login', { usuario, senha }).pipe(
      tap(({ accessToken }) => {
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem('biblioteca-token', accessToken);
        }
        this.tokenState.set(accessToken);
      }),
    );
  }

  encerrar(): void {
    const token = this.tokenState();
    this.limparSessao();
    if (!token) return;

    this.http.post<void>('/api/auth/logout', {}, {
      headers: new HttpHeaders({ Authorization: `Bearer ${token}` }),
    }).subscribe({
      error: (error: unknown) => console.error('Não foi possível encerrar a sessão na API.', error),
    });
  }

  limparSessao(): void {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem('biblioteca-token');
    }
    this.tokenState.set(null);
  }

  private tokenSalvo(): string | null {
    return typeof sessionStorage === 'undefined'
      ? null
      : sessionStorage.getItem('biblioteca-token');
  }
}
