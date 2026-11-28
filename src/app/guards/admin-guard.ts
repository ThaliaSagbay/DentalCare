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
    map(perfil => {
      if (perfil?.rol === 'administrador') {
        return true;
      }
      // Mensaje en la consola (F12) para saber por qué no se dejó entrar
      console.warn('Acceso al panel denegado. Rol encontrado:', perfil?.rol);
      return router.createUrlTree(['/']);
    })
  );
};