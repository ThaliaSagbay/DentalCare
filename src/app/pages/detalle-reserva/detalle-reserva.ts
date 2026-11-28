import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, of, switchMap, tap } from 'rxjs';
import { Reserva, ReservasService } from '../../services/reservas';

@Component({
  imports: [RouterLink, DatePipe],
  selector: 'app-detalle-reserva',
  styleUrl: './detalle-reserva.css',
  templateUrl: './detalle-reserva.html',
})
export class DetalleReserva {

  private ruta = inject(ActivatedRoute);
  private reservasService = inject(ReservasService);

  cargando = signal(true);
  cancelando = signal(false);
  mensaje = signal('');
  error = signal('');

  // Reserva que corresponde al id de la ruta (/mis-reservas/:id).
  // Si no existe o las reglas no dejan leerla, queda en undefined.
  reserva = toSignal(
    this.ruta.paramMap.pipe(
      switchMap(parametros =>
        this.reservasService.obtenerReserva(parametros.get('id') ?? '').pipe(
          catchError((err) => {
            console.error(err);
            return of(undefined);
          })
        )
      ),
      tap(() => this.cargando.set(false))
    ),
    { initialValue: undefined }
  );

  // Solo se puede cancelar si está CONFIRMADA y todavía no empieza
  puedeCancelar = computed(() => {
    const reserva = this.reserva();
    return !!reserva
      && reserva.estado === 'CONFIRMADA'
      && reserva.inicio.toDate() > new Date();
  });

  async cancelar(reserva: Reserva) {

    if (!confirm('¿Seguro que quieres cancelar esta reserva?')) {
      return;
    }

    this.cancelando.set(true);
    this.mensaje.set('');
    this.error.set('');

    try {
      await this.reservasService.cancelarReserva(reserva);
      this.mensaje.set('La reserva fue cancelada.');
    } catch (err) {
      console.error(err);
      this.error.set('No se pudo cancelar la reserva. Inténtalo de nuevo.');
    } finally {
      this.cancelando.set(false);
    }
  }
}
