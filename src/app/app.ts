import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { ButtonModule } from '@openng/optimus-ui/button';
import { AuthService } from './auth/auth.service';
import { LivroService } from './services/livro';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  imports: [RouterOutlet, RouterLink, ButtonModule]
})
export class App {
  protected readonly auth = inject(AuthService);
  protected readonly livroService = inject(LivroService);
}