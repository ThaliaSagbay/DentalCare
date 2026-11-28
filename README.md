# DentalCare — Plataforma de reservas para una clínica odontológica

Proyecto Integrador · Programación y Plataformas Web · Universidad Politécnica Salesiana · **Fase I: Angular + Firebase**

DentalCare es una aplicación web para consultar tratamientos, ver los odontólogos y sus horarios disponibles, y reservar, consultar o cancelar citas. El administrador gestiona el catálogo de tratamientos, los odontólogos con sus horarios y las reservas.

- **Aplicación publicada:** https://dentalcare-tau-eight.vercel.app
- **Repositorio:** https://github.com/ThaliaSagbay/DentalCare

## Integrantes

| Nombre | Aportes principales |
|---|---|
| Thalía Sagbay | Configuración de Firebase, carga de horarios, servicios de Angular, flujo de reservas, panel de administración, reglas de seguridad de Firestore, consulta de disponibilidad para visitantes, tabla de reservas del administrador y despliegue en Vercel |
| Ariana Riofrío | Script de compatibilidad odontólogo–tratamiento, prototipo HTML/CSS/JS, vista separada del administrador, declaración de uso de IA, README, bocetos, capturas, revisión de usabilidad, pruebas de los flujos y carga de datos de prueba |

## Contexto del dominio

| Concepto de la guía | En DentalCare |
|---|---|
| Servicio | Tratamiento |
| Recurso reservable | Odontólogo |
| Franja de atención | Horario |
| Reserva | Cita |

**Flujo principal:** ver tratamientos → elegir tratamiento → elegir un odontólogo que lo atienda → elegir fecha → elegir una hora disponible → confirmar → consultar o cancelar la cita en "Mis reservas".

| Rol | Qué puede hacer |
|---|---|
| Visitante | Consultar tratamientos, odontólogos y horarios disponibles. Para confirmar una cita debe iniciar sesión. |
| Cliente | Reservar, ver sus reservas con su detalle y estado, y cancelar sus citas confirmadas antes de que empiecen. |
| Administrador | Gestionar tratamientos, odontólogos y horarios; consultar reservas por fecha y estado; cancelarlas o marcarlas como atendidas. |

## Versiones utilizadas

Las versiones de las librerías son las instaladas según `package-lock.json`.

| Herramienta | Versión |
|---|---|
| Angular (`@angular/core`) y Angular CLI | 22.3.0 |
| TypeScript | 6.0.3 |
| AngularFire (`@angular/fire`) | 22.0.0-rc.1 |
| Firebase SDK web (`firebase`) | 12.18.0 |
| Firebase Admin SDK (`firebase-admin`, solo para los scripts) | 14.5.1 |
| RxJS | 7.8.2 |
| npm (indicado en `package.json`) | 11.19.1 |
| Node.js (usado por el equipo) | 26.13.1 |
| Firebase CLI (`firebase-tools`, instalado de forma global) | 15.37.0 |

## Instalación y ejecución

```bash
npm install
npm start
npm run build
```

| Comando | Qué hace |
|---|---|
| `npm install` | Instala las dependencias del proyecto. |
| `npm start` | Ejecuta `ng serve` y abre el servidor de desarrollo en http://localhost:4200. |
| `npm run build` | Ejecuta `ng build` y genera la versión de producción en `dist/dentalcare-app/browser`. |

Durante la compilación aparece un aviso de que el paquete inicial supera el presupuesto de 500 kB. Se debe al tamaño de la librería de Firebase y no impide compilar ni publicar.

## Estructura del proyecto

