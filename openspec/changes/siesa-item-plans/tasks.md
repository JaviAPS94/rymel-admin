# Tasks

## 1. Flujo genérico por plano (project-back)

- [x] 1.1 Descriptor de plano (D1) y `SiesaPlanService` con vista previa en filas (D2), requisito del General (D3), estado desde la bitácora (D4), matrícula y refresco; el General sigue con sus rutas; verificar con las pruebas existentes en verde (458 en total al cerrar el grupo) (el General no cambia) y pruebas nuevas del servicio con un plano de prueba
- [x] 1.2 Cliente HTTP con `registerPlan(ruta, cuerpo)` y `getPlanRecord(ruta, id)`; intérprete con el 409 «plano … pendiente (id N)» genérico (D6) y la advertencia de plano sin General; verificar con pruebas por cada respuesta, incluido el texto del General (regresión)
- [x] 1.3 Controlador `GET /design/:id/siesa/:plan`, `POST /design/:id/elements/:elementId/siesa/:plan` y `…/refresh` para `parametros`, `criterios` y `descripciones-tecnicas` (ADMIN, DESIGN); verificar con pruebas de roles (NORM 403) y de plano desconocido (400)
- [x] 1.4 «Por verificar» con reenvío confirmado (D5): el POST acepta reenviar solo si el último envío es `UNKNOWN`; verificar con pruebas 409 → enlazado y 201 con advertencia de duplicado

## 2. Parámetros (project-back)

- [x] 2.1 `siesa-constants.ts` con `UND` y `RCAL` (D7) y armado del plano Parámetros con sus filas y reglas (spec «Datos de Parámetros», «Reglas de la guía»); verificar con pruebas: elemento 3051, referencia > 40, carácter no permitido, sin General, ítem creado por fuera de Rymel

## 3. Catálogo de criterios (project-back)

- [x] 3.1 Respaldo con `respaldo-bdd` y migración de `siesa_criterion_plan` y `siesa_criterion_equivalence` (D8) con `down`; verificar con `migration:run`, revert (`npm run typeorm migration:revert -- -d ./src/config/typeorm.ts`) y `migration:run`
- [x] 3.2 Entidades, DTOs y validaciones (plan ≤ 3 sin tilde ni espacios, único por tipo; fijo exige mayor; campo exige `field_key` existente en el tipo; mayor 1–4 Windows-1252 sin espacios; valor único por plan); verificar con pruebas de cada regla
- [x] 3.3 Endpoints admin bajo `/type/:typeId/siesa-criteria` (listar, crear, editar, borrar, reordenar, equivalencias, `values-in-use`), solo ADMIN; verificar con pruebas de servicio y de roles
- [x] 3.4 Datos iniciales del Transformador con los planes y mayores de la guía (ejemplo 10.5, catálogo 9.4) en una migración que solo inserta si el tipo no tiene planes; verificar con `migration:run`, revert y `migration:run`, y la cobertura de los valores en uso
- [x] 3.5 Valor directo en los planes de criterios (columna `direct_value`, migración `1789700000000` que pasa el plan 12 a directo; servicio, plano Criterios y admin); verificar con pruebas del catálogo, del plano y de la pantalla, migración run/revert/run y el plan 12 del 3051 = 120

## 4. Criterios (project-back)

- [x] 4.1 Armado del plano Criterios: planes del tipo en orden, mayor fijo o por equivalencia, filas con origen («Fases: 1 → 1F»), problemas (tipo sin planes, valor sin equivalencia, origen vacío); verificar con pruebas de cada caso y del cuerpo enviado (plan como texto con ceros)

## 5. Descripciones técnicas (project-back)

- [x] 5.1 `technical-descriptions.ts` con el mapeo de D9 (segmentos por `fieldKey`/`source`, norma, subtipo, conexión, país en mayúsculas) y los cinco provisionales; armado del plano con `codigoDescripcion = CV`; verificar con pruebas: elemento 3051 da Fases 1, Potencia 25, 220, 120, NTCA, CV, CT, COLOMBIA; segmento faltante bloquea un obligatorio; dato > 60; nombres exactos de Siesa
- [x] 5.2 Chequeo con el servidor local y la API simulada (como 4.5 del change anterior), recorriendo los tres planos: sin General bloqueado, General → Parámetros → Criterios → Descripciones técnicas, 409 enlazado, generado; verificar un registro por envío en la bitácora y borrar las filas de prueba

## 6. Criterios en el admin (project-admin)

- [x] 6.1 Servicio y tipos del catálogo de criterios; verificar con `tsc -b`
- [x] 6.2 Tarjeta **Criterios de Siesa** en `TypeDetailPage` (planes, origen del mayor, aviso de planes incompletos) y página de configuración: planes (crear, editar, ordenar, borrar, ayuda del catálogo 9.4) y equivalencias con los valores en uso; verificar con pruebas de la tarjeta y de los formularios (errores del servidor por campo)

## 7. Subpestañas en el cliente (project-front)

- [x] 7.1 `siesaApi` con vista previa, matrícula y refresco por plano, invalidando los planos al matricular el General; verificar con `tsc` (sin errores nuevos)
- [x] 7.2 `PlanItemCard` genérica (D10) y subpestañas Parámetros, Criterios y Descripciones técnicas: filas con origen y provisionales, problemas, estado, «Matricula primero el General», confirmación (con aviso de provisionales), reenvío por verificar, resultado y advertencias; verificar con pruebas de componentes de cada estado
- [x] 7.3 Verificar en el navegador contra el back local con la API simulada: elemento sin General, y General → Parámetros → Criterios → Descripciones técnicas en el diseño 27 (el 29 ya tiene su General real, registro 11)

## 8. Prueba real y cierre

- [x] 8.1 Con planes y equivalencias confirmados por Rymel cargados en el admin: matricular Parámetros, Criterios y Descripciones técnicas del elemento 3051 (General = registro 11) contra la API real; verificar cada registro con `GET {ruta}/{id}` y anotar el texto real del 409 de un plano pendiente (D6)
  - 2026-12-16, con los datos de la guía: Parámetros (registro 8) y Descripciones técnicas (registro 6, con los 5 provisionales) del elemento 3051, verificados con `GET`; Criterios bloqueado por falta de equivalencias (08 CV, 12 120). 409 real de plano pendiente: «Ya existe un plano de Parámetros pendiente (id 8)…», reconocido por D6. Criterios (registro 8: 01 PM, 02 TD, 08 CV, 09 1F, 12 120 directo) matriculado el mismo día, con la equivalencia 08 CV → CV cargada desde el admin y el plan 12 de valor directo.
- [ ] 8.2 Avisar a Rymel los registros creados (y que la descripción técnica lleva valores provisionales), y registrar el aviso en la tarea de Notion
- [ ] 8.3 Pedido a Harry: consulta por referencia y plano, y corrección del ejemplo 10.6

## Workflow follow-up

- PRs con `prs-rymel` en los tres repos, rama `siesa-item-plans` (base: `siesa-item-registration` hasta que se mergee, después `main`).
- Desplegar después de `siesa-item-registration`.
- Archivar el change con `openspec-archive-change`.
