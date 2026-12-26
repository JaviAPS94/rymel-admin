## 1. Cliente

- [x] 1.1 `getSuggestedAccessories` en `subTypeApi` y exportado desde `store`
- [x] 1.2 `withSuggestedAccessories`, `removeAccessory`, `setAccessoryQuantity` y `sameAccessory` en `accessoryAssignment.ts`
- [x] 1.3 `ElementForm`: precarga en un elemento nuevo, aviso, error y nada al editar
- [x] 1.4 `AccesoriesTable`: quitar y cambiar la cantidad por fila (ítem y semielaborado)
- [x] 1.5 `toPattern` y `validateStringField` con el patrón como texto

## 2. Cierre

- [x] 2.1 Tests: `accessoryAssignment.spec.ts`, `functions.spec.ts`, `ElementForm.spec.tsx`; 44 pruebas del cliente en verde y build OK (`tsc -b` con los mismos 50 errores que ya había)
- [x] 2.2 Prueba en el navegador contra el back real, sin escribir nada: Convencional precarga sus 2 sugeridos, sale el aviso y quitar uno deja el otro
- [x] 2.3 Commit en `project-front`, sin push
