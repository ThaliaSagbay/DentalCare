import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Timestamp } from '@angular/fire/firestore';
import { catchError, firstValueFrom, of, tap } from 'rxjs';
import { AuthService } from '../../services/auth';
import { HorariosService } from '../../services/horarios';
import { Odontologo, OdontologosService } from '../../services/odontologos';
import { ReservasService } from '../../services/reservas';
import { TratamientosService } from '../../services/tratamientos';

// La elección del visitante se guarda en la memoria de la pestaña (sessionStorage)
// para recuperarla cuando vuelva después de registrarse o iniciar sesión,
// aunque llegue por el menú y no por el botón "Inicia sesión para reservar".
const CLAVE_CITA_PENDIENTE = 'dentalcare-cita-pendiente';

interface CitaPendiente {
  tratamiento?: string;
  odontologo?: string;
  fecha?: string;
  hora?: string;
}

function leerCitaPendiente(): CitaPendiente {
  try {
    return JSON.parse(sessionStorage.getItem(CLAVE_CITA_PENDIENTE) ?? '{}');
  } catch {
    return {};
  }
}

function guardarCitaPendiente(cita: CitaPendiente) {
  try {
    sessionStorage.setItem(CLAVE_CITA_PENDIENTE, JSON.stringify(cita));
  } catch {
    // Si el navegador no permite guardar, simplemente no se recuerda
  }
}

function borrarCitaPendiente() {
  try {
    sessionStorage.removeItem(CLAVE_CITA_PENDIENTE);
  } catch {
    // Nada que hacer
  }
}

// Un horario que se puede elegir: la hora de inicio y su texto ('09:30')
interface HoraDisponible {
  inicio: Date;
  texto: string;
}

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'app-reservar',
  styleUrl: './reservar.css',
  templateUrl: './reservar.html',
})
export class Reservar {

  private authService = inject(AuthService);
  private tratamientosService = inject(TratamientosService);
  private odontologosService = inject(OdontologosService);
  private horariosService = inject(HorariosService);
  private reservasService = inject(ReservasService);
  private router = inject(Router);
  private ruta = inject(ActivatedRoute);

  
  // true si hay una sesión iniciada. El visitante puede ver las horas libres,
  // pero necesita iniciar sesión para confirmar la reserva.
  haySesion = computed(() => !!this.authService.usuarioActual());

  // Lo que el usuario va eligiendo.
  // Si se llega desde el detalle (/reservar?tratamiento=ID), el tratamiento ya viene elegido.
  // Lo elegido puede venir en la dirección (/reservar?tratamiento=..&odontologo=..&fecha=..&hora=..)
  // o, si no, de lo que se guardó en la pestaña antes de registrarse o iniciar sesión.
  private parametros = this.ruta.snapshot.queryParamMap;
  private pendiente = leerCitaPendiente();

  tratamientoId = signal(this.parametros.get('tratamiento') ?? this.pendiente.tratamiento ?? '');
  odontologoId = signal(this.parametros.get('odontologo') ?? this.pendiente.odontologo ?? '');
  fecha = signal(this.parametros.get('fecha') ?? this.pendiente.fecha ?? '');
  horaElegida = signal<HoraDisponible | null>(null);

  // Hora que venía guardada; se vuelve a marcar cuando se calculan las horas
  private horaGuardada = this.parametros.get('hora') ?? this.pendiente.hora ?? '';
  private eleccionRestaurada = false;

  // Estados de la pantalla
  cargando = signal(true);          // carga de tratamientos y odontólogos
  cargandoHoras = signal(false);    // cálculo de horas disponibles
  guardando = signal(false);        // creando la reserva
  horas = signal<HoraDisponible[]>([]);
  horasCalculadas = signal(false);  // para saber si ya se buscó (y mostrar "no hay")
  error = signal('');
  mensaje = signal('');

  // Fecha mínima del calendario: hoy (en hora local, formato YYYY-MM-DD)
  hoy = this.fechaATexto(new Date());

  tratamientos = toSignal(
    this.tratamientosService.obtenerTratamientosActivos().pipe(
      tap(() => this.cargando.set(false)),
      catchError((err) => {
        console.error(err);
        this.error.set('No se pudieron cargar los datos. Intenta más tarde.');
        this.cargando.set(false);
        return of([]);
      })
    ),
    { initialValue: [] }
  );

  odontologos = toSignal(
    this.odontologosService.obtenerOdontologosActivos().pipe(
      catchError((err) => {
        console.error(err);
        this.error.set('No se pudieron cargar los datos. Intenta más tarde.');
        return of([]);
      })
    ),
    { initialValue: [] }
  );

  // Tratamiento elegido (o undefined si todavía no se elige)
  tratamiento = computed(() =>
    this.tratamientos().find(t => t.id === this.tratamientoId())
  );

