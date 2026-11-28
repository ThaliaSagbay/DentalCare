import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  Firestore,
  Timestamp,
  collection,
  collectionData,
  doc,
  docData,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch
} from '@angular/fire/firestore';

// Estados posibles de una reserva
export type EstadoReserva = 'CONFIRMADA' | 'CANCELADA' | 'ATENDIDA';

// Forma de cada reserva guardada en la colección "reservas".
// Guardamos también los nombres para no tener que buscarlos cada vez.
export interface Reserva {
  id: string;
  clienteId: string;
  clienteNombre: string;
  clienteEmail: string;
  tratamientoId: string;
  tratamientoNombre: string;
  duracion: number;        // minutos
  odontologoId: string;
  odontologoNombre: string;
  fecha: string;           // 'YYYY-MM-DD', sirve para buscar por día
  inicio: Timestamp;
  fin: Timestamp;
  estado: EstadoReserva;
}

// Datos que se necesitan para crear una reserva nueva
export type NuevaReserva = Omit<Reserva, 'id' | 'estado'>;

// La colección "ocupaciones" guarda SOLO el horario ocupado de cada odontólogo,
// sin datos del cliente. Así cualquier persona puede ver qué horas están ocupadas
// sin poder leer las reservas de otros clientes.
// El id de la ocupación es el MISMO id de su reserva.
export interface Ocupacion {
  id: string;
  odontologoId: string;
  fecha: string;
  inicio: Timestamp;
  fin: Timestamp;
}

@Injectable({
  providedIn: 'root'
})
export class ReservasService {

  private firestore = inject(Firestore);

  // ---------- Disponibilidad ----------

  // Trae las horas ocupadas de un odontólogo en un día ('YYYY-MM-DD')
  async obtenerOcupaciones(odontologoId: string, fecha: string): Promise<Ocupacion[]> {
    const referencia = collection(this.firestore, 'ocupaciones');
    const consulta = query(
      referencia,
      where('odontologoId', '==', odontologoId),
      where('fecha', '==', fecha)
    );

    const resultado = await getDocs(consulta);
    return resultado.docs.map(d => ({ id: d.id, ...d.data() } as Ocupacion));
  }

  // Regla central: hay solapamiento si nuevoInicio < finExistente y nuevoFin > inicioExistente
  haySolapamiento(nuevoInicio: Date, nuevoFin: Date, ocupaciones: Ocupacion[]): boolean {
    return ocupaciones.some(o =>
      nuevoInicio < o.fin.toDate() && nuevoFin > o.inicio.toDate()
    );
  }

  // Un odontólogo atiende un tratamiento si no tiene lista de tratamientos
  // (atiende todos) o si el tratamiento está en su lista.
  esCompatible(odontologo: { tratamientos?: string[] }, tratamientoId: string): boolean {
    if (!odontologo.tratamientos || odontologo.tratamientos.length === 0) {
      return true;
    }
    return odontologo.tratamientos.includes(tratamientoId);
  }

  // ---------- Cliente ----------

  // Crea una reserva CONFIRMADA y su ocupación al mismo tiempo (batch).
  // Antes vuelve a revisar que la hora siga libre.
  async crearReserva(datos: NuevaReserva) {

    if (datos.inicio.toDate() <= new Date()) {
      throw new Error('FECHA_PASADA');
    }

    const ocupaciones = await this.obtenerOcupaciones(datos.odontologoId, datos.fecha);

    if (this.haySolapamiento(datos.inicio.toDate(), datos.fin.toDate(), ocupaciones)) {
      throw new Error('HORARIO_OCUPADO');
    }

    // Creamos una referencia nueva para obtener un id
    const reservaRef = doc(collection(this.firestore, 'reservas'));
    const ocupacionRef = doc(this.firestore, 'ocupaciones', reservaRef.id);

    const batch = writeBatch(this.firestore);

    batch.set(reservaRef, {
      ...datos,
      estado: 'CONFIRMADA',
      fechaCreacion: serverTimestamp()
    });

    batch.set(ocupacionRef, {
      odontologoId: datos.odontologoId,
      fecha: datos.fecha,
      inicio: datos.inicio,
      fin: datos.fin
    });

    await batch.commit();
    return reservaRef.id;
  }

  // Reservas de un cliente
  obtenerMisReservas(clienteId: string): Observable<Reserva[]> {
    const referencia = collection(this.firestore, 'reservas');
    const consulta = query(referencia, where('clienteId', '==', clienteId));

    return collectionData(consulta, { idField: 'id' }) as Observable<Reserva[]>;
  }

  // Una sola reserva por su id
  obtenerReserva(id: string): Observable<Reserva | undefined> {
    return docData(doc(this.firestore, 'reservas', id), { idField: 'id' }) as Observable<Reserva | undefined>;
  }

  // Cancela una reserva CONFIRMADA y libera el horario (borra su ocupación).
  // La reserva NO se borra: queda guardada con estado CANCELADA.
  async cancelarReserva(reserva: Reserva) {

    if (reserva.estado !== 'CONFIRMADA') {
      throw new Error('ESTADO_NO_PERMITIDO');
    }

    const batch = writeBatch(this.firestore);
    batch.update(doc(this.firestore, 'reservas', reserva.id), { estado: 'CANCELADA' });
    batch.delete(doc(this.firestore, 'ocupaciones', reserva.id));
    await batch.commit();
  }

  // ---------- Administrador ----------

  // Todas las reservas de un día ('YYYY-MM-DD')
  obtenerReservasPorFecha(fecha: string): Observable<Reserva[]> {
    const referencia = collection(this.firestore, 'reservas');
    const consulta = query(referencia, where('fecha', '==', fecha));

    return collectionData(consulta, { idField: 'id' }) as Observable<Reserva[]>;
  }

  // Marca como ATENDIDA una reserva CONFIRMADA que ya terminó.
  // La ocupación se queda, porque la atendida conserva el historial.
  async marcarAtendida(reserva: Reserva) {

    if (reserva.estado !== 'CONFIRMADA') {
      throw new Error('ESTADO_NO_PERMITIDO');
    }

    if (reserva.fin.toDate() > new Date()) {
      throw new Error('AUN_NO_TERMINA');
    }

    await updateDoc(doc(this.firestore, 'reservas', reserva.id), { estado: 'ATENDIDA' });
  }
}
