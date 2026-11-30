# Declaración de uso de inteligencia artificial

**Proyecto:** DentalCare · Proyecto Integrador · Fase I
**Integrantes:** Thalía Sagbay, Ariana Riofrío

## Herramientas utilizadas

| Herramienta | Uso |
|---|---|
| Claude | Asistente de programación y revisión |


## Finalidad

Usamos la IA como apoyo para entender conceptos de Angular y Firebase, encontrar la causa de errores y revisar que el proyecto cumpla la guía y la rúbrica de la Fase I

## Partes asistidas

| Parte del proyecto | Tipo de ayuda recibida |
|---|---|
| Navegación y menú | Diagnóstico de por qué los enlaces no abrían las páginas (usábamos `href` a archivos `.html` en lugar de `routerLink`) y creación del componente `menu` |
| Diseño visual | Propuesta de estilos (colores, tarjetas, menú adaptable al celular) basada en nuestro prototipo |
| Formularios de acceso y registro | Explicación de por qué el botón se quedaba en "Ingresando..." y corrección usando `signal` |
| Servicios de Firestore | Ejemplos para leer tratamientos y odontólogos desde servicios, como pide la guía |
| Sesión y roles | Guards (`authGuard`, `adminGuard`, `clienteGuard`), cierre de sesión y vista separada para el administrador |
| Compatibilidad odontólogo–tratamiento | Script `compatibilidad.cjs` para guardar qué tratamientos atiende cada odontólogo |
| Prototipo | Revisión de nuestro prototipo y sugerencias (validar fechas pasadas, media query, mensajes de error) |
| Disponibilidad para visitantes | Permitir al visitante consultar horarios sin iniciar sesión, como pide la guía |
| Panel de administración y cancelación | Confirmación de cancelación dentro de la página, orden de la tabla de reservas y botón "Gestionar tratamientos" para el administrador |

## Verificaciones realizadas

- Probamos cada cambio en el navegador con `ng serve` antes de guardarlo en Git.
- Revisamos en Firebase Console que los datos se guardaran correctamente (usuarios, reservas, ocupaciones).
- Probamos los permisos con cuentas de prueba: un cliente no puede ver reservas de otro y no puede entrar al panel de administración.
- Comprobamos que no se puedan reservar horarios ocupados ni fechas pasadas.
- Leímos y entendimos el código antes de incorporarlo; las partes que no entendíamos las pedimos explicar paso a paso.

## Datos protegidos

No compartimos con la IA contraseñas reales ni datos personales. Todos los datos de la aplicación son ficticios. El archivo `serviceAccountKey.json` nunca se subió al repositorio.

## Responsabilidad

Revisamos, probamos y podremos explicar todo el código entregado. La IA fue una herramienta de apoyo; las decisiones finales y la verificación fueron nuestras.