  // Solo los odontólogos que atienden el tratamiento elegido
  odontologosCompatibles = computed(() =>
    this.odontologos().filter(o =>
      this.reservasService.esCompatible(o as Odontologo & { tratamientos?: string[] }, this.tratamientoId())
    )
  );

  // Odontólogo elegido
  odontologo = computed(() =>
    this.odontologos().find(o => o.id === this.odontologoId())
  );

  // Hora en que terminaría la cita elegida (ej.: '11:30'), para mostrar "de 10:30 a 11:30"
  horaFinElegida = computed(() => {
    const hora = this.horaElegida();
    const tratamiento = this.tratamiento();
    if (!hora || !tratamiento) {
      return '';
    }
    const fin = new Date(hora.inicio.getTime() + tratamiento.duracionMinutos * 60000);
    return this.formatoHora(fin);
  });

  // Dirección para volver a esta página con todo lo elegido (se usa en el enlace
  // "Inicia sesión para reservar")
  urlVolver = computed(() => {
    const datos = new URLSearchParams();
    if (this.tratamientoId()) datos.set('tratamiento', this.tratamientoId());
    if (this.odontologoId()) datos.set('odontologo', this.odontologoId());
    if (this.fecha()) datos.set('fecha', this.fecha());
    const hora = this.horaElegida();
    if (hora) datos.set('hora', hora.texto);

    const texto = datos.toString();
    return texto ? '/reservar?' + texto : '/reservar';
  });

  constructor() {
    // Cuando ya llegaron los tratamientos y odontólogos desde Firestore,
    // se recupera (una sola vez) lo que el usuario había elegido.
    effect(() => {
      if (this.eleccionRestaurada) return;
      if (this.tratamientos().length === 0 || this.odontologos().length === 0) return;

      this.eleccionRestaurada = true;
      untracked(() => this.restaurarEleccion());
    });

    // Mientras el visitante no tiene sesión, cada cambio de su elección se guarda
    // en la pestaña para recuperarla después de registrarse o iniciar sesión.
    effect(() => {
      const cita: CitaPendiente = {
        tratamiento: this.tratamientoId(),
        odontologo: this.odontologoId(),
        fecha: this.fecha(),
        hora: this.horaElegida()?.texto ?? ''
      };

      // No se guarda antes de recuperar lo anterior (para no borrarlo) ni si ya hay sesión
      if (!this.eleccionRestaurada || this.haySesion()) return;

      if (cita.tratamiento) {
        guardarCitaPendiente(cita);
      } else {
        borrarCitaPendiente();   // si no eligió nada, no hay cita pendiente
      }
    });
  }

  private async restaurarEleccion() {
    // Se descarta lo que ya no sea válido
    if (!this.odontologosCompatibles().some(o => o.id === this.odontologoId())) {
      this.odontologoId.set('');
    }
    if (this.fecha() && this.fecha() < this.hoy) {
      this.fecha.set('');
    }

    await this.cargarHoras();

    // Si la hora sigue libre, se vuelve a marcar
    const hora = this.horas().find(h => h.texto === this.horaGuardada);
    if (hora) {
      this.horaElegida.set(hora);
    }
  }

  // ---------- Cambios en el formulario ----------

  cambiarTratamiento(id: string) {
    this.tratamientoId.set(id);

    // Si el odontólogo elegido ya no es compatible, lo quitamos
    const sigueValido = this.odontologosCompatibles().some(o => o.id === this.odontologoId());
    if (!sigueValido) {
      this.odontologoId.set('');
    }

    this.cargarHoras();
  }

  cambiarOdontologo(id: string) {
    this.odontologoId.set(id);
    this.cargarHoras();
  }

  cambiarFecha(valor: string) {
    this.fecha.set(valor);
    this.cargarHoras();
  }

  // ---------- Horas disponibles ----------

