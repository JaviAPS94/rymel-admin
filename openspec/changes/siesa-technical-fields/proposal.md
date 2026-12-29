## Why

Los campos del plano Descripciones técnicas de Siesa estaban escritos en el código: cuáles se envían, con qué nombre los espera Siesa, en qué orden y de dónde sale cada dato. Algunos llevaban además el valor de ejemplo de la guía, marcado como provisional (Liquido aislante, Familia, Descripción Familia, Unid/Equivalente, Derivaciones). Para matricular un tipo nuevo, o para corregir el nombre de un campo como «Transforamdor tipo», había que cambiar código.

Al principio se pensó configurarlos por subtipo. Se decidió hacerlo **por tipo**, igual que los datos de Siesa del tipo (tipo de inventario, unidad, configuración serial) y los criterios: todos los subtipos de un tipo llevan los mismos campos. Para no empezar de cero, un tipo puede copiar los campos de otro.

## What Changes

- **Nueva tabla `siesa_technical_field`**, una fila por campo del tipo, con:
  - el nombre en Rymel, el nombre en Siesa (el alias que se envía) y el orden;
  - si es obligatorio;
  - el origen del dato: segmento de la referencia SAP, campo del elemento, código del subtipo, norma, país de la norma o valor fijo;
  - según el origen, el campo del elemento o el valor fijo.
- **La migración carga el tipo Transformador (1002)** con los 13 campos que se enviaban hasta hoy, en el mismo orden. El elemento 3051 arma el mismo cuerpo que antes. Los valores de la guía pasan a ser valores fijos del tipo y dejan de ser provisionales.
- **Endpoints** (solo ADMIN):
  - `GET /type/:typeId/siesa-technical-fields`;
  - `GET /type/:typeId/siesa-technical-fields/element-fields`, los campos del elemento que tiene algún subtipo del tipo;
  - `PUT /type/:typeId/siesa-technical-fields`, que reemplaza la lista completa en una transacción.
- **El plano Descripciones técnicas se arma con la configuración del tipo.** Un tipo sin campos no se puede matricular y la vista previa lo avisa.
- **Admin:** la tarjeta «Descripciones técnicas de Siesa» en el detalle del tipo y la pantalla `/types/:id/siesa-technical-fields`, con:
  - la tabla editable y el orden con subir y bajar;
  - la copia desde otro tipo;
  - el aviso de los obligatorios de la guía (9.5) que faltan;
  - los errores del servidor en su fila.

## Impact

- **project-back:** módulo `siesa/technical` (entidad, reglas, servicio, DTO y controlador), `technical-descriptions.plan.ts`, `siesa-constants.ts`, la migración `1790000000000-siesa-technical-field` y sus pruebas.
- **project-admin:** tipos, servicio, hooks, utilidades, la tarjeta, la pantalla, la ruta y las pruebas.
- **project-front:** sin cambios. El aviso de datos provisionales deja de aparecer en este plano porque ya no hay ninguno.
- **Migración con datos:** hay que hacer un respaldo antes de correrla.
