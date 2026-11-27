import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map, take } from 'rxjs';
import { AuthService } from '../services/auth';

// Solo deja entrar a la ruta si hay una sesión iniciada.
// Si no hay sesión, envía al usuario a la página de acceso.
export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.usuario$.pipe(
    take(1),
    map(usuario => usuario ? true : router.createUrlTree(['/acceso']))
  );
};