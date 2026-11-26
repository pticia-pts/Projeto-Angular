import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { LivroDetalhes } from './livro-detalhes';


describe('LivroDetalhes', () => {
  let component: LivroDetalhes;
  let fixture: ComponentFixture<LivroDetalhes>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LivroDetalhes],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => '1' } } } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LivroDetalhes);
    component = fixture.componentInstance;
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne('/api/livros/1').flush({
      id: 1,
      titulo: 'Livro de teste',
      autor: 'Autora',
      anoPublicacao: '2020-01-01',
      genero: 'Ficção',
      lido: false,
      avaliacao: 0,
      comentario: '',
    });
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
