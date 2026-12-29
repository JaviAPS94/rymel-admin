## Why

La bodega de asignación de Parámetros (`RCAL`) estaba escrita en el código. Además, varios campos que la guía v1.1 deja opcionales (la API pone su valor si no se envían) no se podían fijar para un tipo que necesite otro valor: unidad de orden, grupo impositivo, unidad de venta y código de descripción técnica. La guía dice que, si se envían, la API respeta lo enviado (4 y 7).

## What Changes

| Plano | Campo | Antes | Ahora |
|---|---|---|---|
| General | Unidad de orden | No se enviaba (la API pone la unidad de inventario) | Opcional en el tipo |
| General | Grupo impositivo | No se enviaba (la API pone 0001) | Opcional en el tipo, hasta 4 |
| Parámetros | Bodega de asignación | `RCAL` fijo en el código | Obligatoria en el tipo, hasta 5. La migración pone `RCAL` en los tipos con códigos de Siesa |
| Parámetros | Unidad de venta | No se enviaba (la API pone UND) | Opcional en el tipo |
| Descripciones técnicas | Código de descripción | No se enviaba (la API pone CV) | Opcional en el tipo, hasta 10 |

- Un opcional vacío no se envía y la vista previa sigue mostrando «Lo pone la API». Con dato, se envía con el origen «Tipo».
- Un tipo sin bodega no puede matricular Parámetros: «Configura la bodega de asignación del tipo X en el admin».
- Las reglas son las mismas que las de los demás códigos de Siesa del tipo: solo letras sin tilde y números, sin espacios, con el largo de la guía.
- La unidad de inventario deja de contar como faltante en el admin: es opcional desde la guía v1.1.
- **Admin:** la tarjeta y el formulario «Siesa» del tipo se agrupan por plano (General, Parámetros y Descripciones técnicas). Los opcionales vacíos dicen qué pone la API.

## Fuera de alcance

- Fecha de creación y notas del General: dependen del elemento, no del tipo.
- Semielaborados y fantasmas: Rymel solo matricula producto terminado.

## Impact

- **project-back:**
  - el tipo, con su entidad, el DTO, `siesa-codes.ts` y el controlador;
  - la migración `1790100000000-type-siesa-fixed-values`;
  - `general-finished-good.ts`, `parameters.plan.ts`, `technical-descriptions.plan.ts`, `siesa-constants.ts` y `siesa-responses.ts`, con sus pruebas.
- **project-admin:** `siesaCodes.ts`, los tipos, `SiesaCodesCard`, la página `SiesaFixedValuesPage` (reemplaza al modal `SiesaCodesFormModal`), el código de descripción en `SiesaTechnicalFieldsPage` y su tarjeta, y las pruebas.
- **project-front:** sin cambios. El origen «Tipo» y «Lo pone la API» ya existían.
- El elemento 3051 envía el mismo cuerpo que antes.
