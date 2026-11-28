# DentalCare — Plataforma de reservas para clínica odontológica

Proyecto Integrador · Programación y Plataformas Web (UPS) · **Fase I: Angular + Firebase**

Aplicación web para consultar tratamientos, ver la disponibilidad de los odontólogos y reservar, consultar o cancelar citas. El administrador gestiona el catálogo, los horarios y las reservas.

**Versión publicada:** https://dentalcare-b8f6f.web.app

## Integrantes

## Integrantes

| Nombre | Aportes principales |
|---|---|
| Thalía Sagbay | Configuración de Firebase, carga de horarios, servicios de Angular, flujo de reservas, panel de administración, reglas de seguridad de Firestore |
| Ariana Riofrío | Script de compatibilidad odontólogo–tratamiento, prototipo HTML/CSS/JS, vista separada del administrador, declaración de uso de IA, README, pruebas de los flujos, carga de datos de prueba | flujo  de la aplicación |


## Contexto del dominio

| Proyecto común | DentalCare |
|---|---|
| Servicio | Tratamiento |
| Recurso reservable | Odontólogo |
| Franja de atención | Horario |
| Reserva | Cita |

Flujo principal: ver tratamientos → elegir tratamiento y odontólogo → elegir fecha → elegir hora disponible → confirmar → consultar o cancelar en "Mis reservas".

## Versiones utilizadas

| Herramienta | Versión |
|---|---|
| Node.js | 26.13.1 |
| npm | 11.20.0 |
| Angular / Angular CLI | 22.3.0 |
| TypeScript | 6.0 |
| @angular/fire | 22.0.0-rc.1 |
| Firebase (SDK web) | 12.18 |
| Firebase CLI (firebase-tools) | 15.37.0 |

## Instalación y ejecución

```bash
npm install          # instala dependencias
npm start            # servidor de desarrollo en http://localhost:4200
npm run build        # compila en dist/dentalcare-app/browser
```

## Estructura del proyecto

```
src/app/
├── app.config.ts        # providers: router, Firebase App, Auth y Firestore
├── app.routes.ts        # rutas (lazy) y guards
├── components/          # menu (encabezado/navegación) y pie
├── guards/              # auth-guard (sesión), admin-guard (solo administrador) y cliente-guard (solo cliente)
├── services/            # ÚNICO lugar donde se usa Firebase
│   ├── auth.ts          # registro, login, logout, perfil y rol
│   ├── tratamientos.ts  # catálogo de tratamientos
│   ├── odontologos.ts   # odontólogos activos
│   ├── horarios.ts      # franjas de atención
│   ├── reservas.ts      # disponibilidad, solapamiento, crear/cancelar/atender
│   └── admin.ts         # gestión de catálogo y horarios
└── pages/
    ├── inicio, tratamientos, detalle-tratamiento
    ├── registro, acceso
    ├── reservar, mis-reservas, detalle-reserva
    └── admin, admin-tratamientos, admin-odontologos, admin-reservas
firestore.rules          # reglas de seguridad por rol y propiedad
firebase.json            # hosting (rewrite a index.html) y reglas
horarios.cjs             # script para cargar horarios de ejemplo
compatibilidad.cjs       # script que asigna qué tratamientos atiende cada odontólogo
prototipo/               # prototipo inicial en HTML, CSS y JavaScript
DECLARACION-IA.md        # declaración de uso de inteligencia artificial
```

Los componentes **nunca** llaman a Firebase directamente: siempre pasan por un servicio de `src/app/services`. Así en la Fase II solo habrá que cambiar los servicios para usar la API de Spring Boot.

### Rutas

| Ruta | Acceso |
|---|---|
| `/`, `/tratamientos`, `/tratamientos/:id` | Público |
| `/registro`, `/acceso` | Público |
| `/reservar`, `/mis-reservas`, `/mis-reservas/:id` | Cliente con sesión (el administrador es enviado a su panel) |
| `/admin`, `/admin/tratamientos`, `/admin/odontologos`, `/admin/reservas` | Solo administrador |

## Configuración de Firebase

