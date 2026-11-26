import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Livro } from '../models/livro';
import { LivroService } from './livro';

describe('LivroService', () => {
  let service: LivroService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [LivroService, provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(LivroService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('loads books from the API and updates the signal state', () => {
    const livros: Livro[] = [{
      id: 8,
      titulo: 'Livro de teste',
      autor: 'Autora',
      anoPublicacao: new Date(2020, 0, 1),
      genero: 'Ficção',
      lido: false,
      avaliacao: 0,
      comentario: '',
    }];

    service.listar().subscribe();
    const request = http.expectOne('/api/livros');
    expect(request.request.method).toBe('GET');
    request.flush(livros.map((livro) => ({ ...livro, anoPublicacao: '2020-01-01' })));

    expect(service.livros()).toEqual(livros);
    expect(service.carregando()).toBe(false);
  });
});
