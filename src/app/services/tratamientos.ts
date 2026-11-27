import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  Firestore,
  collection,
  collectionData,
  query,
  where
} from '@angular/fire/firestore';

// Forma que tiene cada tratamiento guardado en Firestore
export interface Tratamiento {
  id: string;
  nombre: string;
  descripcion: string;
  duracion: number;
  activo: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class TratamientosService {

  private firestore = inject(Firestore);

  // Devuelve solo los tratamientos activos de la colección "tratamientos"
  obtenerTratamientosActivos(): Observable<Tratamiento[]> {
    const referencia = collection(this.firestore, 'tratamientos');
    const consulta = query(referencia, where('activo', '==', true));

    return collectionData(consulta, { idField: 'id' }) as Observable<Tratamiento[]>;
  }
}