import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LivroService } from '../../services/livro';
import { AvaliacaoEstrelas } from '../avaliacao-estrelas/avaliacao-estrelas';
import { ConfirmarExclusao } from '../confirmar-exclusao/confirmar-exclusao';
import { CardModule } from '@openng/optimus-ui/card';
import { ButtonModule } from '@openng/optimus-ui/button';
import { TagModule } from '@openng/optimus-ui/tag';


@Component({
  selector: 'app-livro-detalhes',
  imports: [RouterLink, DatePipe, AvaliacaoEstrelas, ConfirmarExclusao, CardModule,ButtonModule,TagModule],
  templateUrl: './livro-detalhes.html',
})
export class LivroDetalhes {
  private readonly service = inject(LivroService);
  private readonly router = inject(Router);
  private readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  readonly livro = computed(() => this.service.livros().find((livro) => livro.id === this.id));
  readonly confirmando = signal(false);
  readonly carregando = signal(true);

  constructor() {
    if (!Number.isSafeInteger(this.id) || this.id < 1) {
      this.carregando.set(false);
      return;
    }
    this.service.buscarPorId(this.id).subscribe({
      next: () => this.carregando.set(false),
      error: (error: unknown) => {
        console.error('Não foi possível carregar os detalhes do livro.', error);
        this.carregando.set(false);
      },
    });
  }

  excluir(): void {
    this.service.excluir(this.id).subscribe({
      next: () => void this.router.navigate(['/livros']),
      error: (error: unknown) => console.error('Não foi possível excluir o livro.', error),
    });
  }
}