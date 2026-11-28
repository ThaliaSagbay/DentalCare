import { Routes } from '@angular/router';
import { authGuard } from './guards/auth-guard';
import { adminGuard } from './guards/admin-guard';
import { clienteGuard } from './guards/cliente-guard';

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
    path: 'tratamientos/:id',
    loadComponent: () =>
      import('./pages/detalle-tratamiento/detalle-tratamiento').then(m => m.DetalleTratamiento)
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
  // Rutas solo para clientes: necesitan sesión y que NO sea administrador
  {
    path: 'reservar',
    canActivate: [authGuard, clienteGuard],
    loadComponent: () =>
      import('./pages/reservar/reservar').then(m => m.Reservar)
  },
  {
    path: 'mis-reservas',
    canActivate: [authGuard, clienteGuard],
    loadComponent: () =>
      import('./pages/mis-reservas/mis-reservas').then(m => m.MisReservas)
  },
  {
    path: 'mis-reservas/:id',
    canActivate: [authGuard, clienteGuard],
    loadComponent: () =>
      import('./pages/detalle-reserva/detalle-reserva').then(m => m.DetalleReserva)
  },
  // Rutas del administrador: necesitan sesión y rol "admin"
  {
    path: 'admin',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./pages/admin/admin').then(m => m.Admin)
  },
  {
    path: 'admin/tratamientos',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./pages/admin-tratamientos/admin-tratamientos').then(m => m.AdminTratamientos)
  },
  {
    path: 'admin/odontologos',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./pages/admin-odontologos/admin-odontologos').then(m => m.AdminOdontologos)
  },
  {
    path: 'admin/reservas',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./pages/admin-reservas/admin-reservas').then(m => m.AdminReservas)
  },
  {
    path: '**',
    redirectTo: ''
  }
];