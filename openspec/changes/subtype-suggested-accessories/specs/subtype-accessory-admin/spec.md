## ADDED Requirements

### Requirement: Entrada desde el subtipo
En `/types/:id`, cada subtipo activo SHALL tener la acción «Accesorios sugeridos», que abre `/types/:typeId/subtypes/:id/accessories`, y SHALL mostrar cuántos tiene. La pantalla SHALL tener «← <tipo>» para volver.

#### Scenario: Entrar
- **WHEN** pulsa «Accesorios sugeridos» en `CV`
- **THEN** entra a `/types/1002/subtypes/1002/accessories` con los sugeridos de `Convencional`

### Requirement: Buscar en el ERP y agregar varios a la vez
La pantalla SHALL buscar ítems en el ERP con el mismo servicio que usa el cliente y SHALL mostrar los resultados paginados de 10 en 10, con la referencia, descripción, unidad y costo promedio de cada uno. Cada resultado SHALL tener una casilla para seleccionarlo; SHALL poder seleccionarse toda la página o todos los resultados, y la selección SHALL mantenerse al cambiar de página. «Agregar seleccionados» SHALL sumar todos los seleccionados, en el orden del ERP, con cantidad 1 y en el semielaborado elegido. Un ítem ya sugerido en ese semielaborado SHALL mostrarse como agregado y MUST NOT poder seleccionarse. Una búsqueda nueva SHALL limpiar la selección y volver a la página 1. Si el ERP falla, SHALL mostrar el error y dejar editar la lista.

#### Scenario: Paginar
- **WHEN** la búsqueda devuelve 25 ítems
- **THEN** se ven 10 por página, en 3 páginas, con el total

#### Scenario: Agregar varios
- **WHEN** selecciona 2 resultados y pulsa «Agregar seleccionados»
- **THEN** los 2 aparecen al final de la lista con cantidad 1 en el semielaborado elegido, y en los resultados se ven como agregados

#### Scenario: Seleccionar todos
- **WHEN** pulsa «Seleccionar los 25» y luego «Agregar seleccionados»
- **THEN** la lista suma los 25

### Requirement: Editar y guardar
La lista SHALL permitir cambiar la cantidad y el semielaborado de cada fila, subir, bajar y quitar. Guardar SHALL enviar la lista completa; los errores 400 SHALL mostrarse en su fila. Si hay cambios sin guardar, salir SHALL pedir confirmación.

#### Scenario: Error en una fila
- **WHEN** el servidor responde 400 en `accessories[1].quantity`
- **THEN** el error aparece en la cantidad de la segunda fila

### Requirement: Copiar de otro subtipo
«Copiar de otro subtipo» SHALL ofrecer los subtipos activos del mismo tipo que tengan sugerencias, y SHALL agregar los accesorios del elegido que no estén ya (mismo ítem y semielaborado), sin guardar todavía.

#### Scenario: Copiar
- **WHEN** en `CVTC` copia de `CV`
- **THEN** la lista de `CVTC` suma los accesorios de `CV` que no tenía, y falta guardar
