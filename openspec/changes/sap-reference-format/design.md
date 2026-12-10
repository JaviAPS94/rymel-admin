## Context

La referencia SAP (`element.sap_refence`, `nvarchar(255)`; la columna conserva su nombre con errata) es un texto que **escribe un repo y leen otros tres** por caminos distintos:

| Quién | Dónde | Qué hace con la referencia |
|---|---|---|
| Arma | `project-front` · `ElementForm.tsx:646` | Concatena 9 valores con `-`. El usuario puede desbloquear el campo y escribir lo que quiera (`EditableInput`). |
| Guarda | `project-back` · `norm.service.ts:110` | Guarda lo que llega en `elements[i].sapReference`, sin validar. |
| Parte | `project-back` · `design-code-generation.service.ts` | `split('-')` y lee por posición según `design_code_sap_segment_mapping`. |
| Prefijo | `project-back` · `bill-of-materials.service.ts:97` | Busca el BOM cuyo `code` sea prefijo de la referencia. |
| Busca | `element.service`, `admin-designs.service` | `LIKE %texto%` en filtros. |
| Muestra | front (`DesignViewer`, `NormInformation`, `BomSummaryTab`), admin (`useDesignBom`) | Solo lectura. |

Datos medidos el 2026-12-09: 36 elementos, todos con 9 segmentos, sin duplicados. 34 coinciden con la fórmula actual y 2 no, porque la norma cambió de país y las referencias no se regeneraron. Hay 21 diseños con código, 2 BOM (`1-25-220-120`, `1-1000-1000-1000-PM-CV`) y 1 tipo (`TRAFO`) con 28 subtipos, todos con `field_id = 2` y `design_type_id`.

Decisiones del responsable (2026-12-09): (1) **una estructura por tipo**; (2) las referencias existentes **se congelan**; (3) la edición manual **se mantiene, marcada como manual**.

## Goals / Non-Goals

**Goals:**
- Que un ADMIN defina y cambie la estructura de la referencia de cada tipo sin publicar código.
- Que ningún cambio de estructura modifique una referencia ya emitida ni un código de diseño ya emitido.
- Que el código de diseño no dependa de la posición de los segmentos en el texto.
- Que una estructura incompleta o incoherente no se pueda activar.
- Que la referencia la calcule un solo lugar.

**Non-Goals:**
- Transformaciones de valor (rellenar con ceros, formatear decimales, cortar texto). Los valores se usan tal cual, como hoy. Se pueden agregar después como columna del segmento sin migrar datos.
- Estructuras por país o por subtipo.
- Unicidad de la referencia. Hoy no hay duplicados, pero no se exige; se muestra un aviso en la vista previa (D8).
- Cambiar cómo se buscan los BOM (por prefijo). Solo se avisa del impacto al activar (D7).
- Borrar `design_code_sap_segment_mapping`: deja de leerse y se elimina en un change posterior, después de una versión estable.
- Renombrar la columna `sap_refence`.

## Decisions

### D1. El back calcula la referencia; el cliente pide una vista previa

Un servicio `SapReferenceService.build(context)` en `project-back` recibe `{ subTypeId, normName, countryId, values }`, resuelve el tipo del subtipo y su formato activo, y devuelve `{ reference, formatId, segments[], missing[], invalid[] }`. Lo usan dos caminos:
- `POST /sap-reference/preview`, que `ElementForm` llama con *debounce* de 300 ms. La norma todavía no existe cuando se crean sus elementos, por eso el contexto llega suelto y no como id de norma.
- `NormService` al guardar (D5).

- *Descartado: que el cliente descargue el formato y arme la referencia él mismo.* La regla quedaría en dos repos (cliente y back) y en dos lenguajes de versión. La memoria del proyecto ya muestra que los repos fijan versiones distintas (`rymel-formula-engine`). Si cliente y back divergen, se guarda una referencia distinta de la que se mostró.
- *Descartado: un paquete compartido como `rymel-formula-engine`.* Para concatenar segmentos es desproporcionado y tiene el mismo riesgo de que cada repo fije una versión distinta.
- Trade-off aceptado: una llamada de red por cambio en el formulario. Con *debounce* y una respuesta de < 50 ms (dos lecturas en caché, D3) no se nota. Si el back no responde, el formulario muestra «sin vista previa» y aun así deja guardar, porque el back calcula al guardar.

