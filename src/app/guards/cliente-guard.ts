import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map, take } from 'rxjs';
import { AuthService } from '../services/auth';

// Deja entrar a todos MENOS al administrador.
// Se usa en las páginas que son solo para clientes (reservar y mis reservas).
// Si es administrador, lo envía a su panel.
export const clienteGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.perfil$.pipe(
    take(1),
    map(perfil => perfil?.rol === 'administrador' ? router.createUrlTree(['/admin']) : true)
  );
};
