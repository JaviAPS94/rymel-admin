## 1. Base de datos (project-back)

- [x] 1.1 Respaldo `.bak` con `respaldo-bdd`
- [x] 1.2 Script `check-element-description-format.ts`: todos los elementos tienen los 5 valores, la marca de especial coincide con `specification` y el largo máximo con la v1 es ≤ 40
- [x] 1.3 Migración `1789100000000-element-description-format` (D9): renombres, `kind` e índices por clase, columnas de segmento y de elemento, la v1 de la descripción de `TRAFO` y el cálculo de las descripciones existentes con una función propia; abortar si falta un dato o se pasa de 40; `down` simétrico
- [x] 1.4 Correr en local y verificar con `check-element-descriptions.ts`: 36 descripciones ≤ 40 (33 al migrar; 36 tras reponer las 5 normas borradas por el chequeo, ver design), ninguna `sap_refence` ni foto cambiada

## 2. Back: modelo genérico

- [x] 2.1 Renombrar el módulo `sap-reference` a `element-format` (entidades `ElementFormat` y `ElementFormatSegment`, enum `ElementFormatKind`, fuente `SPECIFICATION_KIND`); `SapReferenceService` pide el formato activo con `kind = SAP_REFERENCE`
- [x] 2.2 DTO de segmento con `prefix`, `suffix`, `separatorBefore`, `standardText` y `specialText`; creación de borrador con `kind`
- [x] 2.3 Reglas: `buildText(kind, …)` con prefijo, sufijo, unión y estándar/especial; `activationProblems` por clase (D2, D3), con el largo calculado sobre todos los elementos del tipo (D4)
- [x] 2.4 Controlador en `/element-format` con `kind`; vista previa e impacto por clase (D7); `assertFieldCompatible` mira los formatos activos de las dos clases
- [x] 2.5 Tests: el ejemplo del ERP, especial, unión pegada, valor vacío sin sufijo suelto, piezas prohibidas por clase, el límite de 40 al activar, la unicidad por clase y el 403

## 3. Back: guardado

- [x] 3.1 `resolveDescription` en el bucle de `NormService`, con las reglas de D5 (incluido el cambio de ítem especial); 400 por dato vacío o largo > 40; ignorar `description` del cliente
- [x] 3.2 Tests de `NormService`: nuevo, intacto, renombrar la norma, valores editados con la v2, tipo sin formato → `NULL`
- [x] 3.3 Volver a correr las pruebas completas de `sap-reference-format`, el chequeo del ciclo de vida y el chequeo HTTP con las rutas nuevas, y agregar casos de descripción al HTTP

## 4. Admin

- [x] 4.1 ~~Validar el boceto~~: Alex pidió implementar sin boceto
- [x] 4.2 Servicio y hooks a `/element-format` con `kind`; tipos con los campos nuevos
- [x] 4.3 `ElementFormatPage kind` y `ElementFormatCard kind` con `KIND_UI`; ruta `/types/:id/description`; las dos tarjetas en `TypeDetailPage`
- [x] 4.4 `SegmentEditor`: columnas por clase, textos estándar/especial; `SegmentStrip` con prefijo, sufijo y unión; contador `n/40` en la vista previa y en la tarjeta
- [x] 4.5 `ActivateFormatDialog` por clase (sin BOM ni roles en la descripción; problema de largo)
- [x] 4.6 Tests: la página de descripción (ver activa, editar sufijo, activar con el error de largo, activar bien), la tarjeta, y los tests de referencia SAP sin regresiones

## 5. El especial termina con la letra de su ítem especial (D11)

- [x] 5.1 Reglas: `SPECIFICATION_KIND` usa `standard_text` o la letra de `specification`; si falta, `BuildContext.specialLetter` (desde `contextFromElement` y `NormService`); sin letra, «Falta el valor»
- [x] 5.2 `kindViolations` solo exige el texto de estándar; quitar `specialText` del DTO, la entidad y el servicio
- [x] 5.3 Respaldo y migración `1789200000000-description-special-letter`: especiales a su letra, abortar si algo no cuadra, quitar `special_text`; `down` probado (revert y run de nuevo)
- [x] 5.4 `check-element-descriptions.ts`: especiales con su letra, como su referencia SAP; estándar con `ST`; sin `special_text`. `check-element-description-format.ts` con la letra
- [x] 5.5 Tests del back: especial con su letra, la misma que la referencia SAP, letra del ítem especial sin `specification`, `specification` manda, estándar con ítem especial, especial sin letra, validación solo con estándar
- [x] 5.6 Admin: «Letra del especial» en lugar del input de especial; resumen `ST / letra del especial`; payload, tipos, fixtures y tests sin `specialText`

## 6. Cierre

- [ ] 6.1 Prueba manual: crear una norma en el cliente y ver la descripción en la vista previa del admin; crear un elemento especial con otra letra (por ejemplo `N`) y ver que su descripción termina en `N`, como su referencia SAP
- [ ] 6.2 Desplegar en orden back → admin
- [ ] 6.3 PRs con `prs-rymel`, junto con los de `sap-reference-format` o encadenados a ellos
