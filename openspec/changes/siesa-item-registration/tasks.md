# Tasks

## 1. Códigos de Siesa por tipo (project-back)

- [x] 1.1 Respaldo `.bak` con `respaldo-bdd` antes de migrar; verificar con la ruta y el tamaño que imprime el script
- [x] 1.2 Migración: columnas `siesa_inventory_type` (14), `siesa_inventory_unit` (4), `siesa_serial_config` (10) en `type`, Transformador con `INV1430`/`UND`/`1`, `down` simétrico; verificar con `migration:run`, `npm run typeorm migration:revert -- -d ./src/config/typeorm.ts` y `migration:run`, y una consulta a `type`
- [x] 1.3 Entidad, DTOs de alta/edición (patrón `^[A-Za-z0-9]+$`, largos de D1, vacío → `NULL`) y salida de `GET /type/admin`; verificar con pruebas unitarias: valores válidos, espacios, tildes, largo excedido, borrar un código, y 403 para un no ADMIN

## 2. Códigos de Siesa en el admin (project-admin)

- [x] 2.1 Tipos y servicio del tipo con los tres códigos; verificar con `tsc -b`
- [x] 2.2 Tarjeta **Siesa** en `TypeDetailPage` (valores, aviso si falta alguno) y edición con validación y ayuda de catálogo (9.1, 9.2); verificar con pruebas de la tarjeta (completa, incompleta) y del formulario (guardar, error del servidor por campo)

## 3. Cliente de la API de planos Siesa (project-back)

- [x] 3.1 Módulo `siesa` con el cliente HTTP (`SIESA_API_URL` en `.env`, sin valor por defecto para no crear registros reales desde un entorno sin configurar; el back no tiene `.env.example`; tiempos límite de D5): `consultarConsecutivo`, `registrarGeneralProductoTerminado`, `consultarGeneralProductoTerminado`; verificar con pruebas que simulan la API (sin llamar a la real)
- [x] 3.2 Interpretación de respuestas (D4 y D5): consecutivo 200 / 404 en sus tres variantes / 400 / 503 / red / texto no reconocido; POST 201 / 201 con advertencias / 400 / 409 otro tipo / 409 pendiente / tiempo agotado; verificar con una prueba por caso usando los textos reales de la guía y de `Rymel/pruebas-api-siesa/resultados-2026-12-13.json`
- [x] 3.3 Migración de la tabla `siesa_item_registration` (D3) con `down`; verificar con `migration:run`, revert (`npm run typeorm migration:revert -- -d ./src/config/typeorm.ts`) y `migration:run`

## 4. Vista previa y matrícula (project-back)

- [x] 4.1 Armado y validación del General por elemento (spec «Datos» y «Lo que falta», D7): verificar con pruebas unitarias de completo, cada faltante, código provisional, largos y caracteres fuera de Windows-1252
- [x] 4.2 `GET /design/:id/siesa/general` (ADMIN, DESIGN): un ítem por elemento, campos con origen, problemas, estado en vivo (consultas en paralelo) y contexto de la bitácora; verificar con pruebas del servicio con la API simulada para cada estado
- [x] 4.3 `POST /design/:id/elements/:elementId/siesa/general`: elemento del diseño, validación (400), consulta previa (409 si no está disponible), envío, bitácora de cada intento y traducción de respuestas; verificar con pruebas de cada fila de la tabla de D5, la carrera de dos usuarios (409 → enlazado) y 403 para NORM
- [x] 4.4 `POST …/siesa/general/refresh`: estado del registro en la API y consecutivo, resolución de «por verificar»; verificar con pruebas Pendiente → Generado → ítem N, y por verificar → enlazado / disponible
- [x] 4.5 Chequeo con el servidor local y la API simulada (sin la real): un script en `scratchpad` que recorra vista previa, matrícula y refresco; verificar que la bitácora queda con un registro por envío a la API (hecho: `scratchpad` con API simulada y back en el puerto 3100, 9 pasos)

## 5. Pestaña ÍTEMS (project-front)

- [x] 5.1 `siesaApi` (RTK Query) con vista previa, matrícula y refresco, invalidando la vista previa; verificar con `tsc` (el cliente ya tenía 50 errores de tipos; ninguno en lo nuevo)
- [x] 5.2 Pestaña ÍTEMS en `ElementsDesignPage` con subpestañas (General habilitada, las demás «Próximamente») y el mensaje para diseño sin guardar; verificar en el navegador con un diseño guardado y uno nuevo
- [x] 5.3 Tarjeta por elemento: 6 campos con origen y problema marcado, insignia de estado, advertencias, errores 400 en su campo, Matricular con confirmación, «Actualizar estado» y «Reintentar»; verificar con pruebas de componentes (el cliente no tenía runner: se agregó Vitest + Testing Library) para completo, con faltantes, cada estado, advertencias, error 400 y Siesa no disponible
- [x] 5.4 Verificar en el navegador contra el back local con la API simulada: diseño 29 (un elemento) y un diseño con tres elementos

## 6. Prueba real y cierre

- [x] 6.1 Prueba de punta a punta contra la API real (14-dic, por decisión de Alex con el elemento real 3051 del diseño 29, referencia `1-25-220-120-CV-CT-NTCA-CO-ST` → registro 11, Pendiente): vista previa, matrícula, «Enviado, pendiente», refresco; verificar el registro con `GET /api/producto-terminado/general/{id}` y anotar la referencia
- [ ] 6.2 Avisar a Rymel las referencias de prueba usadas para que no se carguen en Siesa (y registrar el aviso en la tarea de Notion)
- [ ] 6.3 Pedido a Harry del campo estructurado en el 404 del consecutivo y del horario del proceso de generación (Open Questions)

## Workflow follow-up

- Desplegar back (con `SIESA_API_URL`) y después admin y front.
- PRs con `prs-rymel` en los tres repos, rama `siesa-item-registration`.
- Archivar el change con `openspec-archive-change` cuando esté desplegado.
