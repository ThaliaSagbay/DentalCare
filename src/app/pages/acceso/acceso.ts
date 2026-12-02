import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../services/auth';

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'app-acceso',
  styleUrl: './acceso.css',
  templateUrl: './acceso.html',
})
export class Acceso {

  private authService = inject(AuthService);
  private router = inject(Router);
  private ruta = inject(ActivatedRoute);

  email = '';
  password = '';

  mensaje = signal('');
  cargando = signal(false);

  async iniciarSesion() {

    this.mensaje.set('');
    this.cargando.set(true);

    try {
      await this.authService.iniciarSesion(this.email, this.password);

      const perfil = await firstValueFrom(this.authService.perfil$).catch(() => null);

      if (perfil?.rol === 'administrador') {
        await this.router.navigate(['/admin']);   // el administrador va a su panel
      } else {
        // el cliente vuelve a donde estaba (por ejemplo, reservar) o al inicio
        await this.router.navigateByUrl(this.destino());
      }

    } catch (error: any) {
      console.error(error);

      if (
        error.code === 'auth/invalid-credential' ||
        error.code === 'auth/wrong-password' ||
        error.code === 'auth/user-not-found'
      ) {
        this.mensaje.set('El correo o la contraseña son incorrectos.');
      } else if (error.code === 'auth/invalid-email') {
        this.mensaje.set('El correo electrónico no es válido.');
      } else if (error.code === 'auth/too-many-requests') {
        this.mensaje.set('Demasiados intentos. Espera unos minutos e inténtalo de nuevo.');
      } else {
        this.mensaje.set('No se pudo iniciar sesión. Inténtalo de nuevo.');
      }

    } finally {
      this.cargando.set(false);
    }
  }

  // Página a la que hay que volver después de entrar (por ejemplo, /reservar).
  // Solo se aceptan rutas internas que empiezan con "/".
  private volver(): string {
    const destino = this.ruta.snapshot.queryParamMap.get('volver') ?? '';
    return destino.startsWith('/') && !destino.startsWith('//') ? destino : '';
  }

  // A dónde ir después de entrar:
  // 1. a la página indicada en la dirección (?volver=...), o
  // 2. a Reservar, si el visitante dejó una cita a medio elegir, o
  // 3. al inicio.
  private destino(): string {
    if (this.volver()) {
      return this.volver();
    }
    try {
      // La página Reservar guarda aquí lo que el visitante eligió (ver reservar.ts)
      if (sessionStorage.getItem('dentalcare-cita-pendiente')) {
        return '/reservar';
      }
    } catch {
      // Si el navegador no permite leer, se va al inicio
    }
    return '/';
  }
}