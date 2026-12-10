## 1. Base de datos (project-back)

- [x] 1.1 Sacar respaldo `.bak` con la skill `respaldo-bdd`
- [x] 1.2 Script de precondición en `src/db/scripts/`: los elementos tienen 9 segmentos, ninguna norma ni código de subtipo o tipo contiene `-`, existe `type.code = 'TRAFO'`
- [x] 1.3 Migración `sap-reference-format`: tablas `sap_reference_format` y `sap_reference_format_segment` con sus índices únicos (filtrados para `ACTIVE` y `DRAFT`, y para `role`); columnas `element.sap_reference_format_id` (FK, null), `sap_reference_segments nvarchar(max)` (null), `sap_reference_manual bit NOT NULL DEFAULT 0`; seed `TRAFO v1 ACTIVE`; foto llenada con el `split` del texto guardado; abortar si algún elemento no da 9 segmentos; `down` simétrico
- [x] 1.4 Correr en local y verificar: 1 formato activo, 36 elementos con foto y `format_id`, ningún `sap_refence` cambiado (comparar con el respaldo)

## 2. Back: módulo de formatos

- [x] 2.1 Entidades, enums (`SapReferenceSource`, `SapReferenceFormatStatus`; roles = `DesignCodeSapSegmentName`) y DTOs con class-validator
- [x] 2.2 `GET /sap-reference-format?typeId` (historial), `GET /sap-reference-format/:id`, `POST /sap-reference-format/draft` (clona la activa o la versión indicada), `PATCH /:id` (solo `DRAFT`, segmentos y separador completos, control con `updatedAt`), `DELETE /:id` (descartar borrador)
- [x] 2.3 `GET /sap-reference-format/field-keys?typeId`: claves comunes de los `field` de los subtipos activos, más `specification`, indicando cuáles no son comunes
- [x] 2.4 `POST /:id/activate` con las 6 validaciones de D4 (todas juntas en la respuesta 409) y transacción `ACTIVE → RETIRED`, `DRAFT → ACTIVE`; invalidar la caché
- [x] 2.5 `GET /:id/impact`: muestra de 5 elementos (antes y después), BOM que pierden el prefijo, roles cambiados
- [x] 2.6 Guardas: escritura solo `ADMIN`; tests 403 para `DESIGN` y `NORM`
- [x] 2.7 Regla nueva en `POST/PATCH /sub-type`: el `field` debe tener las claves `ELEMENT_FIELD` del formato activo del tipo (409)
- [x] 2.8 Tests del servicio: inmutabilidad (409 al editar `ACTIVE`/`RETIRED`), borrador único, cada validación de activación, la activación atómica

## 3. Back: generación

- [x] 3.1 `SapReferenceService.build({ subTypeId, normName, countryId, values })` → `{ reference, formatId, separator, segments, errors }`, con caché del formato activo por tipo
- [x] 3.2 `POST /sap-reference/preview` (roles que crean normas) con `duplicateOf`
- [x] 3.3 `CreateNormDto`/`TransformDataPipe`: `elements[i].sapReferenceManual` opcional (string `"true"` a boolean)
- [x] 3.4 `NormService`: reglas de D5 (nuevo / cambiado / intacto, manual), comparando `values` ordenados por `key`; 400 con elemento y segmento; todo en la transacción de la norma
- [x] 3.5 Regla transitoria (D9): si no viene la marca manual y el texto difiere del calculado, guardarlo como manual y registrarlo en el log, detrás de una constante `LEGACY_CLIENT_MANUAL_FALLBACK`
- [x] 3.6 Tests: la v1 reproduce las 34 referencias que coinciden con la fórmula actual; cambiar el nombre de la norma no regenera; un elemento editado usa la v2; uno intacto conserva la v1; manual; separador dentro de un valor

## 4. Back: código de diseño

- [x] 4.1 `DesignCodeGenerationService` lee por rol desde `sap_reference_segments`; quitar el `split` y el uso de `sapSegmentMappingService.getIndexMap`; 400 si el elemento no tiene foto
- [x] 4.2 Script de verificación (`check-sap-reference-snapshots`): las entradas del código de diseño de los 36 elementos son idénticas antes y después de la migración
- [x] 4.3 Tests: manual, formato reordenado, sin foto

## 5. Admin

- [x] 5.1 Mockup ASCII de `/types/:id/sap-reference` y del diálogo de impacto, y que Alex lo valide **antes** de programar la pantalla
- [x] 5.2 Tipos y `sapReferenceFormatService` en `src/services/`, hooks de Tanstack Query
- [x] 5.3 Tarjeta «Referencia SAP» en `TypeDetailPage` (versión activa, ejemplo, enlace)
- [x] 5.4 Página `/types/:id/sap-reference` (ruta solo ADMIN): historial paginado, editor del borrador (agregar, quitar, reordenar, fuente, clave o literal, rol, separador), vista previa sobre un elemento real con buscador
- [x] 5.5 Diálogo de activación con el impacto y los errores 409 listados por segmento
- [x] 5.6 Quitar la pestaña «Mapeo ERP» de `DesignCodeRulesPage` y su hook y servicio; agregar una nota con enlace
- [x] 5.7 Tests de la página: borrador nuevo, reordenar, activar con error y activar con éxito, ADMIN

## 6. Front

- [x] 6.1 Endpoint RTK `previewSapReference`; `ElementForm` reemplaza `generateValue` por la vista previa con *debounce* (subtipo id, nombre y país de la norma, valores)
- [x] 6.2 Mostrar la referencia por segmentos, con los que faltan resaltados y el aviso de duplicado
- [x] 6.3 Edición manual: marca `sapReferenceManual`, aviso y botón «Restablecer»; arreglar `handleSapReferenceChange`, que hoy llama a `generateValue()` sin usar el resultado
- [x] 6.4 Enviar `elements[i].sapReferenceManual` en el multipart (`NormInformation`) y cargarlo al editar (`NormPage`; `EditNormPage` no tiene ruta y no se tocó)
- [x] 6.5 Al editar un elemento existente, mostrar «antes → después» si la referencia va a cambiar
- [ ] 6.6 Prueba manual: crear una norma, editar un elemento, cambiar el nombre de la norma, editar a mano

## 7. Cierre

- [ ] 7.1 Desplegar en orden back → admin → front
- [ ] 7.2 Quitar la regla transitoria (`LEGACY_CLIENT_MANUAL_FALLBACK`) cuando el front nuevo esté desplegado
- [ ] 7.3 Abrir los PRs con la skill `prs-rymel`
- [x] 7.4 Registrar en Open Questions el change futuro: borrar `design_code_sap_segment_mapping` y buscar los BOM por rol
