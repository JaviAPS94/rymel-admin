## Why

El ERP recibe de cada producto, además de la `referencia`, una `descripcion` legible. Ejemplo real de lo que espera:

```json
{
  "referencia":  "1-10-13200-240-AU-B-NTCDL2CEO-CO-PRUE",
  "descripcion": "TRAFO 1F 10KVA 13200/240 B ST"
}
```

La descripción también tiene una estructura: `{código del tipo} {fases}F {potencia}KVA {tensión primaria}/{tensión secundaria} {conexión} {ST si es estándar, otro texto si es especial}`. Hoy **no existe en ningún lado**: no hay columna, no se calcula y ningún repo la menciona (búsqueda de `descripcion` en los tres repos, 2026-12-09).

Se quiere lo mismo que ya hace la referencia SAP con el change `sap-reference-format`: que el back la calcule al guardar el elemento, que quede guardada en la base y que el ADMIN pueda cambiar su estructura sin publicar código. A diferencia de la referencia SAP, **el cliente no la muestra** y no se edita a mano.

La estructura de la descripción no se puede expresar con el modelo actual de la referencia SAP. Le faltan tres cosas:

1. **Texto pegado al valor**: `1` → `1F`, `10` → `10KVA`.
2. **Unión distinta entre dos segmentos**: las tensiones van con `/` y el resto con espacio (`13200/240`).
3. **Un dato derivado**: estándar o especial no es el valor de un campo. Se deduce de si el elemento tiene ítem especial. El texto de estándar lo decide el ADMIN; el especial lleva la letra de su ítem especial (design D11).

Medido en la base `project` el 2026-12-09, aplicando la estructura del ejemplo:

- **33** elementos (todos de `TRAFO`), **ninguno** con un dato vacío para la descripción.
- Largo máximo **34** caracteres (`TRAFO 1F 1000KVA 1000/1000 1000 ST`); el más corto, 28. Ninguno pasa del límite de **40**.
- 3 elementos son especiales (ítem `B`), y en los 33 la marca coincide con la especificación: `specification = 'ST'` ⇔ sin ítem especial.

## What Changes

**project-back**

- **Un solo modelo de formatos para los dos textos.** Las tablas de `sap-reference-format` pasan a llamarse `element_format` y `element_format_segment` y ganan la columna `kind` (`SAP_REFERENCE` | `DESCRIPTION`). La regla «una activa y un borrador» pasa a ser **por tipo y por clase**. Versiones, borradores, activación, historial, vista previa e impacto se reutilizan tal cual.
- Los segmentos ganan `prefix`, `suffix`, `separator_before` (unión con el segmento anterior) y una fuente nueva, `SPECIFICATION_KIND`, con el texto de estándar configurable (`standard_text`); el especial lleva la letra de su ítem especial, la misma que cierra su referencia SAP (design D11). Para no tocar la referencia SAP ni el código de diseño, **solo la descripción** puede usar estas piezas.
- Cada elemento guarda `description` y `description_format_id`. Se calcula al guardar la norma con las **mismas reglas de congelado** que la referencia SAP: elemento nuevo, valores, subtipo o ítem especial cambiados. Sin edición manual.
- Límite de **40 caracteres**: la activación se rechaza si algún elemento del tipo pasaría de 40 con el borrador, y al guardar la norma un elemento que pase de 40 da 400.
- Migración: crea `TRAFO` descripción v1 con la estructura del ejemplo y calcula la descripción de los 33 elementos.

**project-admin**

- Tarjeta «Descripción» en el detalle del tipo, junto a «Referencia SAP», que lleva a `/types/:id/description`. Es **la misma pantalla** que la de la referencia SAP con columnas propias: prefijo, sufijo, unión y el texto de estándar. Muestra el contador `29/40`.

**project-front**

- Sin cambios. La descripción no se muestra en el cliente y se calcula en el back aunque el cliente sea viejo.

## Capabilities

### New Capabilities

- `element-description-format`: estructura administrable de la descripción por tipo, y su cálculo y guardado en el elemento.

### Modified Capabilities

- `sap-reference-format`: el modelo pasa a ser genérico (`element_format` con `kind`), las rutas del admin pasan a `/element-format` y la unicidad pasa a ser por tipo y clase. El comportamiento de la referencia SAP no cambia.

## Impact

- **Depende de `sap-reference-format`**, que todavía no está mergeado. Este change va en la misma rama, o en una que sale de ella, con su propia migración (`1789100000000-element-description-format`). Así queda revisable por separado y funciona tanto si se despliegan juntos como si no.
- **Base**: renombra 2 tablas y sus índices (`sp_rename` conserva los datos y las FK), agrega 5 columnas a `element_format_segment`, 1 a `element_format` y 2 a `element`. Respaldo previo con `respaldo-bdd`.
- **API del admin**: `/sap-reference-format/*` → `/element-format/*?kind=`. Solo lo consume el admin, que se despliega junto. `POST /sap-reference/preview` del cliente **no cambia**.
- **Fuera de alcance**: `descripcionCorta` (`1BOG17XM0ALAU`), que tiene otra lógica y queda para otro change; el envío de la descripción al ERP, porque hoy no hay ninguna integración que mande productos; y mostrar la descripción en el cliente.
