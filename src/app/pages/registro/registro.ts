import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-registro',
  imports: [FormsModule, RouterLink],
  templateUrl: './registro.html',
  styleUrl: './registro.css',
})
export class Registro {

  private authService = inject(AuthService);
  private router = inject(Router);

  // Datos que escribe el usuario en el formulario
  nombre = '';
  email = '';
  password = '';
  confirmarPassword = '';

  // Mensaje y estado del botón (signals: actualizan la pantalla)
  mensaje = signal('');
  cargando = signal(false);

  async registrar() {

    this.mensaje.set('');

    if (this.password !== this.confirmarPassword) {
      this.mensaje.set('Las contraseñas no coinciden.');
      return;
    }

    if (this.password.length < 6) {
      this.mensaje.set('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    this.cargando.set(true);

    try {
      await this.authService.registrar(
        this.nombre,
        this.email,
        this.password
      );

      this.mensaje.set('¡Registro exitoso!');

      await this.router.navigate(['/acceso']);

    } catch (error: any) {
      console.error(error);

      if (error.code === 'auth/email-already-in-use') {
        this.mensaje.set('Este correo ya está registrado.');
      } else if (error.code === 'auth/invalid-email') {
        this.mensaje.set('El correo electrónico no es válido.');
      } else if (error.code === 'auth/weak-password') {
        this.mensaje.set('La contraseña es demasiado débil.');
      } else {
        this.mensaje.set('No se pudo completar el registro.');
      }

    } finally {
      this.cargando.set(false);
    }
  }
}