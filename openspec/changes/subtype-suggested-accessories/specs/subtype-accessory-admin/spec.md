## ADDED Requirements

### Requirement: Entrada desde el subtipo
En `/types/:id`, cada subtipo activo SHALL tener la acción «Accesorios sugeridos», que abre `/types/:typeId/subtypes/:id/accessories`, y SHALL mostrar cuántos tiene. La pantalla SHALL tener «← <tipo>» para volver.

#### Scenario: Entrar
- **WHEN** pulsa «Accesorios sugeridos» en `CV`
- **THEN** entra a `/types/1002/subtypes/1002/accessories` con los sugeridos de `Convencional`

### Requirement: Buscar en el ERP y agregar varios a la vez
La pantalla SHALL buscar ítems en el ERP con el mismo servicio que usa el cliente y SHALL mostrar los resultados paginados de 10 en 10, con la referencia, descripción, unidad y costo promedio de cada uno. Cada resultado SHALL tener una casilla para seleccionarlo; SHALL poder seleccionarse toda la página o todos los resultados, y la selección SHALL mantenerse al cambiar de página. «Agregar y guardar» SHALL sumar todos los seleccionados, en el orden del ERP, con cantidad 1 y en el semielaborado elegido, y SHALL guardar la lista en ese momento, sin pasar por «Guardar». «Copiar de otro subtipo» SHALL guardar igual. Si el guardado falla, la lista SHALL quedar en pantalla sin guardar, con el error, para reintentar. Un ítem ya sugerido en ese semielaborado SHALL mostrarse como agregado y MUST NOT poder seleccionarse. Una búsqueda nueva SHALL limpiar la selección y volver a la página 1. Si el ERP falla, SHALL mostrar el error y dejar editar la lista.

#### Scenario: Paginar
- **WHEN** la búsqueda devuelve 25 ítems
- **THEN** se ven 10 por página, en 3 páginas, con el total

#### Scenario: Agregar varios
- **WHEN** selecciona 2 resultados y pulsa «Agregar y guardar»
- **THEN** los 2 quedan guardados al final de la lista con cantidad 1 en el semielaborado elegido, y en los resultados se ven como agregados

#### Scenario: Seleccionar todos
- **WHEN** pulsa «Seleccionar los 25» y luego «Agregar y guardar»
- **THEN** la lista suma y guarda los 25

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

### Requirement: Cambios pendientes a la vista
Los cambios de cantidad, semielaborado, orden o los accesorios quitados SHALL quedar pendientes, y mientras haya alguno SHALL verse una barra fija al pie con cuántos son, «Guardar cambios» y «Descartar». Es la única forma de guardarlos: la cabecera no tiene botón «Guardar».

#### Scenario: Editar una cantidad
- **WHEN** cambia una cantidad
- **THEN** aparece la barra «1 cambio sin guardar»; «Descartar» vuelve a lo guardado y «Guardar cambios» guarda la lista
