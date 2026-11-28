import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, of, switchMap, tap } from 'rxjs';
import { TratamientosService } from '../../services/tratamientos';
import { OdontologosService } from '../../services/odontologos';
import { ReservasService } from '../../services/reservas';
import { AuthService } from '../../services/auth';

@Component({
  imports: [RouterLink],
  selector: 'app-detalle-tratamiento',
  styleUrl: './detalle-tratamiento.css',
  templateUrl: './detalle-tratamiento.html',
})
export class DetalleTratamiento {

  private ruta = inject(ActivatedRoute);
  private tratamientosService = inject(TratamientosService);
  private odontologosService = inject(OdontologosService);
  private reservasService = inject(ReservasService);

  private authService = inject(AuthService);

  esAdministrador = computed(() => this.authService.perfil()?.rol === 'administrador');


  cargando = signal(true);

  
  tratamiento = toSignal(
    this.ruta.paramMap.pipe(
      switchMap(parametros =>
        this.tratamientosService.obtenerTratamiento(parametros.get('id') ?? '').pipe(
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

  private odontologos = toSignal(
    this.odontologosService.obtenerOdontologosActivos().pipe(catchError(() => of([]))),
    { initialValue: [] }
  );

  
  especialistas = computed(() => {
    const tratamiento = this.tratamiento();
    if (!tratamiento) {
      return [];
    }
    return this.odontologos().filter(o =>
      this.reservasService.esCompatible(o as { tratamientos?: string[] }, tratamiento.id)
    );
  });
}
