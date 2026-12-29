## Why

Cada campo del elemento ya puede tener un valor por defecto en su definición, y el cliente lo usa al crear un elemento. Pero nadie lo había configurado ni probado: en el cliente un campo precargado se ve igual que uno escrito a mano, en el admin no se sabe qué campos lo tienen, y al editar un elemento guardado faltan los campos que el conjunto agregó después.

## What Changes

- Admin: la lista del editor de campos muestra «Por defecto: X» (la etiqueta de la opción si es una selección), y la ayuda del campo explica que el cliente lo muestra ya cargado.
- Cliente: bajo un campo que sigue con su valor por defecto aparece «Valor por defecto».
- Cliente: al editar un elemento, la definición sale del subtipo del elemento; los campos del conjunto que el elemento no tiene se agregan antes de la especificación, con su valor por defecto.
- Datos: Fases = 1 en el conjunto «Transformador».
- Servidor: sin cambios de código; un test confirma que un valor por defecto numérico entra en la referencia SAP.

## Capabilities

### New Capabilities
- `element-field-default`: valor por defecto visible en el admin y en el cliente, y campos completados al editar.

### Modified Capabilities

## Impact

- project-admin: `fieldDraft.ts` (`defaultLabel`), `FieldSetEditorPage`, `FieldPanel`.
- project-front: `selectField.ts` (`fieldFromDefinition`, `withDefinition`, `isDefault`), `ElementForm`, `NormPage` (`defaultValue` solo en pantalla).
- project-back: test de `valuesToMap` y `buildReference`.
- Editar un elemento al que se le agrega un campo cambia sus valores: su referencia SAP se recalcula al guardar.
