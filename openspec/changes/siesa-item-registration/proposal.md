# Proposal

## Why

Hoy un diseño terminado no llega a Siesa desde Rymel: alguien tiene que crear el ítem de producto terminado a mano, copiando la referencia SAP, la descripción y el código de diseño. Harry publicó la API de planos Siesa (guía de integración v1.0, `docs/apiHarry`), que recibe esos datos y los convierte en los archivos planos que Rymel carga en Siesa. Rymel ya calcula casi todo lo que pide el plano **General** del producto terminado (referencia SAP y descripción al crear la norma, código de diseño al diseñar), así que puede matricular el ítem directamente desde el diseño, con una vista previa que muestre qué se va a enviar y qué falta.

## What Changes

**project-back**

- El **tipo** guarda tres códigos de Siesa: tipo de inventario (`INV1430`), unidad de inventario (`UND`) y configuración de serial (`1`). Migración: Transformador con esos valores. Endpoints admin del tipo los leen y editan.
- Módulo nuevo de integración con la API de planos Siesa: un cliente HTTP (URL en `.env`) y una bitácora de matrículas hechas desde Rymel.
- Vista previa del **General de producto terminado** por diseño: una fila por elemento con los 6 campos, lo que falta y el **estado en Siesa consultado en vivo**.
- **Matricular** un elemento: vuelve a validar, consulta Siesa justo antes, envía el plano General (`POST /api/producto-terminado/general`, guía 10.1) e interpreta cada respuesta posible de la API.
- Actualizar el estado de un envío (Pendiente → Generado → número de ítem).
- Nuestra base **no es la fuente de verdad**: ya hay ítems matriculados en Siesa por fuera de Rymel. El estado sale de Siesa (consecutivo) y de la API.

**project-admin**

- Tarjeta **Siesa** en el detalle del tipo para ver y editar los tres códigos.

**project-front**

- Pestaña nueva **ÍTEMS** en el diseño, junto a Diseño, Costos y Lista de materiales, con la subpestaña **General**: vista preliminar de lo que se matriculará por elemento, lo que falta, el estado en Siesa y el botón **Matricular**.

Fuera de alcance: los planos Parámetros, Criterios y Descripciones técnicas (subpestañas siguientes), semielaborados y fantasmas, y modificar en Siesa un ítem que ya existe (`reemplaza = true`).

## Capabilities

### New Capabilities

- `siesa-type-codes`: códigos de Siesa (tipo de inventario, unidad de inventario, configuración de serial) asociados a cada tipo de producto y su administración.
- `siesa-item-registration`: vista previa, matrícula y seguimiento del plano General de producto terminado en Siesa a partir de los elementos de un diseño, incluida la interpretación de las respuestas de la API y de Siesa.

### Modified Capabilities

(ninguna)

## Impact

- **project-back**: entidad y DTOs de `type` (columnas `siesa_inventory_type`, `siesa_inventory_unit`, `siesa_serial_config`); módulo nuevo `siesa` (cliente HTTP con `@nestjs/axios`, tabla `siesa_item_registration`, endpoints bajo `/design/:id/siesa/general`); dos migraciones; variable de entorno `SIESA_API_URL`.
- **project-admin**: `TypeDetailPage`, servicio y tipos del tipo, formulario de edición.
- **project-front**: `ElementsDesignPage` (pestaña ÍTEMS), API de RTK Query nueva para Siesa, componentes de la vista previa.
- **Sistemas externos**: la API de planos Siesa (`https://rymelapisiesa.kompasslabs.com`). Cada matrícula crea un registro real que termina en un archivo plano para Siesa; las pruebas contra la API real usan referencias de prueba y se avisan a Rymel.
- **Despliegue**: back → admin y front. Requiere configurar `SIESA_API_URL` en el servidor.