```
dentalcare-app/
├── src/app/
│   ├── app.config.ts          providers: router, Firebase App, Auth y Firestore
│   ├── app.routes.ts          rutas con carga diferida (lazy) y guards
│   ├── components/            menu (encabezado y navegación) y pie
│   ├── guards/                auth-guard, admin-guard y cliente-guard
│   ├── services/              acceso a Firebase
│   │   ├── auth.ts            registro, inicio y cierre de sesión, perfil y rol
│   │   ├── tratamientos.ts    catálogo y detalle de tratamientos
│   │   ├── odontologos.ts     odontólogos activos
│   │   ├── horarios.ts        franjas de atención y nombre del día
│   │   ├── reservas.ts        ocupaciones, solapamiento, crear, cancelar y atender
│   │   └── admin.ts           gestión de tratamientos, odontólogos y horarios
│   └── pages/
│       ├── inicio, tratamientos, detalle-tratamiento
│       ├── registro, acceso
│       ├── reservar, mis-reservas, detalle-reserva
│       └── admin, admin-tratamientos, admin-odontologos, admin-reservas
├── src/environments/          configuración web de Firebase
├── prototipo/                 prototipo inicial en HTML, CSS y JavaScript
├── docs/                      informe, bocetos y capturas
├── firestore.rules            reglas de seguridad por rol y propiedad
├── firebase.json              reglas de Firestore (y hosting de Firebase, no usado en la entrega)
├── vercel.json                redirige todas las rutas a index.html en Vercel
├── horarios.cjs               script para cargar los horarios de ejemplo
├── compatibilidad.cjs         script que asigna qué tratamientos atiende cada odontólogo
└── DECLARACION-IA.md          declaración de uso de inteligencia artificial
```

Las consultas y escrituras a Firebase se hacen en los servicios de `src/app/services`. Los componentes solo llaman a esos servicios; la única excepción es que la página de reserva usa el tipo `Timestamp` para enviar las fechas al servicio. Así, en la Fase II bastará con cambiar los servicios para usar la API de Spring Boot.

### Rutas

| Ruta | Acceso | Guard |
|---|---|---|
| `/`, `/tratamientos`, `/tratamientos/:id` | Público | — |
| `/registro`, `/acceso` | Público | — |
| `/reservar` | Público para consultar disponibilidad; confirmar requiere sesión de cliente. El administrador es enviado a su panel. | `clienteGuard` |
| `/mis-reservas`, `/mis-reservas/:id` | Cliente con sesión | `authGuard`, `clienteGuard` |
| `/admin`, `/admin/tratamientos`, `/admin/odontologos`, `/admin/reservas` | Solo administrador | `authGuard`, `adminGuard` |

- `authGuard`: si no hay sesión, envía a `/acceso`.
- `adminGuard`: si el rol no es `administrador`, envía a `/`.
- `clienteGuard`: si el rol es `administrador`, envía a `/admin`.

## Configuración de Firebase

