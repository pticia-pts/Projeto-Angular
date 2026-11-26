import { Component, model } from '@angular/core';

export type FiltroLeitura = 'todos' | 'lidos' | 'nao-lidos';

@Component({
  selector: 'app-livro-filtros',
  templateUrl: './livro-filtros.html',
})
export class LivroFiltros {
  readonly termo = model('');
  readonly leitura = model<FiltroLeitura>('todos');

  atualizarTermo(event: Event): void {
    if (event.target instanceof HTMLInputElement) this.termo.set(event.target.value);
  }

  atualizarLeitura(event: Event): void {
    if (!(event.target instanceof HTMLSelectElement)) return;
    const leitura = event.target.value;
    if (leitura === 'todos' || leitura === 'lidos' || leitura === 'nao-lidos') {
      this.leitura.set(leitura);
    }
  }
}
