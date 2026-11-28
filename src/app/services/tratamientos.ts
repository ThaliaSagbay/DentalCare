import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  Firestore,
  collection,
  collectionData,
  doc,
  docData,
  query,
  where
} from '@angular/fire/firestore';

// Forma que tiene cada tratamiento guardado en Firestore
export interface Tratamiento {
  id: string;
  nombre: string;
  descripcion: string;
  duracionMinutos: number;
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

  // Devuelve un solo tratamiento por su id (para la página de detalle)
  obtenerTratamiento(id: string): Observable<Tratamiento | undefined> {
    return docData(doc(this.firestore, 'tratamientos', id), { idField: 'id' }) as Observable<Tratamiento | undefined>;
  }
}
