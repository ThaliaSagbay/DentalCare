import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdminService, OdontologoAdmin } from '../../services/admin';
import { Tratamiento } from '../../services/tratamientos';
import { Horario } from '../../services/horarios';

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'app-admin-odontologos',
  styleUrl: './admin-odontologos.css',
  templateUrl: './admin-odontologos.html',
})
export class AdminOdontologos {

  private adminService = inject(AdminService);

  odontologos = signal<OdontologoAdmin[]>([]);
  tratamientos = signal<Tratamiento[]>([]);
  cargando = signal(true);
  guardando = signal(false);
  exito = signal('');
  error = signal('');

  // Días con el nombre guardado en Firestore (sin tilde) y el texto que se muestra
  dias = [
    { valor: 'Lunes', texto: 'Lunes' },
    { valor: 'Martes', texto: 'Martes' },
    { valor: 'Miercoles', texto: 'Miércoles' },
    { valor: 'Jueves', texto: 'Jueves' },
    { valor: 'Viernes', texto: 'Viernes' }
  ];

  // ----- Formulario de odontólogo -----
  idEditando = '';
  nombre = '';
  especialidad = '';
  activo = true;
  tratamientosElegidos: string[] = [];

  // ----- Horarios del odontólogo seleccionado -----
  seleccionado = signal<OdontologoAdmin | null>(null);
  horarios = signal<Horario[]>([]);
  cargandoHorarios = signal(false);
  exitoHorario = signal('');
  errorHorario = signal('');
  idHorarioEditando = '';
  diaSemana = 'Lunes';
  horaInicio = '';
  horaFin = '';
  activoHorario = true;

  constructor() {
    this.cargar();
  }

  async cargar() {
    try {
      this.odontologos.set(await this.adminService.obtenerTodosLosOdontologos());
      this.tratamientos.set(await this.adminService.obtenerTodosLosTratamientos());
    } catch (err) {
      console.error(err);
      this.error.set('No se pudieron cargar los datos.');
    } finally {
      this.cargando.set(false);
    }
  }

  // Nombre de un tratamiento a partir de su id (para mostrar en la tabla)
  nombreTratamiento(id: string): string {
    return this.tratamientos().find(t => t.id === id)?.nombre ?? id;
  }

  // ========== Odontólogos ==========

  editar(odontologo: OdontologoAdmin) {
    this.idEditando = odontologo.id;
    this.nombre = odontologo.nombre;
    this.especialidad = odontologo.especialidad;
    this.activo = odontologo.activo !== false;
    this.tratamientosElegidos = [...(odontologo.tratamientos ?? [])];
    this.exito.set('');
    this.error.set('');
  }

  limpiar() {
    this.idEditando = '';
    this.nombre = '';
    this.especialidad = '';
    this.activo = true;
    this.tratamientosElegidos = [];
  }

  // Marca o desmarca un tratamiento en la lista de elegidos
  marcarTratamiento(id: string, marcado: boolean) {
    if (marcado) {
      this.tratamientosElegidos.push(id);
    } else {
      this.tratamientosElegidos = this.tratamientosElegidos.filter(t => t !== id);
    }
  }

  async guardar() {
    this.exito.set('');
    this.error.set('');

    const datos = {
      nombre: this.nombre.trim(),
      especialidad: this.especialidad.trim(),
      activo: this.activo,
      tratamientos: this.tratamientosElegidos
    };

    this.guardando.set(true);
    try {
      if (this.idEditando) {
        await this.adminService.editarOdontologo(this.idEditando, datos);
        this.exito.set('Odontólogo actualizado.');
      } else {
        await this.adminService.crearOdontologo(datos);
        this.exito.set('Odontólogo creado.');
      }
      this.limpiar();
      await this.cargar();
    } catch (err) {
      console.error(err);
      this.error.set('No se pudo guardar el odontólogo. Inténtalo de nuevo.');
    } finally {
      this.guardando.set(false);
    }
  }

  async cambiarEstado(odontologo: OdontologoAdmin) {
    this.exito.set('');
    this.error.set('');
    const estaActivo = odontologo.activo !== false;

    try {
      await this.adminService.cambiarEstadoOdontologo(odontologo.id, !estaActivo);
      this.exito.set(estaActivo ? 'Odontólogo desactivado.' : 'Odontólogo activado.');
      await this.cargar();
    } catch (err) {
      console.error(err);
      this.error.set('No se pudo cambiar el estado del odontólogo.');
    }
  }

  // ========== Horarios ==========

  async verHorarios(odontologo: OdontologoAdmin) {
    this.seleccionado.set(odontologo);
    this.limpiarHorario();
    this.exitoHorario.set('');
    this.errorHorario.set('');
    await this.cargarHorarios();
  }

  async cargarHorarios() {
    const odontologo = this.seleccionado();
    if (!odontologo) {
      return;
    }

    this.cargandoHorarios.set(true);
    try {
      this.horarios.set(await this.adminService.obtenerHorariosDeOdontologo(odontologo.id));
    } catch (err) {
      console.error(err);
      this.errorHorario.set('No se pudieron cargar los horarios.');
    } finally {
      this.cargandoHorarios.set(false);
    }
  }

  editarHorario(horario: Horario) {
    this.idHorarioEditando = horario.id;
    this.diaSemana = horario.diaSemana;
    this.horaInicio = horario.horaInicio;
    this.horaFin = horario.horaFin;
    this.activoHorario = horario.activo !== false;
    this.exitoHorario.set('');
    this.errorHorario.set('');
  }

  limpiarHorario() {
    this.idHorarioEditando = '';
    this.diaSemana = 'Lunes';
    this.horaInicio = '';
    this.horaFin = '';
    this.activoHorario = true;
  }

  async guardarHorario() {
    const odontologo = this.seleccionado();
    if (!odontologo) {
      return;
    }

    this.exitoHorario.set('');
    this.errorHorario.set('');

    const datos = {
      odontologoId: odontologo.id,
      diaSemana: this.diaSemana,
      horaInicio: this.horaInicio,
      horaFin: this.horaFin,
      activo: this.activoHorario
    };

    try {
      if (this.idHorarioEditando) {
        await this.adminService.editarHorario(this.idHorarioEditando, datos);
        this.exitoHorario.set('Franja actualizada.');
      } else {
        await this.adminService.crearHorario(datos);
        this.exitoHorario.set('Franja creada.');
      }
      this.limpiarHorario();
      await this.cargarHorarios();
    } catch (err) {
      this.mostrarErrorHorario(err);
    }
  }

  async cambiarEstadoHorario(horario: Horario) {
    this.exitoHorario.set('');
    this.errorHorario.set('');
    const estaActivo = horario.activo !== false;

    try {
      await this.adminService.cambiarEstadoHorario(horario.id, !estaActivo);
      this.exitoHorario.set(estaActivo ? 'Franja desactivada.' : 'Franja activada.');
      await this.cargarHorarios();
    } catch (err) {
      this.mostrarErrorHorario(err);
    }
  }

  // Convierte el error en un mensaje claro para el admin
  private mostrarErrorHorario(err: any) {
    console.error(err);

    if (err?.message === 'HORARIO_CON_RESERVAS') {
      this.errorHorario.set('No se puede hacer este cambio: hay reservas futuras confirmadas que quedarían fuera del horario.');
    } else if (err?.message === 'HORAS_INVALIDAS') {
      this.errorHorario.set('La hora de inicio debe ser menor que la hora de fin.');
    } else {
      this.errorHorario.set('No se pudo guardar la franja. Inténtalo de nuevo.');
    }
  }
}
