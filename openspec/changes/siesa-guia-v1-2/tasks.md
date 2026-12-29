## 1. Servidor

- [x] 1.1 `interpretCancel` (204, 404, 409 generado, 409 planos pendientes, sin respuesta) y `cancelRecord` con DELETE
- [x] 1.2 Bitácora: resultado `CANCELLED` y migración de la restricción
- [x] 1.3 Cancelar Parámetros, Criterios y Descripciones técnicas; `canCancel`; cancelado vuelve a estar disponible
- [x] 1.4 Cancelar el General de último; `canCancel`
- [x] 1.5 `provisional` en los campos de la descripción técnica, con su migración, validación, salida y vista previa
- [x] 1.6 Referencias a la guía v1.2. Pruebas, tipado, linter, build y migraciones (con respaldo previo)

## 2. Admin

- [x] 2.1 Casillero «Provisional» en los valores fijos de la página de descripciones técnicas, y su prueba

## 3. Cliente

- [x] 3.1 «Cancelar envío» con confirmación y resultado en el General y en los demás planos, y sus pruebas
- [x] 3.2 Pruebas y build

## 4. Documentación

- [x] 4.1 Guía v1.2 y colección de Postman nueva en `docs/apiHarry`
