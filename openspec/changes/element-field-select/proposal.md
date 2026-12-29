## Why

Algunos campos del elemento solo admiten unos pocos valores. Fases, por ejemplo, es 1 o 3. Hoy se definen como número o texto con la validación «uno de», que solo avisa después de que se escribe otro valor, y el usuario no ve qué significa cada valor.

## What Changes

- Nuevo tipo de campo **selección** (`select`): una lista de opciones, cada una con lo que ve el usuario (etiqueta) y lo que se guarda (valor). El valor es el que va a la referencia SAP.
- El campo indica el tipo del valor (`valueType`: número o texto). El elemento lo guarda con ese tipo, así la referencia SAP, la descripción, los criterios, las descripciones técnicas, la hoja de cálculo y las plantillas no cambian.
- El admin edita las opciones con vista previa. Pasar un campo con valores permitidos a selección los convierte en opciones.
- El cliente muestra un desplegable.
- Migración de datos: Fases pasa a selección (1 · Monofásico, 3 · Trifásico). Los elementos no se tocan.

## Impact

- **project-back:** `element-field.rules.ts`, `field.service.ts` (la lista de campos entrega `valueType` como tipo y las opciones) y la migración `1790200000000-phases-select`.
- **project-admin:** la copia de las reglas, `fieldDraft`, `FieldPanel`, `OptionsEditor`, `FieldPreview`, la lista del editor y las pruebas.
- **project-front:** `ElementForm`, `selectField.ts` y `NormInformation`.
