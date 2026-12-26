## ADDED Requirements

### Requirement: Entrada desde el subtipo
En `/types/:id`, cada subtipo activo SHALL tener la acción «Accesorios sugeridos», que abre `/types/:typeId/subtypes/:id/accessories`, y SHALL mostrar cuántos tiene. La pantalla SHALL tener «← <tipo>» para volver.

#### Scenario: Entrar
- **WHEN** pulsa «Accesorios sugeridos» en `CV`
- **THEN** entra a `/types/1002/subtypes/1002/accessories` con los sugeridos de `Convencional`

### Requirement: Buscar en el ERP y agregar
La pantalla SHALL buscar ítems en el ERP con el mismo servicio que usa el cliente, y SHALL mostrar la referencia, descripción, unidad y costo promedio de cada resultado. «Agregar» SHALL sumar el ítem con cantidad 1 y el último semielaborado elegido. Un ítem ya sugerido en ese semielaborado SHALL mostrarse como agregado. Si el ERP falla, SHALL mostrar el error y dejar editar la lista.

#### Scenario: Agregar
- **WHEN** busca «aceite» y pulsa «Agregar» en un resultado
- **THEN** el ítem aparece al final de la lista con cantidad 1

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
