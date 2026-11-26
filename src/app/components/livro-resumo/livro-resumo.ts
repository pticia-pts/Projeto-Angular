import { Component, computed, input } from '@angular/core';
import { Livro } from '../../models/livro';
import { CardModule } from '@openng/optimus-ui/card';

@Component({
  selector: 'app-livro-resumo',
  imports: [CardModule],
  templateUrl: './livro-resumo.html',
})
export class LivroResumo {
  readonly livros = input.required<Livro[]>();
  readonly lidos = computed(() => this.livros().filter((livro) => livro.lido).length);
  readonly paraLer = computed(() => this.livros().length - this.lidos());
}
