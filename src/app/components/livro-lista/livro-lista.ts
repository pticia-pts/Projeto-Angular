import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Livro } from '../../models/livro';
import { CardModule } from '@openng/optimus-ui/card';
import { ButtonModule } from '@openng/optimus-ui/button';
import { TagModule } from '@openng/optimus-ui/tag';
import { LivroService } from '../../services/livro';
import { AvaliacaoEstrelas } from '../avaliacao-estrelas/avaliacao-estrelas';
import { ConfirmarExclusao } from '../confirmar-exclusao/confirmar-exclusao';
import { LivroFiltros } from '../livro-filtros/livro-filtros';
import { LivroResumo } from '../livro-resumo/livro-resumo';


@Component({
  selector: 'app-livro-lista',
  imports: [RouterLink, DatePipe, AvaliacaoEstrelas, ConfirmarExclusao, LivroFiltros, LivroResumo, CardModule, ButtonModule, TagModule],
  templateUrl: './livro-lista.html',
})
export class LivroLista implements OnInit {
  protected readonly service = inject(LivroService);

  readonly livros = computed(() => {
    const termo = this.termo().trim().toLocaleLowerCase();
    const leitura = this.filtroLeitura();
    return this.service.livros().filter((livro) => {
      const correspondeAoTermo = !termo
        || [livro.titulo, livro.autor, livro.genero].some((campo) => campo.toLocaleLowerCase().includes(termo));
      const correspondeAoStatus = leitura === 'todos'
        || (leitura === 'lidos' ? livro.lido : !livro.lido);
      return correspondeAoTermo && correspondeAoStatus;
    });
  });
  readonly termo = signal('');
  readonly filtroLeitura = signal<'todos' | 'lidos' | 'nao-lidos'>('todos');
  readonly livroParaExcluir = signal<Livro | null>(null);
  readonly excluindo = signal(false);

  ngOnInit(): void {
    this.service.listar().subscribe({
      error: (error: unknown) => console.error('Não foi possível carregar a biblioteca.', error),
    });
  }

  excluir(): void {
    const livro = this.livroParaExcluir();
    if (!livro) return;
    this.excluindo.set(true);
    this.service.excluir(livro.id).subscribe({
      next: () => this.livroParaExcluir.set(null),
      error: () => this.excluindo.set(false),
      complete: () => this.excluindo.set(false),
    });
  }
}