import { Component, computed, inject, signal } from '@angular/core';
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
  tratamientoId = signal(this.ruta.snapshot.queryParamMap.get('tratamiento') ?? '');
  odontologoId = signal('');
  fecha = signal('');
  horaElegida = signal<HoraDisponible | null>(null);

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

        // Un inicio cada 30 minutos, mientras el tratamiento termine dentro de la franja
        for (let min = inicioFranja; min + tratamiento.duracionMinutos <= finFranja; min += 30) {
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
