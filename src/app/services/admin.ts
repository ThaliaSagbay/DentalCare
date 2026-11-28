import { Injectable, inject } from '@angular/core';
import {
  Firestore,
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  updateDoc,
  where
} from '@angular/fire/firestore';
import { Tratamiento } from './tratamientos';
import { Odontologo } from './odontologos';
import { DIAS_SEMANA, Horario } from './horarios';

// El odontólogo del admin también incluye la lista de tratamientos que atiende
export interface OdontologoAdmin extends Odontologo {
  tratamientos?: string[];
}

// Datos para crear (sin id)
export type DatosTratamiento = Omit<Tratamiento, 'id'>;
export type DatosOdontologo = Omit<OdontologoAdmin, 'id'>;
export type DatosHorario = Omit<Horario, 'id'>;

@Injectable({
  providedIn: 'root'
})
export class AdminService {

  private firestore = inject(Firestore);

  // ---------- Tratamientos (nunca se borran, solo se desactivan) ----------

  // Todos los tratamientos, también los inactivos
  async obtenerTodosLosTratamientos(): Promise<Tratamiento[]> {
    const resultado = await getDocs(collection(this.firestore, 'tratamientos'));
    return resultado.docs.map(d => ({ id: d.id, ...d.data() } as Tratamiento));
  }

  async crearTratamiento(datos: DatosTratamiento) {
    await addDoc(collection(this.firestore, 'tratamientos'), datos);
  }

  async editarTratamiento(id: string, datos: Partial<DatosTratamiento>) {
    await updateDoc(doc(this.firestore, 'tratamientos', id), datos);
  }

  async cambiarEstadoTratamiento(id: string, activo: boolean) {
    await updateDoc(doc(this.firestore, 'tratamientos', id), { activo });
  }

  // ---------- Odontólogos ----------

  // Todos los odontólogos, también los inactivos
  async obtenerTodosLosOdontologos(): Promise<OdontologoAdmin[]> {
    const resultado = await getDocs(collection(this.firestore, 'odontologos'));
    return resultado.docs.map(d => ({ id: d.id, ...d.data() } as OdontologoAdmin));
  }

  async crearOdontologo(datos: DatosOdontologo) {
    await addDoc(collection(this.firestore, 'odontologos'), datos);
  }

  async editarOdontologo(id: string, datos: Partial<DatosOdontologo>) {
    await updateDoc(doc(this.firestore, 'odontologos', id), datos);
  }

  async cambiarEstadoOdontologo(id: string, activo: boolean) {
    await updateDoc(doc(this.firestore, 'odontologos', id), { activo });
  }

  // ---------- Horarios ----------

  // Todas las franjas de un odontólogo, incluso las inactivas
  async obtenerHorariosDeOdontologo(odontologoId: string): Promise<Horario[]> {
    const consulta = query(
      collection(this.firestore, 'horarios'),
      where('odontologoId', '==', odontologoId)
    );
    const resultado = await getDocs(consulta);
    return resultado.docs.map(d => ({ id: d.id, ...d.data() } as Horario));
  }

  // Crear una franja nueva no afecta reservas existentes, solo se valida la hora
  async crearHorario(datos: DatosHorario) {
    this.validarHoras(datos.horaInicio, datos.horaFin);
    await addDoc(collection(this.firestore, 'horarios'), datos);
  }

  // Editar una franja: se revisa que no deje fuera reservas futuras
  async editarHorario(id: string, datos: Partial<DatosHorario>) {
    const referencia = doc(this.firestore, 'horarios', id);
    const actual = { id, ...(await getDoc(referencia)).data() } as Horario;
    const nuevo: Horario = { ...actual, ...datos };

    this.validarHoras(nuevo.horaInicio, nuevo.horaFin);
    await this.revisarReservasFuturas(actual, nuevo);

    await updateDoc(referencia, datos);
  }

  // Activar o desactivar una franja (desactivar también se revisa)
  async cambiarEstadoHorario(id: string, activo: boolean) {
    await this.editarHorario(id, { activo });
  }

  // ---------- Validaciones ----------

  // Comparar textos 'HH:mm' sirve porque tienen siempre el mismo formato
  private validarHoras(horaInicio: string, horaFin: string) {
    if (!horaInicio || !horaFin || horaInicio >= horaFin) {
      throw new Error('HORAS_INVALIDAS');
    }
  }

  // Convierte 'HH:mm' a minutos desde la medianoche. Ej: '09:30' -> 570
  private aMinutos(hora: string): number {
    const partes = hora.split(':');
    return Number(partes[0]) * 60 + Number(partes[1]);
  }

  // Regla: un cambio de horario no puede dejar fuera una reserva futura confirmada.
  // 'antes' es la franja como está ahora y 'despues' como quedaría.
  private async revisarReservasFuturas(antes: Horario, despues: Horario) {

    // 1. Todas las franjas del odontólogo, con el cambio ya aplicado
    const franjas = (await this.obtenerHorariosDeOdontologo(antes.odontologoId))
      .map(h => h.id === antes.id ? despues : h)
      .filter(h => h.activo !== false);

    // 2. Ocupaciones del odontólogo (las canceladas ya no existen).
    // El filtro de fecha se hace aquí para no necesitar índices compuestos.
    const consulta = query(
      collection(this.firestore, 'ocupaciones'),
      where('odontologoId', '==', antes.odontologoId)
    );
    const resultado = await getDocs(consulta);
    const ahora = new Date();

    for (const d of resultado.docs) {
      const ocupacion = d.data();
      const inicio = ocupacion['inicio'].toDate() as Date;
      const fin = ocupacion['fin'].toDate() as Date;

      if (inicio < ahora) {
        continue; // reserva pasada, no importa
      }

      // Solo importan las reservas del día que estamos cambiando
      const dia = DIAS_SEMANA[inicio.getDay()];
      if (dia !== antes.diaSemana && dia !== despues.diaSemana) {
        continue;
      }

      // 3. La reserva debe quedar completa dentro de alguna franja activa de ese día
      const minutosInicio = inicio.getHours() * 60 + inicio.getMinutes();
      const minutosFin = fin.getHours() * 60 + fin.getMinutes();

      const cabe = franjas.some(f =>
        f.diaSemana === dia &&
        this.aMinutos(f.horaInicio) <= minutosInicio &&
        this.aMinutos(f.horaFin) >= minutosFin
      );

      if (!cabe) {
        throw new Error('HORARIO_CON_RESERVAS');
      }
    }
  }
}