1. Crear un proyecto en [Firebase Console](https://console.firebase.google.com).
2. Activar **Authentication → Correo/contraseña**.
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
   > La configuración web de Firebase no es un secreto (la protegen las reglas de Firestore). Lo que **no** se sube nunca es `serviceAccountKey.json` (está en `.gitignore`).

5. Cambiar el id del proyecto en `.firebaserc` y publicar reglas y hosting:

   ```bash
   npm i -g firebase-tools
   firebase login
   firebase deploy --only firestore:rules
   npm run build
   firebase deploy --only hosting
   ```

### Colecciones de Firestore

| Colección | Campos |
|---|---|
| `usuarios/{uid}` | `nombre`, `email`, `rol` (`cliente` \| `administrador`), `fechaCreacion` |
| `tratamientos` | `nombre`, `descripcion`, `duracionMinutos`, `activo` |
| `odontologos` | `nombre`, `especialidad`, `activo`, `tratamientos` (ids que atiende; vacío = todos) |
| `horarios` | `odontologoId`, `diaSemana` (`Lunes`..`Viernes`), `horaInicio`, `horaFin` (`HH:mm`), `activo` |
| `reservas` | `clienteId`, `clienteNombre`, `clienteEmail`, `tratamientoId`, `tratamientoNombre`, `duracion`, `odontologoId`, `odontologoNombre`, `fecha`, `inicio`, `fin`, `estado`, `fechaCreacion` |
| `ocupaciones/{idReserva}` | `odontologoId`, `fecha`, `inicio`, `fin` (horas ocupadas **sin datos del cliente**, para calcular disponibilidad) |

### Datos de ejemplo

Los horarios de ejemplo se cargan con `node horarios.cjs` y la compatibilidad entre odontólogos y tratamientos con `node compatibilidad.cjs`. Estos scripts usan `firebase-admin` y necesitan una clave de cuenta de servicio en `serviceAccountKey.json` (Configuración del proyecto → Cuentas de servicio → Generar clave). **Ese archivo no se sube al repositorio.** Todos los datos son ficticios.

**Cuentas de prueba:** las credenciales del cliente y del administrador de prueba se comparten con el docente por el canal privado de la actividad en AVAC, nunca en este repositorio.

## Procedimiento para asignar el rol administrador

El registro público **siempre** crea usuarios con `rol: 'cliente'`, y las reglas de Firestore impiden que un usuario se cambie el rol a sí mismo. El administrador se asigna de forma controlada desde la consola:

1. El usuario se registra normalmente en `/registro`.
2. En Firebase Console → **Authentication → Users**, copiar su **UID**.
3. En **Firestore Database → usuarios → {UID}**, editar el campo `rol` y escribir exactamente `administrador` (minúsculas, sin tilde).
4. El usuario cierra sesión y vuelve a entrar: es enviado directamente al panel de administración y en el menú aparece el enlace "Administración".

La consola de Firebase no pasa por las reglas de seguridad, por eso solo quien tenga acceso al proyecto puede hacer este cambio.

## Reglas de negocio implementadas

- Un odontólogo **no puede tener dos reservas activas superpuestas**: se rechaza si `nuevoInicio < finExistente && nuevoFin > inicioExistente`. Una cita puede empezar justo cuando termina otra.
- `fin = inicio + duración del tratamiento`, el inicio debe ser futuro y todo el intervalo debe caber en una franja de atención.
- Estados: `CONFIRMADA` (al crear), `CANCELADA` (libera el horario) y `ATENDIDA` (conserva la ocupación). Los dos últimos son finales.
- El cliente cancela sus reservas confirmadas antes de que empiecen; el administrador cancela cualquiera y marca como atendida cuando ya terminó.
- Tratamientos y odontólogos se **desactivan**, no se eliminan.
- No se permite cambiar un horario si deja fuera reservas futuras confirmadas.

### Seguridad (`firestore.rules`)

- Catálogo, horarios y ocupaciones: lectura pública, escritura solo administrador.
- Reservas: cada cliente lee y cancela **solo las suyas**; el administrador lee y gestiona todas. Las reservas nunca se borran.
- `usuarios`: cada uno lee su perfil; nadie puede asignarse el rol administrador.

### Zona horaria

El negocio trabaja en **America/Guayaquil (UTC-5)**. Las fechas se construyen en hora local del navegador (`new Date(año, mes, día, h, m)`) y se guardan como `Timestamp` de Firestore.

## Limitaciones conocidas (Fase I)

- La validación de solapamiento se hace en el cliente con los datos de Firestore; **no** se controla la concurrencia (dos personas reservando el mismo horario en el mismo instante). Se resolverá en la Fase II con el backend.
- Se asume que el navegador está en la zona horaria America/Guayaquil.
- Si un visitante pulsa "Reservar" sin sesión, después de iniciar sesión no vuelve automáticamente al formulario con el tratamiento elegido.
- No hay pagos, notificaciones, cuentas por profesional ni recuperación de contraseña.

## Prototipo y evolución a Angular

El prototipo inicial está en la carpeta `prototipo/` y se abre con doble clic en `prototipo/index.html`. Tiene una página con estructura semántica (header, nav, main, section, article y footer), estilos adaptables con grid y media queries, y un simulador de cita que valida con JavaScript el nombre del paciente y que la fecha no sea anterior a hoy, mostrando el resultado sin recargar la página.

En Angular conservamos esa idea y la llevamos más lejos: el catálogo de tratamientos se lee desde Firestore, el simulador se convirtió en el formulario real de reserva con odontólogos compatibles y horas disponibles, y la interfaz se separó en componentes reutilizables (menú, pie y una página por pantalla), cada uno con su propia ruta.

## Documentación adicional

- Declaración de uso de IA: [`DECLARACION-IA.md`](DECLARACION-IA.md)
- Informe final de la Fase I
- Bocetos, capturas y revisión de usabilidad (Documento externo)