### D2. Modelo: segmentos con fuente cerrada y rol semántico

```
sap_reference_format
  id, type_id → type, version int, status ('DRAFT'|'ACTIVE'|'RETIRED'),
  separator nvarchar(1) default '-', notes nvarchar(500) null,
  activated_at, activated_by, created_at, updated_at, deleted_at
  UQ (type_id, version)
  UQ filtrado (type_id) WHERE status = 'ACTIVE'      -- una activa por tipo
  UQ filtrado (type_id) WHERE status = 'DRAFT'       -- un borrador por tipo

sap_reference_format_segment
  id, format_id → sap_reference_format, position int,
  source ('ELEMENT_FIELD'|'SUBTYPE_CODE'|'TYPE_CODE'|'NORM_NAME'|'COUNTRY_ISO'|'LITERAL'),
  field_key nvarchar(100) null,     -- solo ELEMENT_FIELD
  literal nvarchar(20) null,        -- solo LITERAL
  role nvarchar(30) null,           -- FASE|POTENCIA|TENSION_PRIMARIA|TENSION_SECUNDARIA|SUFIJO_FINAL|PAIS_CODE
  UQ (format_id, position)
  UQ filtrado (format_id, role) WHERE role IS NOT NULL
```

`specification` se trata como un `ELEMENT_FIELD` más. El cliente lo agrega a los valores de todos los elementos (`ElementForm.tsx:152`), así que la lista de claves que se pueden elegir es `claves de field.base ∪ {specification}`.

Los roles reutilizan el enum `DesignCodeSapSegmentName` que ya existe. `SUFIJO_FINAL` se muestra en el admin como «Código de subtipo (sufijo del código de diseño)», porque eso es lo que contiene hoy (posición 4).

- *Descartado: una plantilla en texto (`{phases}-{power}-…`).* Es más fácil de guardar, pero hay que parsearla para validar y para asignar roles, y en el admin se edita peor que una lista ordenada.
- *Descartado: expresiones con el motor de fórmulas.* Esto es una concatenación, no un cálculo. Agregar un lenguaje de expresiones solo complica validar y mostrar.
- *Descartado: mantener el mapeo por índice (`design_code_sap_segment_mapping`) y solo hacer configurable el orden.* Sigue habiendo dos fuentes de verdad que se deben editar juntas y nada que las obligue a coincidir, que es justo el defecto actual.

### D3. Versiones inmutables, borrador único

- Se edita solo el `DRAFT`. Activarlo en una transacción pasa la versión `ACTIVE` anterior a `RETIRED` y el borrador a `ACTIVE`, con `activated_at`/`activated_by`.
- «Nuevo borrador» clona la versión activa con `version = max + 1`. Un borrador se puede descartar (borrado lógico). Una versión `RETIRED` no se puede reactivar directamente: se clona a un borrador nuevo. Así el historial es lineal y cada elemento apunta a una versión que nunca cambió.
- El formato activo de cada tipo se guarda en caché en memoria y se invalida al activar (una sola instancia de back hoy; con varias, un TTL de 60 s es suficiente).
- *Descartado: editar la versión activa.* Los elementos guardan `format_id` para saber con qué estructura se generaron; si esa versión cambiara, el dato dejaría de ser cierto.

### D4. Validación al activar (no al editar el borrador)

El borrador puede estar incompleto mientras se edita. `POST /sap-reference-format/:id/activate` rechaza con 409, y lista cada problema, si:
1. No tiene segmentos, o hay posiciones repetidas.
2. Un `ELEMENT_FIELD` no tiene `field_key`, o su clave no está en `field.base` de **todos** los subtipos activos del tipo (salvo `specification`). El mensaje nombra los subtipos a los que les falta.
3. Un `LITERAL` está vacío o contiene el separador.
4. El separador no es un carácter de `- _ . /`, o aparece dentro de algún código de subtipo o tipo activo.
5. Algún subtipo activo del tipo tiene `design_type_id` (hoy los 28) y falta alguno de los seis roles. Sin ellos no se puede calcular el código de diseño.
6. El rol `FASE`, `POTENCIA` o alguna `TENSION_*` está en una fuente que no es `ELEMENT_FIELD`, o `PAIS_CODE` no está en `COUNTRY_ISO`, o `SUFIJO_FINAL` no está en `SUBTYPE_CODE`. Son las fuentes que el generador de código de diseño sabe interpretar.

