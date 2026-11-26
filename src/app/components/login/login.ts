import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, isDevMode, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CardModule } from '@openng/optimus-ui/card';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { AuthService } from '../../auth/auth.service';

@Component({
  selector: 'app-login',
  imports: [CardModule, ButtonModule, InputTextModule],
  templateUrl: './login.html',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly usuario = signal('');
  readonly senha = signal('');
  readonly carregando = signal(false);
  readonly erro = signal<string | null>(null);
  readonly mostrarCredenciaisDemo = isDevMode();

  atualizarUsuario(event: Event): void {
    if (event.target instanceof HTMLInputElement) this.usuario.set(event.target.value);
  }

  atualizarSenha(event: Event): void {
    if (event.target instanceof HTMLInputElement) this.senha.set(event.target.value);
  }

  entrar(event: SubmitEvent): void {
    event.preventDefault();
    this.erro.set(null);
    this.carregando.set(true);
    this.auth.entrar(this.usuario().trim(), this.senha()).subscribe({
      next: () => {
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        const destino = returnUrl?.startsWith('/') && !returnUrl.startsWith('//')
          ? returnUrl
          : '/livros';
        void this.router.navigateByUrl(destino);
      },
      error: (error: unknown) => {
        this.erro.set(error instanceof HttpErrorResponse
          ? error.error?.message ?? 'Não foi possível conectar à API. Inicie o projeto com npm start.'
          : 'Ocorreu um erro ao entrar.');
        this.carregando.set(false);
      },
      complete: () => this.carregando.set(false),
    });
  }
}
