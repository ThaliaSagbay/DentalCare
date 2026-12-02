import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import {
  Firestore,
  collection,
  collectionData,
  query,
  where
} from '@angular/fire/firestore';


export interface Horario {
  id: string;
  odontologoId: string;
  diaSemana: string;   
  horaInicio: string;  
  horaFin: string;     // formato 'HH:mm', ej: '13:00'
  activo: boolean;
}


export const DIAS_SEMANA = ['Domingo', 'Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado'];

@Injectable({
  providedIn: 'root'
})
export class HorariosService {

  private firestore = inject(Firestore);

  
  obtenerHorariosDeOdontologo(odontologoId: string): Observable<Horario[]> {
    const referencia = collection(this.firestore, 'horarios');
    const consulta = query(referencia, where('odontologoId', '==', odontologoId));

    return (collectionData(consulta, { idField: 'id' }) as Observable<Horario[]>).pipe(
      map(lista => lista.filter(horario => horario.activo !== false))
    );
  }

  
  nombreDia(fecha: Date): string {
    return DIAS_SEMANA[fecha.getDay()];
  }
}
