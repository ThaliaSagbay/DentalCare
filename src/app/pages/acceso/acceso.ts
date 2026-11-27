import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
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

  // Datos que escribe el usuario en el formulario
  email = '';
  password = '';

  // Mensaje de error y estado del botón.
  // Son "signals": cuando cambian, Angular actualiza la pantalla.
  mensaje = signal('');
  cargando = signal(false);

  async iniciarSesion() {

    this.mensaje.set('');
    this.cargando.set(true);

    try {
      await this.authService.iniciarSesion(this.email, this.password);

      // Si todo sale bien, vamos a la página de inicio
      await this.router.navigate(['/']);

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
}