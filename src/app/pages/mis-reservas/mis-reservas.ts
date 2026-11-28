import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of, switchMap, tap } from 'rxjs';
import { AuthService } from '../../services/auth';
import { ReservasService } from '../../services/reservas';

@Component({
  imports: [RouterLink, DatePipe],
  selector: 'app-mis-reservas',
  styleUrl: './mis-reservas.css',
  templateUrl: './mis-reservas.html',
})
export class MisReservas {

  private authService = inject(AuthService);
  private reservasService = inject(ReservasService);

  cargando = signal(true);
  error = signal('');

  // Reservas del usuario que tiene la sesión iniciada
  reservas = toSignal(
    this.authService.usuario$.pipe(
      switchMap(usuario =>
        usuario
          ? this.reservasService.obtenerMisReservas(usuario.uid).pipe(
              // Ordenamos en el cliente: las más recientes/próximas primero
              map(lista => [...lista].sort(
                (a, b) => b.inicio.toMillis() - a.inicio.toMillis()
              )),
              catchError((err) => {
                console.error(err);
                this.error.set('No se pudieron cargar tus reservas. Intenta más tarde.');
                return of([]);
              })
            )
          : of([])
      ),
      tap(() => this.cargando.set(false))
    ),
    { initialValue: [] }
  );
}
