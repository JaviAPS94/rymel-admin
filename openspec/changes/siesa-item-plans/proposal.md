# Proposal

## Why

El change `siesa-item-registration` matricula en Siesa el plano **General** del producto terminado desde la pestaña ÍTEMS del diseño. Pero un ítem no queda completo en Siesa solo con el General: la guía de la API de planos Siesa (sección 3) pide después **Parámetros**, **Criterios** y **Descripciones técnicas**, con la misma referencia. Hoy esas tres subpestañas dicen «próximamente», así que el resto del ítem se sigue cargando a mano.

## What Changes

**project-back**

- El módulo `siesa` se generaliza por plano: el mismo flujo de vista previa, matrícula, bitácora y seguimiento sirve para los cuatro planos. El General no cambia de comportamiento.
- **Parámetros** (guía 10.4): referencia SAP, unidad de venta `UND` y bodega de asignación `RCAL`, fijas por ahora.
- **Catálogo de criterios por tipo**: planes de criterios (código, descripción y de dónde sale su mayor: fijo, un campo del elemento o el código del subtipo) y equivalencias valor → mayor (13200 → 13.8). Endpoints admin para administrarlo.
- **Criterios** (guía 10.5): los criterios del tipo calculados para cada elemento, todos en una sola solicitud.
- **Descripciones técnicas** (guía 10.6): fases, potencia, voltajes, norma, subtipo, conexión y país salen de la referencia SAP del elemento. Los obligatorios que Rymel todavía no tiene van con los valores de la guía, marcados como provisionales.
- Para los tres planos nuevos, el **General enviado desde Rymel** es requisito previo.

**project-admin**

- Tarjeta **Criterios de Siesa** en el detalle del tipo y pantalla para administrar planes y equivalencias.

**project-front**

- Las subpestañas **Parámetros**, **Criterios** y **Descripciones técnicas** de ÍTEMS dejan de ser «próximamente» y funcionan como General.

Fuera de alcance: semielaborados y fantasmas; modificar un plano ya cargado en Siesa (`reemplaza = true`); que la unidad de venta, la bodega o los valores provisionales de la descripción técnica se configuren desde el admin.

## Capabilities

### New Capabilities

- `siesa-plan-registration`: flujo común de los planos Parámetros, Criterios y Descripciones técnicas: requisito del General, estado según la bitácora y la API, matrícula, respuestas y seguimiento.
- `siesa-plan-data`: qué datos envía cada uno de esos planos, de dónde salen y cómo se validan.
- `siesa-criteria-catalog`: planes de criterios y equivalencias por tipo, y su administración.

### Modified Capabilities

(ninguna: `siesa-item-registration` todavía no está archivado; el General no cambia de comportamiento)

## Impact

- **project-back**: módulo `siesa` (generalización por plano, servicios y endpoints de los tres planos), tablas nuevas `siesa_criterion_plan` y `siesa_criterion_equivalence` (una migración), endpoints admin del catálogo de criterios bajo `/type/:id/siesa-criteria`.
- **project-admin**: `TypeDetailPage` (tarjeta), página nueva de criterios del tipo, servicio y tipos.
- **project-front**: pestaña ÍTEMS (tarjeta de plano genérica y tres subpestañas), `siesaApi`.
- **API de planos Siesa**: tres servicios POST y sus GET por id. Cada matrícula crea un registro real.
- **Dependencia**: se construye sobre la rama `siesa-item-registration` (PRs back#7, admin#6, front#6, aún sin mergear).
- **Datos de Rymel**: planes de criterios del Transformador, valores de mayor y la confirmación de los campos de la descripción técnica.
