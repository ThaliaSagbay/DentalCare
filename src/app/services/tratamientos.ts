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

  
  obtenerTratamientosActivos(): Observable<Tratamiento[]> {
    const referencia = collection(this.firestore, 'tratamientos');
    const consulta = query(referencia, where('activo', '==', true));

    return collectionData(consulta, { idField: 'id' }) as Observable<Tratamiento[]>;
  }

  obtenerTratamiento(id: string): Observable<Tratamiento | undefined> {
    return docData(doc(this.firestore, 'tratamientos', id), { idField: 'id' }) as Observable<Tratamiento | undefined>;
  }
}
