import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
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
  private ruta = inject(ActivatedRoute);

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

      // Firebase deja la sesión iniciada al crear la cuenta, así que no hace
      // falta volver a iniciar sesión: regresa a donde estaba o al inicio.
      await this.router.navigateByUrl(this.destino());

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