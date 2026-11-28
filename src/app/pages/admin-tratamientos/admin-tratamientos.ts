import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../services/admin';
import { Tratamiento } from '../../services/tratamientos';

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'app-admin-tratamientos',
  styleUrl: './admin-tratamientos.css',
  templateUrl: './admin-tratamientos.html',
})
export class AdminTratamientos {

  private adminService = inject(AdminService);

  tratamientos = signal<Tratamiento[]>([]);
  cargando = signal(true);
  guardando = signal(false);
  exito = signal('');
  error = signal('');

  // Id del tratamiento que se edita ('' = estamos creando uno nuevo)
  idEditando = '';

  // Datos del formulario
  nombre = '';
  descripcion = '';
  duracion: number | null = null;
  activo = true;

  constructor() {
    this.cargar();
  }

  async cargar() {
    try {
      this.tratamientos.set(await this.adminService.obtenerTodosLosTratamientos());
    } catch (err) {
      console.error(err);
      this.error.set('No se pudieron cargar los tratamientos.');
    } finally {
      this.cargando.set(false);
    }
  }

  // Pasa los datos de un tratamiento al formulario
  editar(tratamiento: Tratamiento) {
    this.idEditando = tratamiento.id;
    this.nombre = tratamiento.nombre;
    this.descripcion = tratamiento.descripcion;
    this.duracion = tratamiento.duracionMinutos;
    this.activo = tratamiento.activo;
    this.exito.set('');
    this.error.set('');
  }

  // Deja el formulario vacío para crear uno nuevo
  limpiar() {
    this.idEditando = '';
    this.nombre = '';
    this.descripcion = '';
    this.duracion = null;
    this.activo = true;
  }

  async guardar() {
    this.exito.set('');
    this.error.set('');

    const duracion = Number(this.duracion);
    if (!Number.isInteger(duracion) || duracion < 10 || duracion > 240) {
      this.error.set('La duración debe ser un número entero entre 10 y 240 minutos.');
      return;
    }

    const datos = {
      nombre: this.nombre.trim(),
      descripcion: this.descripcion.trim(),
      duracionMinutos: duracion,
      activo: this.activo
    };

    this.guardando.set(true);
    try {
      if (this.idEditando) {
        await this.adminService.editarTratamiento(this.idEditando, datos);
        this.exito.set('Tratamiento actualizado.');
      } else {
        await this.adminService.crearTratamiento(datos);
        this.exito.set('Tratamiento creado.');
      }
      this.limpiar();
      await this.cargar();
    } catch (err) {
      console.error(err);
      this.error.set('No se pudo guardar el tratamiento. Inténtalo de nuevo.');
    } finally {
      this.guardando.set(false);
    }
  }

  // Activa o desactiva (nunca se borra)
  async cambiarEstado(tratamiento: Tratamiento) {
    this.exito.set('');
    this.error.set('');

    try {
      await this.adminService.cambiarEstadoTratamiento(tratamiento.id, !tratamiento.activo);
      this.exito.set(tratamiento.activo ? 'Tratamiento desactivado.' : 'Tratamiento activado.');
      await this.cargar();
    } catch (err) {
      console.error(err);
      this.error.set('No se pudo cambiar el estado del tratamiento.');
    }
  }
}
