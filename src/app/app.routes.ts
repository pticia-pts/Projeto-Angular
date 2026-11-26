import { Routes } from '@angular/router';
import { LivroLista } from './components/livro-lista/livro-lista';
import { LivroForm } from './components/livro-form/livro-form';
import { LivroDetalhes } from './components/livro-detalhes/livro-detalhes';
import { Login } from './components/login/login';
import { authGuard } from './auth/auth.guard';

export const routes: Routes = [
  { path: 'login', component: Login },
  { path: '', pathMatch: 'full', redirectTo: 'livros' },
  { path: 'livros', component: LivroLista, canActivate: [authGuard] },
  { path: 'livros/novo', component: LivroForm, canActivate: [authGuard] },
  { path: 'livros/:id', component: LivroDetalhes, canActivate: [authGuard] },
  { path: 'livros/:id/editar', component: LivroForm, canActivate: [authGuard] },
  { path: '**', redirectTo: '' },
];