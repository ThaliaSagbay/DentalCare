import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map, take } from 'rxjs';
import { AuthService } from '../services/auth';

// Solo deja entrar si el usuario tiene rol "administrador".
// Si no, lo envía a la página de inicio.
export const adminGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.perfil$.pipe(
    take(1),
    map(perfil => perfil?.rol === 'administrador' ? true : router.createUrlTree(['/']))
  );
};
