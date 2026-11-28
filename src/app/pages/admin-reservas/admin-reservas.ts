import { Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, of, switchMap, tap } from 'rxjs';
import { Reserva, ReservasService } from '../../services/reservas';

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'app-admin-reservas',
  styleUrl: './admin-reservas.css',
  templateUrl: './admin-reservas.html',
})
export class AdminReservas {

  private reservasService = inject(ReservasService);

  // Fecha elegida ('YYYY-MM-DD'). Por defecto, hoy en hora local.
  fecha = signal(this.fechaDeHoy());
  estadoFiltro = signal('TODOS');

  cargando = signal(true);
  exito = signal('');
  error = signal('');

  // Cada vez que cambia la fecha se vuelven a pedir las reservas de ese día
  reservas = toSignal(
    toObservable(this.fecha).pipe(
      tap(() => this.cargando.set(true)),
      switchMap(fecha =>
        this.reservasService.obtenerReservasPorFecha(fecha).pipe(
          catchError((err) => {
            console.error(err);
            this.error.set('No se pudieron cargar las reservas.');
            return of([] as Reserva[]);
          })
        )
      ),
      tap(() => this.cargando.set(false))
    ),
    { initialValue: [] as Reserva[] }
  );

  // Reservas filtradas por estado y ordenadas por hora de inicio
  reservasMostradas = computed(() => {
    const estado = this.estadoFiltro();
    return this.reservas()
      .filter(r => estado === 'TODOS' || r.estado === estado)
      .sort((a, b) => a.inicio.toMillis() - b.inicio.toMillis());
  });

  private fechaDeHoy(): string {
    const hoy = new Date();
    const mes = String(hoy.getMonth() + 1).padStart(2, '0');
    const dia = String(hoy.getDate()).padStart(2, '0');
    return `${hoy.getFullYear()}-${mes}-${dia}`;
  }

  cambiarFecha(valor: string) {
    if (valor) {
      this.fecha.set(valor);
      this.exito.set('');
      this.error.set('');
    }
  }

  // Hora 'HH:mm' de un Timestamp
  hora(reserva: Reserva, cual: 'inicio' | 'fin'): string {
    return reserva[cual].toDate().toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', hour12: false });
  }

  // Solo se puede marcar atendida si ya terminó
  yaTermino(reserva: Reserva): boolean {
    return reserva.fin.toDate() <= new Date();
  }

  async cancelar(reserva: Reserva) {
    if (!confirm(`¿Cancelar la reserva de ${reserva.clienteNombre}?`)) {
      return;
    }

    this.exito.set('');
    this.error.set('');

    try {
      await this.reservasService.cancelarReserva(reserva);
      this.exito.set('Reserva cancelada.');
    } catch (err) {
      console.error(err);
      this.error.set('No se pudo cancelar la reserva.');
    }
  }

  async marcarAtendida(reserva: Reserva) {
    this.exito.set('');
    this.error.set('');

    try {
      await this.reservasService.marcarAtendida(reserva);
      this.exito.set('Reserva marcada como atendida.');
    } catch (err) {
      console.error(err);
      this.error.set('No se pudo marcar la reserva como atendida.');
    }
  }
}
