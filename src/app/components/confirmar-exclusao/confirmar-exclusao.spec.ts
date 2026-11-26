import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmarExclusao } from './confirmar-exclusao';

describe('ConfirmarExclusao', () => {
  let component: ConfirmarExclusao;
  let fixture: ComponentFixture<ConfirmarExclusao>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConfirmarExclusao],
    }).compileComponents();

    fixture = TestBed.createComponent(ConfirmarExclusao);
    fixture.componentRef.setInput('livro', {
      id: 1,
      titulo: 'Livro de teste',
      autor: 'Autora',
      anoPublicacao: new Date(2020, 0, 1),
      genero: 'Ficção',
      lido: false,
      avaliacao: 0,
      comentario: '',
    });
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