  async cargarHoras() {

    this.horaElegida.set(null);
    this.horas.set([]);
    this.horasCalculadas.set(false);

    const tratamiento = this.tratamiento();
    const odontologoId = this.odontologoId();
    const fecha = this.fecha();

    // Hace falta tener los tres datos
    if (!tratamiento || !odontologoId || !fecha) {
      return;
    }

    this.cargandoHoras.set(true);
    this.error.set('');

    try {
      const [año, mes, dia] = fecha.split('-').map(Number);
      const diaSemana = this.horariosService.nombreDia(new Date(año, mes - 1, dia));

      // Franjas del odontólogo para ese día de la semana
      const franjas = (await firstValueFrom(
        this.horariosService.obtenerHorariosDeOdontologo(odontologoId)
      )).filter(h => h.diaSemana === diaSemana);

      const ocupaciones = await this.reservasService.obtenerOcupaciones(odontologoId, fecha);
      const ahora = new Date();
      const lista: HoraDisponible[] = [];

      for (const franja of franjas) {
        const inicioFranja = this.aMinutos(franja.horaInicio);
        const finFranja = this.aMinutos(franja.horaFin);

        // Horas de inicio posibles (en minutos desde la medianoche).
        // Se usa un Set para no repetir la misma hora.
        const posibles = new Set<number>();

        // 1. Un inicio cada 30 minutos, mientras el tratamiento termine dentro de la franja
        for (let min = inicioFranja; min + tratamiento.duracionMinutos <= finFranja; min += 30) {
          posibles.add(min);
        }

        // 2. También justo cuando termina otra cita, para no dejar huecos sin usar
        //    (ej.: si una cita termina a las 09:40, se ofrece 09:40)
        for (const ocupacion of ocupaciones) {
          const finOcupacion = ocupacion.fin.toDate();
          const min = finOcupacion.getHours() * 60 + finOcupacion.getMinutes();

          if (min >= inicioFranja && min + tratamiento.duracionMinutos <= finFranja) {
            posibles.add(min);
          }
        }

        for (const min of posibles) {
          const inicio = new Date(año, mes - 1, dia, Math.floor(min / 60), min % 60);
          const fin = new Date(año, mes - 1, dia, Math.floor((min + tratamiento.duracionMinutos) / 60), (min + tratamiento.duracionMinutos) % 60);

          // Descartamos horas que ya pasaron y horas ocupadas
          if (inicio <= ahora) continue;
          if (this.reservasService.haySolapamiento(inicio, fin, ocupaciones)) continue;

          lista.push({ inicio, texto: this.formatoHora(inicio) });
        }
      }

      lista.sort((a, b) => a.inicio.getTime() - b.inicio.getTime());
      this.horas.set(lista);
      this.horasCalculadas.set(true);

    } catch (err) {
      console.error(err);
      this.error.set('No se pudieron cargar los horarios. Intenta de nuevo.');
    } finally {
      this.cargandoHoras.set(false);
    }
  }

  elegirHora(hora: HoraDisponible) {
    this.horaElegida.set(hora);
    this.mensaje.set('');
  }

  // ---------- Confirmar ----------

  async confirmar() {

    const tratamiento = this.tratamiento();
    const odontologo = this.odontologo();
    const hora = this.horaElegida();
    const usuario = this.authService.usuarioActual();
    const perfil = this.authService.perfil();

    if (!tratamiento || !odontologo || !hora || !usuario) {
      return;
    }

    this.guardando.set(true);
    this.error.set('');
    this.mensaje.set('');

    // fin = inicio + duración del tratamiento
    const inicio = hora.inicio;
    const fin = new Date(inicio.getTime() + tratamiento.duracionMinutos * 60000);

    try {
      await this.reservasService.crearReserva({
        clienteId: usuario.uid,
        clienteNombre: perfil?.nombre ?? '',
        clienteEmail: usuario.email ?? perfil?.email ?? '',
        tratamientoId: tratamiento.id,
        tratamientoNombre: tratamiento.nombre,
        duracion: tratamiento.duracionMinutos,
        odontologoId: odontologo.id,
        odontologoNombre: odontologo.nombre,
        fecha: this.fecha(),
        inicio: Timestamp.fromDate(inicio),
        fin: Timestamp.fromDate(fin)
      });

      borrarCitaPendiente();   // la cita ya se reservó, no hay nada pendiente
      this.mensaje.set('¡Reserva confirmada!');
      await this.router.navigate(['/mis-reservas']);

    } catch (err: any) {
      console.error(err);

      if (err.message === 'HORARIO_OCUPADO') {
        this.error.set('Ese horario acaba de ser ocupado, elige otro.');
        await this.cargarHoras();
      } else if (err.message === 'FECHA_PASADA') {
        this.error.set('Ese horario ya pasó, elige otro.');
        await this.cargarHoras();
      } else {
        this.error.set('No se pudo crear la reserva. Inténtalo de nuevo.');
      }

    } finally {
      this.guardando.set(false);
    }
  }

  // ---------- Funciones de ayuda ----------

  // '09:30' -> 570 (minutos desde la medianoche)
  private aMinutos(hora: string): number {
    const [h, m] = hora.split(':').map(Number);
    return h * 60 + m;
  }

  // Date -> '09:30'
  private formatoHora(fecha: Date): string {
    const h = String(fecha.getHours()).padStart(2, '0');
    const m = String(fecha.getMinutes()).padStart(2, '0');
    return `${h}:${m}`;
  }

  // Date -> 'YYYY-MM-DD' en hora local
  private fechaATexto(fecha: Date): string {
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${fecha.getFullYear()}-${mes}-${dia}`;
  }
}