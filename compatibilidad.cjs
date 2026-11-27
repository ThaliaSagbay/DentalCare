
const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

const serviceAccount = require('./serviceAccountKey.json');

initializeApp({
  credential: cert(serviceAccount)
});

const db = getFirestore();

// tratamientos que atiende cada odontólogo 
const compatibilidad = [
  {
    id: 'prLFjLDOPrujIB9qCtLb', // Julio Lima - Ortodoncia
    tratamientos: ['Control de ortodoncia', 'Consulta odontológica', 'Limpieza dental']
  },
  {
    id: 'd9rd7tRP5rWMVFSeXzYC', // Luisa Torres - Endodoncia
    tratamientos: ['Endodoncia', 'Restauración dental', 'Consulta odontológica']
  },
  {
    id: '0oqrPpdRFoiGcmvAEzEc', // Fernanda López - Odontología general
    tratamientos: [
      'Consulta odontológica',
      'Limpieza dental',
      'Blanqueamiento dental',
      'Restauración dental',
      'Extracción dental'
    ]
  }
];

function normalizar(texto) {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

async function asignarTratamientos() {
  try {
    const tratamientos = await db.collection('tratamientos').get();
    const idPorNombre = {};

    tratamientos.forEach(documento => {
      idPorNombre[normalizar(documento.data().nombre)] = documento.id;
    });

    for (const odontologo of compatibilidad) {
      const ids = [];

      for (const nombre of odontologo.tratamientos) {
        const id = idPorNombre[normalizar(nombre)];

        if (!id) {
          console.log('NO ENCONTRADO en Firestore:', nombre, '-> revisa el nombre');
        } else {
          ids.push(id);
        }
      }

      await db.collection('odontologos').doc(odontologo.id).update({
        tratamientos: ids
      });

      console.log('Odontólogo', odontologo.id, '->', ids.length, 'tratamientos asignados');
    }

    console.log('--------------------------');
    console.log('Compatibilidad guardada correctamente');

  } catch (error) {
    console.error('Error:', error);
  }
}

asignarTratamientos();