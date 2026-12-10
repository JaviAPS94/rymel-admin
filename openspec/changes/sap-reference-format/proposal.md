## Why

La referencia SAP («Referencia ERP» en pantalla) de cada elemento de norma se arma con una estructura **fija en el código del cliente**, `project-front/src/components/norms/ElementForm.tsx:646` (`generateValue`):

```
{phases}-{power}-{primaryVoltage}-{secondaryVoltage}-{subtipo.code}-{connection}-{norma.name}-{país.isoCode}-{specification}
```

Para cambiar un segmento, su orden o el separador hay que publicar una versión nueva de `project-front`. Además, la estructura **no vive en un solo lugar**: otras dos piezas dependen de ella sin saberlo.

1. **Código de diseño** (`project-back`, `design-code-generation.service.ts`). Hace `sapReference.split('-')` y toma cada dato por **posición**, según la tabla `design_code_sap_segment_mapping` (FASE=0, POTENCIA=1, TENSION_PRIMARIA=2, TENSION_SECUNDARIA=3, SUFIJO_FINAL=4, PAIS_CODE=7), que se edita a mano en la pestaña «Mapeo ERP» de `/design-code-rules`. Si alguien reordena la referencia y no corrige esa tabla, los códigos de diseño salen mal sin dar ningún error.
2. **Búsqueda de BOM** (`bill-of-materials.service.ts:97`). Busca el BOM cuyo `code` sea **prefijo** de la referencia (`:code LIKE CONCAT(bom.code, '%')`). Hoy hay 2 BOM vivos: `1-25-220-120` y `1-1000-1000-1000-PM-CV`.

Medido en la base `project` el 2026-12-09:

- **36** elementos, todos con referencia y todos con exactamente **9 segmentos** (8 guiones). No hay referencias duplicadas.
- **34 de 36** son idénticas a lo que da la fórmula actual con los datos de hoy. Las otras 2 (`1014`, `1015`) solo difieren en el país (`CO` guardado, `EC` en la norma): la norma cambió de país después y los elementos no se regeneraron. **Esto demuestra que hoy las referencias ya se congelan** al cambiar la norma, y se mantiene así.
- **21** diseños con código, derivado de esas referencias.
- Los 28 subtipos usan el mismo `field` (id 2), con las claves `phases, power, primaryVoltage, secondaryVoltage, connection`. `field.base` ya tiene un `sapReference: true` en cada campo, pero nadie lo lee: es un intento de configuración que quedó a medias.
- No hay ninguna norma con `-` en el nombre, pero tampoco hay nada que lo impida. Si existiera una, el `split('-')` del código de diseño correría las posiciones.

## What Changes

**project-back**

- Tablas nuevas `sap_reference_format` (una **versión** de la estructura por **tipo** de producto) y `sap_reference_format_segment` (segmentos ordenados). Cada segmento toma su valor de una fuente fija: campo del elemento, código de subtipo, código de tipo, nombre de norma, código ISO del país o texto fijo. Además puede llevar un **rol** (`FASE`, `POTENCIA`, …) que dice qué representa para el código de diseño.
- Las versiones **no se modifican después de activarse**. Para cambiar la estructura se crea un borrador, se edita y se activa. Solo una versión puede estar activa por tipo.
- **La generación pasa al back.** Hay un endpoint de vista previa para el formulario y, al guardar la norma, el back calcula la referencia de cada elemento nuevo o modificado. El valor que manda el cliente solo se respeta si viene marcado como **manual**.
- Cada elemento guarda la versión con la que se generó (`sap_reference_format_id`), una **foto de sus segmentos** con su rol (`sap_reference_segments`, JSON) y si es manual (`sap_reference_manual`). `sap_refence` (texto) **no cambia** en ningún elemento existente.
- **El código de diseño deja de partir el texto.** Lee los datos por rol desde la foto de segmentos. La tabla `design_code_sap_segment_mapping` deja de leerse.
- Migración: crea la versión 1 de `TRAFO` con la estructura de hoy y rellena la foto de los 36 elementos a partir de su texto, así que los códigos de diseño salen iguales que hoy.

**project-admin**

- Pantalla «Referencia SAP» en `/types/:id/sap-reference`, a la que se entra desde el detalle del tipo. Muestra la versión activa, el historial y el borrador editable (agregar, quitar, reordenar segmentos, elegir fuente, rol y separador), con una **vista previa en vivo sobre elementos reales**. Al activar se muestra el impacto antes de confirmar.
- Se quita la pestaña «Mapeo ERP» de `/design-code-rules`; el rol ahora se elige en cada segmento.

**project-front**

- `ElementForm` deja de armar la referencia: pide la vista previa al back (con *debounce*) y muestra el resultado. Mantiene el candado de edición manual; si el usuario escribe la referencia a mano, el elemento se envía con `sapReferenceManual=true` y aparece un aviso.
- Al editar un elemento ya guardado, si la referencia va a cambiar, se muestra «antes → después».

## Capabilities

### New Capabilities
- `sap-reference-format`: estructura de la referencia SAP por tipo, con versiones y su administración en el admin.
- `sap-reference-generation`: cálculo de la referencia en el back, vista previa, reglas al guardar, referencia manual, foto de segmentos y su uso en el código de diseño.

### Modified Capabilities
Ninguna con spec principal: el código de diseño y el BOM no tienen spec en `openspec/specs/`.

## Impact

- **Repos**: `project-back` (migración, módulo nuevo, `norm.service`, `design-code-generation.service`), `project-admin` (pantalla nueva, quitar pestaña), `project-front` (`ElementForm`, `NormInformation`/payload). Orden de despliegue: back → admin → front. El back nuevo funciona con el front viejo (ver design D9).
- **Datos**: 36 elementos reciben `format_id` y foto de segmentos; su texto no cambia. 21 códigos de diseño ya emitidos no cambian.
- **APIs**: nuevas `GET/POST/PATCH/DELETE /sap-reference-format…` (solo ADMIN) y `POST /sap-reference/preview` (usuarios de normas). El multipart de normas suma `elements[i].sapReferenceManual`, que es opcional.
- **Riesgo principal**: un formato activo mal configurado (por ejemplo, sin rol `POTENCIA`) rompe la generación de códigos de diseño para los elementos nuevos. Por eso activar exige los seis roles cuando el tipo tiene subtipos con tipo de diseño (hoy los 28) y que cada clave de campo exista en el `field` de todos los subtipos activos del tipo.
