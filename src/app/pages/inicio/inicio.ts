import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { AuthService } from '../../services/auth';
import { TratamientosService } from '../../services/tratamientos';
import { OdontologosService } from '../../services/odontologos';

@Component({
  imports: [RouterLink],
  selector: 'app-inicio',
  styleUrl: './inicio.css',
  templateUrl: './inicio.html',
})
export class Inicio {

  authService = inject(AuthService);
  
  esAdministrador = computed(() => this.authService.perfil()?.rol === 'administrador');
  private tratamientosService = inject(TratamientosService);
  private odontologosService = inject(OdontologosService);

  // Datos que llegan desde Firestore
  tratamientos = toSignal(this.tratamientosService.obtenerTratamientosActivos(), { initialValue: [] });
  odontologos = toSignal(this.odontologosService.obtenerOdontologosActivos(), { initialValue: [] });

  // Pasos para reservar (texto fijo de la página)
  pasos = [
    { numero: '01', titulo: 'Crea tu cuenta', texto: 'Regístrate gratis con tu correo.' },
    { numero: '02', titulo: 'Elige tu tratamiento', texto: 'Selecciona el servicio y el especialista.' },
    { numero: '03', titulo: 'Reserva tu horario', texto: 'Escoge el día y la hora que prefieras.' },
  ];

  // Devuelve las iniciales de un nombre. Ej: "Julio Lima" -> "JL"
  iniciales(nombre: string): string {
    return nombre
      .split(' ')
      .map(palabra => palabra.charAt(0))
      .join('')
      .substring(0, 2)
      .toUpperCase();
  }
}