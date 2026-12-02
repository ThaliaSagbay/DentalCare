import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of, tap } from 'rxjs';
import { TratamientosService } from '../../services/tratamientos';
import { AuthService } from '../../services/auth';

@Component({
  imports: [RouterLink],
  selector: 'app-tratamientos',
  styleUrl: './tratamientos.css',
  templateUrl: './tratamientos.html',
})
export class Tratamientos {

  private tratamientosService = inject(TratamientosService);
  private authService = inject(AuthService);

  // El administrador no reserva citas: ve un acceso a la gestión del catálogo
  esAdministrador = computed(() => this.authService.perfil()?.rol === 'administrador');

  cargando = signal(true);
  error = signal('');

  // Lista de tratamientos que llega desde Firestore
  tratamientos = toSignal(
    this.tratamientosService.obtenerTratamientosActivos().pipe(
      // Cuando llegan los datos, dejamos de mostrar "Cargando..."
      tap(() => this.cargando.set(false)),
      // Si algo falla, mostramos un mensaje en lugar de romper la página
      catchError((err) => {
        console.error(err);
        this.error.set('No se pudieron cargar los tratamientos. Intenta más tarde.');
        this.cargando.set(false);
        return of([]);
      })
    ),
    { initialValue: [] }
  );
}