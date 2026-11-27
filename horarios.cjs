
const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

const serviceAccount = require('./serviceAccountKey.json');

initializeApp({
  credential: cert(serviceAccount)
});

const db = getFirestore();

const odontologos = [
  {
    nombre: 'Julio Lima',
    id: 'prLFjLDOPrujIB9qCtLb',
    manana: ['09:00', '13:00'],
    tarde: ['14:00', '18:00']
  },
  {
    nombre: 'Luisa Torres',
    id: 'd9rd7tRP5rWMVFSeXzYC',
    manana: ['10:00', '13:30'],
    tarde: ['14:30', '19:00']
  },
  {
    nombre: 'Fernanda Lopez',
    id: '0oqrPpdRFoiGcmvAEzEc',
    manana: ['09:00', '12:00'],
    tarde: ['13:00', '17:00']
  }
];

const dias = [
  'Lunes',
  'Martes',
  'Miercoles',
  'Jueves',
  'Viernes'
];

async function cargarHorarios() {
  try {
    // Comprobar que los odontólogos existan
    for (const odontologo of odontologos) {
      const documento = await db
        .collection('odontologos')
        .doc(odontologo.id)
        .get();

      if (!documento.exists) {
        throw new Error(
          'No existe el odontólogo: ' + odontologo.nombre
        );
      }
    }

    // Comprobar que horarios esté vacía
    const existentes = await db.collection('horarios').get();

    if (!existentes.empty) {
      console.log(
        'La colección horarios no está vacía. No se agregaron datos.'
      );
      console.log('Documentos encontrados:', existentes.size);
      return;
    }

    const batch = db.batch();
    let agregados = 0;

    for (const odontologo of odontologos) {
      for (const dia of dias) {
        const turnos = [
          odontologo.manana,
          odontologo.tarde
        ];

        for (const turno of turnos) {
          const nuevoDocumento = db
            .collection('horarios')
            .doc();

          batch.set(nuevoDocumento, {
            odontologoId: odontologo.id,
            diaSemana: dia,
            horaInicio: turno[0],
            horaFin: turno[1],
            activo: true
          });

          agregados++;
        }
      }
    }

    await batch.commit();

    console.log('--------------------------');
    console.log('Carga terminada correctamente');
    console.log('Horarios agregados:', agregados);
    console.log('Julio Lima: 10');
    console.log('Luisa Torres: 10');
    console.log('Fernanda Lopez: 10');
    console.log('Total: 30');
    console.log('--------------------------');

  } catch (error) {
    console.error('Error:', error.message);
  }
}

cargarHorarios();