1. Crear un proyecto en [Firebase Console](https://console.firebase.google.com).
2. Activar **Authentication → Correo electrónico/contraseña**.
3. Crear **Cloud Firestore**.
4. Registrar una app web y copiar su configuración en `src/environments/environment.ts`:

   ```ts
   export const environment = {
     firebase: {
       apiKey: '...',
       authDomain: 'TU-PROYECTO.firebaseapp.com',
       projectId: 'TU-PROYECTO',
       storageBucket: 'TU-PROYECTO.firebasestorage.app',
       messagingSenderId: '...',
       appId: '...'
     }
   };
   ```

   > La configuración web de Firebase no es secreta: los datos los protegen las reglas de Firestore. Lo que nunca se sube es `serviceAccountKey.json`, que está en `.gitignore`.

5. Cambiar el id del proyecto en `.firebaserc` y publicar las reglas de seguridad:

   ```bash
   npm install -g firebase-tools
   firebase login
   firebase deploy --only firestore:rules
   ```

6. Publicar la aplicación en **Vercel**:
   1. Importar el repositorio de GitHub en [vercel.com](https://vercel.com) (**Add New → Project**).
   2. Configurar **Build Command:** `npm run build` y **Output Directory:** `dist/dentalcare-app/browser`.
   3. Agregar el dominio de Vercel en Firebase Console → **Authentication → Settings → Authorized domains**.

   El archivo `vercel.json` redirige todas las rutas a `index.html`, para que las rutas internas funcionen al recargar. Cada `push` a la rama `main` vuelve a publicar la aplicación automáticamente.

### Colecciones de Firestore

| Colección | Campos |
|---|---|
| `usuarios/{uid}` | `nombre`, `email`, `rol` (`cliente` o `administrador`), `fechaCreacion` (Timestamp del servidor) |
| `tratamientos` | `nombre`, `descripcion`, `duracionMinutos` (número), `activo` |
| `odontologos` | `nombre`, `especialidad`, `activo`, `tratamientos` (lista de IDs de los tratamientos que atiende) |
| `horarios` | `odontologoId`, `diaSemana` (`Lunes`, `Martes`, `Miercoles`, `Jueves`, `Viernes`, sin tilde), `horaInicio` y `horaFin` (texto `HH:mm`), `activo` |
| `reservas` | `clienteId`, `clienteNombre`, `clienteEmail`, `tratamientoId`, `tratamientoNombre`, `duracion` (minutos), `odontologoId`, `odontologoNombre`, `fecha` (texto `YYYY-MM-DD`), `inicio` y `fin` (Timestamp), `estado`, `fechaCreacion` (Timestamp del servidor) |
| `ocupaciones/{idReserva}` | `odontologoId`, `fecha` (texto `YYYY-MM-DD`), `inicio` y `fin` (Timestamp) |

Detalles importantes:

- **Compatibilidad:** si un odontólogo no tiene el campo `tratamientos` o la lista está vacía, la aplicación considera que atiende todos los tratamientos.
- **Ocupaciones:** guardan solo el horario ocupado, sin datos del cliente, para que cualquiera pueda consultar la disponibilidad sin leer reservas ajenas. Cada ocupación usa el mismo id que su reserva y se crea en el mismo *batch*. Al cancelar la reserva, su ocupación se elimina y la hora queda libre. Al marcarla como atendida, la ocupación se conserva como historial.
- **Fechas:** `fecha` se guarda como texto para buscar las reservas de un día; `inicio` y `fin` se guardan como Timestamp para comparar horarios.

### Datos de ejemplo

Los datos de ejemplo se cargan con dos scripts locales que usan `firebase-admin`:

```bash
node horarios.cjs
node compatibilidad.cjs
```

- `horarios.cjs` crea las franjas de lunes a viernes de los tres odontólogos. Si la colección `horarios` ya tiene documentos, no agrega nada para evitar duplicados.
- `compatibilidad.cjs` guarda en cada odontólogo la lista de tratamientos que atiende, buscando los tratamientos por su nombre.

Ambos scripts necesitan una clave de cuenta de servicio en `serviceAccountKey.json` (Configuración del proyecto → Cuentas de servicio → Generar nueva clave privada). **Ese archivo no se sube al repositorio.** Todos los datos son ficticios.

### Cuentas de prueba

Las credenciales del cliente y del administrador de prueba se comparten con el docente por el canal privado de la actividad en AVAC, nunca en este repositorio.

## Procedimiento para asignar el rol administrador

El registro público **siempre** crea usuarios con `rol: 'cliente'`, y las reglas de Firestore impiden que un usuario cambie su propio rol. El administrador se asigna de forma controlada desde la consola:

1. La persona se registra normalmente en `/registro`.
2. En Firebase Console → **Authentication → Users**, copiar su **UID**.
3. En **Firestore Database → usuarios → {UID}**, editar el campo `rol` y escribir exactamente `administrador` (minúsculas, sin tilde).
4. La persona cierra sesión y vuelve a entrar: es enviada directamente al panel de administración y en el menú aparece "Administración".

La consola de Firebase no pasa por las reglas de seguridad; por eso solo quien tiene acceso al proyecto puede hacer este cambio.

## Reglas de negocio implementadas

- Un odontólogo **no puede tener dos reservas activas superpuestas**. Hay cruce si `nuevoInicio < finExistente && nuevoFin > inicioExistente`; una cita puede empezar justo cuando termina otra.
- `fin = inicio + duración del tratamiento`.
- Solo se ofrecen horas futuras cuyo intervalo completo cabe dentro de una franja de atención del odontólogo. Antes de guardar, se vuelve a comprobar que la hora sea futura y siga libre.
- Solo se muestran odontólogos activos y compatibles con el tratamiento elegido.
- Estados: `CONFIRMADA` (al crear), `CANCELADA` (libera el horario) y `ATENDIDA` (conserva la ocupación). Los dos últimos son finales.
- El cliente cancela sus reservas confirmadas antes de que empiecen. El administrador cancela cualquier reserva confirmada y la marca como atendida cuando ya terminó.
- Las reservas nunca se borran: las canceladas y atendidas quedan como historial.
- Tratamientos, odontólogos y horarios se **desactivan**, no se eliminan.
- No se permite editar ni desactivar un horario si deja fuera reservas futuras confirmadas.
- Cada reserva guarda su propio inicio y fin, así que cambiar la duración de un tratamiento no modifica las citas existentes.

### Seguridad (`firestore.rules`)

- **Tratamientos, odontólogos y horarios:** lectura pública; crear y editar solo el administrador; nunca se borran.
- **Reservas:** solo un usuario con sesión puede crear una reserva, a su nombre, en estado `CONFIRMADA` y con inicio futuro. Cada cliente lee y cancela **solo las suyas**; el administrador lee todas, las cancela o las marca como atendidas. Solo se puede cambiar el estado y las reservas nunca se borran.
- **Ocupaciones:** lectura pública, porque no tienen datos del cliente. Se crean solo junto con una reserva del mismo usuario y con los mismos datos; las borra el dueño de la reserva o el administrador; no se editan.
- **Usuarios:** cada uno lee su perfil y el administrador lee todos. El registro solo puede crear el rol `cliente` y nadie puede cambiar su propio rol.

### Zona horaria

El negocio trabaja en **America/Guayaquil (UTC-5)**. Las fechas se construyen con la hora local del navegador (`new Date(año, mes, día, h, m)`) y se guardan como Timestamp de Firestore.

## Limitaciones conocidas (Fase I)

- La comprobación de cruces y de que la cita quepa en el horario se hace en la aplicación con los datos de Firestore. Las reglas no repiten esa validación y no se controla la concurrencia (dos personas confirmando la misma hora en el mismo instante). Según la guía, esto se resolverá en la Fase II con el backend.
- La revisión de que un cambio de horario no afecte reservas futuras también se hace en la aplicación, no en las reglas.
- Se asume que el navegador está en la zona horaria America/Guayaquil.
- Si un visitante consulta la disponibilidad y luego inicia sesión, la aplicación no lo devuelve automáticamente al formulario con lo que había elegido.
- No hay pagos, notificaciones, cuentas por profesional ni recuperación de contraseña, porque no forman parte del alcance mínimo.

## Prototipo y evolución a Angular

El prototipo inicial está en la carpeta `prototipo/` y se abre con doble clic en `prototipo/index.html`. Tiene una página con estructura semántica (`header`, `nav`, `main`, `section`, `article` y `footer`), estilos adaptables con grid y media queries, y un simulador de cita que valida con JavaScript el nombre del paciente y que la fecha no sea anterior a hoy, mostrando el resultado sin recargar la página.

En Angular conservamos esa idea y la llevamos más lejos: el catálogo de tratamientos se lee desde Firestore, el simulador se convirtió en el formulario real de reserva con odontólogos compatibles y horas disponibles, y la interfaz se separó en componentes reutilizables (menú, pie y una página por pantalla), cada uno con su propia ruta.

## Documentación adicional

- Declaración de uso de IA: [`DECLARACION-IA.md`](DECLARACION-IA.md)
- Informe final de la Fase I: [`docs/Informe_Fase1_DentalCare.pdf`](docs/Informe_Fase1_DentalCare.pdf)
- Bocetos: [`docs/bocetos/`](docs/bocetos/)
- Capturas de los flujos: [`docs/capturas/`](docs/capturas/)