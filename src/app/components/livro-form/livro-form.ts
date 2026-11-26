import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormField, form, required, validate } from '@angular/forms/signals';
import { CardModule } from '@openng/optimus-ui/card';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputTextModule } from '@openng/optimus-ui/inputtext';
import { NovoLivro } from '../../models/livro';
import { LivroService } from '../../services/livro';
import { AvaliacaoEstrelas } from '../avaliacao-estrelas/avaliacao-estrelas';

interface LivroFormModel {
  titulo: string;
  autor: string;
  anoPublicacao: string;
  genero: string;
  lido: boolean;
  avaliacao: number;
  comentario: string;
}

function dataLocal(data: Date): string {
  const ano = String(data.getFullYear()).padStart(4, '0');
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

function converterParaData(valor: string): Date {
  const [ano, mes, dia] = valor.split('-').map(Number);
  return new Date(ano, mes - 1, dia);
}

@Component({
  selector: 'app-livro-form',
  imports: [FormField, RouterLink, AvaliacaoEstrelas, CardModule, ButtonModule, InputTextModule],
  templateUrl: './livro-form.html',
})
export class LivroForm {
  private readonly service = inject(LivroService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly dataAtual = dataLocal(new Date());
  readonly idEdicao = signal<number | null>(null);
  readonly editando = computed(() => this.idEdicao() !== null);
  readonly carregando = signal(false);
  readonly salvando = signal(false);
  readonly modelo = signal<LivroFormModel>({
    titulo: '',
    autor: '',
    anoPublicacao: this.dataAtual,
    genero: '',
    lido: false,
    avaliacao: 0,
    comentario: '',
  });
  readonly form = form(this.modelo, (schema) => {
    required(schema.titulo, { message: 'Informe o título.' });
    required(schema.autor, { message: 'Informe o autor.' });
    required(schema.anoPublicacao, { message: 'Informe a data de publicação.' });
    required(schema.genero, { message: 'Informe o gênero.' });
    validate(schema.anoPublicacao, ({ value }) => (
      value() > this.dataAtual
        ? { kind: 'futureDate', message: 'A data de publicação não pode ser futura.' }
        : null
    ));
  });

  constructor() {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam === null) return;
    const id = Number(idParam);
    if (!Number.isSafeInteger(id) || id < 1) {
      void this.router.navigate(['/livros']);
      return;
    }

    this.idEdicao.set(id);
    this.carregando.set(true);
    this.service.buscarPorId(id).subscribe({
      next: (livro) => {
        this.modelo.set({
          titulo: livro.titulo,
          autor: livro.autor,
          anoPublicacao: dataLocal(livro.anoPublicacao),
          genero: livro.genero,
          lido: livro.lido,
          avaliacao: livro.avaliacao,
          comentario: livro.comentario,
        });
        this.carregando.set(false);
      },
      error: (error: unknown) => {
        console.error('Não foi possível carregar o livro para edição.', error);
        this.carregando.set(false);
        void this.router.navigate(['/livros']);
      },
    });
  }

  atualizarAvaliacao(avaliacao: number): void {
    this.modelo.update((atual) => ({ ...atual, avaliacao }));
  }

  atualizarLeitura(lido: boolean): void {
    this.modelo.update((atual) => ({ ...atual, lido }));
  }

  salvar(event: SubmitEvent): void {
    event.preventDefault();
    if (!this.form().valid()) {
      this.form().markAsTouched();
      return;
    }

    const valores = this.modelo();
    const dados: NovoLivro = {
      ...valores,
      anoPublicacao: converterParaData(valores.anoPublicacao),
    };
    const id = this.idEdicao();
    this.salvando.set(true);
    const requisicao = id === null
      ? this.service.adicionar(dados)
      : this.service.editar({ id, ...dados });

    requisicao.subscribe({
      next: () => void this.router.navigate(['/livros']),
      error: (error: unknown) => {
        console.error('Não foi possível salvar o livro.', error);
        this.salvando.set(false);
      },
      complete: () => this.salvando.set(false),
    });
  }
}
