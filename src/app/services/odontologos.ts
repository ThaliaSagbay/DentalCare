import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import {
  Firestore,
  collection,
  collectionData
} from '@angular/fire/firestore';


export interface Odontologo {
  id: string;
  nombre: string;
  especialidad: string;
  activo?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class OdontologosService {

  private firestore = inject(Firestore);

  
  obtenerOdontologosActivos(): Observable<Odontologo[]> {
    const referencia = collection(this.firestore, 'odontologos');

    return (collectionData(referencia, { idField: 'id' }) as Observable<Odontologo[]>).pipe(
      map(lista => lista.filter(odontologo => odontologo.activo !== false))
    );
  }
}