- *Descartado: validar en cada guardado del borrador.* Obligaría a mantenerlo siempre consistente mientras se arma, y eso estorba al reordenar.

### D5. Reglas al guardar la norma

Para cada elemento del multipart:

| Caso | Qué hace el back |
|---|---|
| Elemento nuevo, no manual | Calcula con el formato activo y guarda texto, `format_id`, foto y `manual = 0`. |
| Elemento nuevo, `sapReferenceManual=true` | Guarda el texto recibido (sin espacios alrededor, no vacío, ≤ 255). También calcula y guarda la foto y el `format_id`, y marca `manual = 1`. |
| Elemento existente sin cambios en `values` ni `subType` | **No toca** la referencia ni la foto. Así cambiar el nombre o el país de la norma no vuelve a generar las referencias (es lo que ya pasa hoy; ver los elementos 1014 y 1015). |
| Elemento existente con cambios en `values` o `subType` | Igual que uno nuevo: calcula con el formato **activo** (o respeta el manual). |

Si falta un segmento obligatorio (un campo vacío) o un valor contiene el separador, el back responde 400, nombra el elemento y el segmento, y no guarda nada de la norma. Los cambios se comparan con `JSON.stringify` de los `values` ordenados por `key`, igual que `compareValues` del cliente.

- *Descartado: confiar en el texto que manda el cliente*, como hoy. El cliente podría mostrar algo distinto de lo que valida el back, y es la única forma de garantizar que la foto y el texto correspondan.
- *Descartado: generar de nuevo todas las referencias de la norma en cada guardado.* Rompe la decisión (2): cambiar el nombre de la norma cambiaría las referencias que ya están en SAP.

### D6. Foto de segmentos; el código de diseño lee por rol

`element.sap_reference_segments nvarchar(max)` guarda `[{ position, source, role, value }]` con lo que **se calculó**, aunque el texto sea manual. `DesignCodeGenerationService` cambia `split('-') + indexMap` por `segments.find(s => s.role === X).value`.

- Así una referencia manual **sí** permite generar el código de diseño, porque se usan los datos técnicos del elemento y no el texto. Es mejor que el aviso que se había planteado («puede no generarse»). El aviso que se muestra pasa a ser: «La referencia escrita a mano no se recalcula. El código de diseño se sigue calculando con los valores del elemento».
- Si un elemento no tiene foto (no debería haber ninguno después de la migración), el código de diseño responde 400 con «El elemento no tiene segmentos de referencia; edítelo y vuelva a guardarlo».
- *Descartado: seguir partiendo el texto usando las posiciones del `format_id` del elemento.* Funciona para referencias generadas, pero no para las manuales ni para valores que contengan el separador. Además repite la conversión de texto a datos, cuando los datos ya están disponibles al guardar.

### D7. Impacto mostrado antes de activar

`GET /sap-reference-format/:id/impact` devuelve, comparando el borrador con la versión activa:
- La referencia que obtendrían 5 elementos reales del tipo (los más recientes), antes y después. Solo es una muestra: los elementos no se modifican.
- Los BOM cuyo `code` es prefijo de alguna referencia actual y ya no lo sería con el formato nuevo. Hoy son los 2 BOM si cambian los primeros 4 a 6 segmentos. Los elementos viejos siguen encontrando su BOM; los nuevos podrían no encontrarlo.
- Si cambian los roles. Afecta a los códigos de diseño **futuros**, nunca a los ya emitidos.

### D8. Vista previa en el cliente

La respuesta de `preview` incluye `segments` con `{ label, value, missing }`, para que `ElementForm` pinte la referencia por partes y marque en rojo lo que falta en lugar de mostrar `--`, como pasa hoy con un campo vacío. También incluye `duplicateOf` (id de elemento y norma) si ya existe un elemento vivo con ese mismo texto. Es solo un aviso y no bloquea.

### D9. Migración y compatibilidad

