import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, tap, throwError } from 'rxjs';
import { Livro, NovoLivro } from '../models/livro';

type LivroApi = Omit<Livro, 'anoPublicacao'> & { anoPublicacao: string };
type DadosLivroApi = Omit<LivroApi, 'id'>;

@Injectable({ providedIn: 'root' })
export class LivroService {
  private readonly http = inject(HttpClient);
  private readonly livrosState = signal<Livro[]>([]);
  private readonly carregandoState = signal(false);
  private readonly erroState = signal<string | null>(null);
  readonly livros = this.livrosState.asReadonly();
  readonly carregando = this.carregandoState.asReadonly();
  readonly erro = this.erroState.asReadonly();
  readonly totalLidos = computed(() => this.livrosState().filter((livro) => livro.lido).length);
  private readonly endpoint = '/api/livros';

  listar(): Observable<Livro[]> {
    this.iniciarRequisicao();
    return this.http.get<LivroApi[]>(this.endpoint).pipe(
      map((livros) => livros.map((livro) => this.converterLivro(livro))),
      tap((livros) => this.livrosState.set(livros)),
      this.finalizarRequisicao(),
    );
  }

  buscarPorId(id: number): Observable<Livro> {
    this.iniciarRequisicao();
    return this.http.get<LivroApi>(`${this.endpoint}/${id}`).pipe(
      map((livro) => this.converterLivro(livro)),
      tap((livro) => this.atualizarLivro(livro)),
      this.finalizarRequisicao(),
    );
  }

  adicionar(dados: NovoLivro): Observable<Livro> {
    this.erroState.set(null);
    return this.http.post<LivroApi>(this.endpoint, this.converterDados(dados)).pipe(
      map((livro) => this.converterLivro(livro)),
      tap((livro) => this.atualizarLivro(livro)),
      this.comErro(),
    );
  }

  editar(livro: Livro): Observable<Livro> {
    this.erroState.set(null);
    const { id, ...dados } = livro;
    return this.http.put<LivroApi>(`${this.endpoint}/${id}`, this.converterDados(dados)).pipe(
      map((atualizado) => this.converterLivro(atualizado)),
      tap((atualizado) => this.atualizarLivro(atualizado)),
      this.comErro(),
    );
  }

  excluir(id: number): Observable<void> {
    this.erroState.set(null);
    return this.http.delete<void>(`${this.endpoint}/${id}`).pipe(
      tap(() => this.livrosState.update((livros) => livros.filter((livro) => livro.id !== id))),
      this.comErro(),
    );
  }

  limparErro(): void {
    this.erroState.set(null);
  }

  private iniciarRequisicao(): void {
    this.erroState.set(null);
    this.carregandoState.set(true);
  }

  private finalizarRequisicao<T>(): (source: Observable<T>) => Observable<T> {
    return (source) => source.pipe(
      tap({ error: () => this.carregandoState.set(false), complete: () => this.carregandoState.set(false) }),
      this.comErro(),
    );
  }

  private comErro<T>(): (source: Observable<T>) => Observable<T> {
    return (source) => source.pipe(
      catchError((error: unknown) => {
        const mensagem = error instanceof HttpErrorResponse
          ? error.error?.message ?? 'Não foi possível comunicar com a API de livros.'
          : 'Ocorreu um erro inesperado ao acessar a biblioteca.';
        this.erroState.set(mensagem);
        this.carregandoState.set(false);
        return throwError(() => error);
      }),
    );
  }

  private atualizarLivro(livro: Livro): void {
    this.livrosState.update((livros) => {
      const existe = livros.some((item) => item.id === livro.id);
      return existe
        ? livros.map((item) => item.id === livro.id ? livro : item)
        : [...livros, livro];
    });
  }

  private converterLivro(livro: LivroApi): Livro {
    const [ano, mes, dia] = livro.anoPublicacao.slice(0, 10).split('-').map(Number);
    return { ...livro, anoPublicacao: new Date(ano, mes - 1, dia) };
  }

  private converterDados(dados: NovoLivro): DadosLivroApi {
    const data = dados.anoPublicacao;
    const ano = String(data.getFullYear()).padStart(4, '0');
    const mes = String(data.getMonth() + 1).padStart(2, '0');
    const dia = String(data.getDate()).padStart(2, '0');
    return { ...dados, anoPublicacao: `${ano}-${mes}-${dia}` };
  }
}
