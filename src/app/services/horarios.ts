import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import {
  Firestore,
  collection,
  collectionData,
  query,
  where
} from '@angular/fire/firestore';

// Forma que tiene cada franja de atención guardada en la colección "horarios"
export interface Horario {
  id: string;
  odontologoId: string;
  diaSemana: string;   // 'Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes'
  horaInicio: string;  // formato 'HH:mm', ej: '09:00'
  horaFin: string;     // formato 'HH:mm', ej: '13:00'
  activo: boolean;
}

// Nombres de los días tal como están guardados en Firestore (sin tildes).
// La posición coincide con Date.getDay(): 0 = Domingo, 1 = Lunes, ...
export const DIAS_SEMANA = ['Domingo', 'Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado'];

@Injectable({
  providedIn: 'root'
})
export class HorariosService {

  private firestore = inject(Firestore);

  // Devuelve las franjas activas de un odontólogo
  obtenerHorariosDeOdontologo(odontologoId: string): Observable<Horario[]> {
    const referencia = collection(this.firestore, 'horarios');
    const consulta = query(referencia, where('odontologoId', '==', odontologoId));

    return (collectionData(consulta, { idField: 'id' }) as Observable<Horario[]>).pipe(
      map(lista => lista.filter(horario => horario.activo !== false))
    );
  }

  // Devuelve el nombre del día de una fecha. Ej: un lunes -> 'Lunes'
  nombreDia(fecha: Date): string {
    return DIAS_SEMANA[fecha.getDay()];
  }
}