1. Respaldo `.bak` (skill `respaldo-bdd`).
2. Script de precondición: los 36 elementos tienen 9 segmentos, ningún nombre de norma ni código de subtipo contiene `-`, y existe el tipo `TRAFO`. Si algo falla, la migración se detiene.
3. Migración: crea las tablas, crea `TRAFO v1 ACTIVE` con la estructura exacta de hoy y los roles en las posiciones de `design_code_sap_segment_mapping`, agrega las 3 columnas a `element` y rellena la foto haciendo `split` **del texto guardado** (no recalculando). Así los elementos 1014 y 1015 conservan `CO` y sus códigos de diseño no cambian.
4. Verificación: para los 21 diseños, el código de diseño recalculado con el servicio nuevo (sin desambiguación) coincide con su prefijo actual.

**Compatibilidad**: el back nuevo con el front viejo funciona. El front viejo no manda `sapReferenceManual`, así que el back calcula con la v1, que da lo mismo que calculaba el front. La única diferencia es que **una edición manual hecha con el front viejo se reemplazaría** por la calculada. Para evitarlo, mientras no se despliegue el front, el back trata como manual cualquier texto recibido que no coincida con el que calcula y registra un aviso en el log. Esta regla se quita en la tarea final.

`down`: elimina las columnas nuevas y las tablas. `sap_refence` nunca se modificó, así que no hay nada que restaurar.

### D10. Pantalla en el admin

Siguiendo la jerarquía lista → detalle del admin: el detalle del tipo (`/types/:id`) suma una tarjeta «Referencia SAP» con la versión activa y su ejemplo, y un enlace a `/types/:id/sap-reference`. Esa página tiene:
- Una cabecera con la versión activa, `v1 · activa desde …`, y el historial de versiones (tabla paginada de 10 en 10).
- El editor del borrador: lista ordenable de segmentos (fuente, clave o literal, rol), el separador y, a la derecha, la vista previa sobre un elemento real que se elige con buscador.
- Botones Activar (abre el diálogo de impacto, D7), Descartar borrador y Nuevo borrador.

Antes de implementar la pantalla se valida el layout con mockups ASCII, porque ya hubo dos diseños rehechos en `/types`.

## Risks / Trade-offs

- **[Formato mal configurado bloquea crear elementos]** → D4 no deja activarlo incompleto. Además, el error de preview o de guardado nombra el segmento y el subtipo, no solo «error 400».
- **[Cambiar el orden rompe la búsqueda de BOM de los elementos nuevos]** → aviso explícito en D7. La búsqueda por prefijo queda fuera de alcance y es candidata a otro change (buscar por rol en vez de por prefijo).
- **[Latencia de la vista previa]** → *debounce* y caché. Si falla, se puede guardar igual y el back calcula.
- **[Dos administradores editando el mismo borrador]** → `updated_at` como control optimista en `PATCH`: si no coincide, 409.
- **[Un subtipo nuevo sin alguna clave del formato]** → el alta de subtipo en `/types` valida que el `field` elegido tenga todas las claves `ELEMENT_FIELD` del formato activo del tipo; si no, 409. Es una regla nueva sobre `POST/PATCH /sub-type`.
- **[Front viejo y referencias manuales]** → regla transitoria de D9.

## Migration Plan

1. Back: migración + módulo + `norm.service` + código de diseño, con la regla transitoria. Verificar con los 21 diseños (D9.4).
2. Admin: pantalla nueva; se quita la pestaña «Mapeo ERP».
3. Front: vista previa + flag manual.
4. Back: quitar la regla transitoria. En un change posterior, borrar `design_code_sap_segment_mapping`.

Rollback: en cualquier paso, el `down` de la migración y desplegar de nuevo la versión anterior. Las referencias de texto quedan intactas.

## Open Questions

- ¿El rol `SUFIJO_FINAL` debe pasar a llamarse `SUBTIPO` en el enum? Se deja como está para no tocar `generate-design-code.dto` ni lo que ya ve el cliente; solo cambia la etiqueta.
- ¿Los usuarios con rol `NORM` deben ver en el cliente qué versión de formato tiene cada elemento? Por ahora no se muestra.
- **Change futuro**: borrar la tabla `design_code_sap_segment_mapping`, que el código de diseño ya no lee, junto con su controlador y su endpoint, y buscar los BOM por rol en vez de por prefijo del texto (`:code LIKE CONCAT(bom.code,'%')`). Mientras tanto, el diálogo de activación avisa de los BOM que dejan de encontrarse.
