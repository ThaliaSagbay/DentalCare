import { Routes } from '@angular/router';
import { authGuard } from './guards/auth-guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/inicio/inicio').then(m => m.Inicio)
  },
  {
    path: 'tratamientos',
    loadComponent: () =>
      import('./pages/tratamientos/tratamientos').then(m => m.Tratamientos)
  },
  {
    path: 'registro',
    loadComponent: () =>
      import('./pages/registro/registro').then(m => m.Registro)
  },
  {
    path: 'acceso',
    loadComponent: () =>
      import('./pages/acceso/acceso').then(m => m.Acceso)
  },
  {
    path: 'reservar',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/reservar/reservar').then(m => m.Reservar)
  },
  {
    path: '**',
    redirectTo: ''
  }
];