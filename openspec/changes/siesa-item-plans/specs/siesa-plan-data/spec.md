# Spec Delta

## Purpose

Definir qué datos envía Rymel en los planos Parámetros, Criterios y Descripciones técnicas del producto terminado, de dónde sale cada uno y qué reglas de la guía de la API de planos Siesa debe cumplir antes de enviarse.

## ADDED Requirements

### Requirement: Datos de Parámetros
El plano Parámetros SHALL enviar `referencia` (la referencia SAP del elemento), `unidadVenta` = `UND` y `bodegaAsignacion` = `RCAL`. La unidad y la bodega son valores fijos y la vista previa SHALL indicarlo. No SHALL enviar `unidadInventario`, `item` ni `reemplaza`.

#### Scenario: Parámetros del elemento 3051
- **WHEN** se arma el plano del elemento con referencia `1-25-220-120-CV-CT-NTCA-CO-ST`
- **THEN** se envía `{"referencia":"1-25-220-120-CV-CT-NTCA-CO-ST","unidadVenta":"UND","bodegaAsignacion":"RCAL"}`

### Requirement: Datos de Criterios
El plano Criterios SHALL enviar la referencia SAP y un criterio por cada plan configurado en el tipo del elemento, en su orden. El mayor de cada plan SHALL ser el fijo del plan, o el valor del campo del elemento o del código del subtipo, convertido con la tabla de equivalencias del plan o tal cual si el plan es de valor directo.

#### Scenario: Mayor calculado
- **WHEN** el plan 09 toma el campo fases con la equivalencia 1 → 1F y el elemento tiene 1 fase
- **THEN** el criterio enviado es `{"plan":"09","mayor":"1F"}`

#### Scenario: Valor sin equivalencia
- **WHEN** el plan 11 toma el voltaje primario y no hay equivalencia para 13200
- **THEN** el plan aparece marcado con «Agrega la equivalencia de 13200 para el plan 11 en el admin» y no se puede matricular

#### Scenario: Tipo sin criterios
- **WHEN** el tipo del elemento no tiene planes de criterios configurados
- **THEN** la vista previa indica «Configura los criterios de Siesa del tipo en el admin» y no se puede matricular

### Requirement: Datos de Descripciones técnicas
El plano Descripciones técnicas SHALL enviar la referencia SAP, `codigoDescripcion` = `CV` y estos campos: Potencia, TensionPrimariaNominal, TensionSecundariaNominal y Fases desde los segmentos de la referencia SAP del elemento; NormaReferencia desde la norma; «Transforamdor tipo» desde el código del subtipo; GrupoConexion desde la conexión; Pais desde el nombre del país de la norma en mayúsculas.

#### Scenario: Elemento 3051
- **WHEN** se arma el plano del elemento `1-25-220-120-CV-CT-NTCA-CO-ST` de la norma NTCA de Colombia
- **THEN** se envían Fases 1, Potencia 25, TensionPrimariaNominal 220, TensionSecundariaNominal 120, NormaReferencia NTCA, Transforamdor tipo CV, GrupoConexion CT y Pais COLOMBIA

### Requirement: Valores provisionales de la descripción técnica
Los campos obligatorios que Rymel todavía no tiene SHALL enviarse con los valores de la guía: Liquido aislante VEGETAL, Familia 9.24, Descripción Familia 3-(150-400]-15-PS, Unid/Equivalente 3 y Derivaciones «0, ± 2,5%, ± 5%». La vista previa SHALL marcarlos como provisionales y la confirmación de Matricular SHALL advertir que se enviarán.

#### Scenario: Confirmación con provisionales
- **WHEN** un usuario pulsa Matricular en Descripciones técnicas
- **THEN** la confirmación dice que se enviarán cinco valores provisionales de la guía y que hay que avisar a Rymel

### Requirement: Reglas de la guía
Antes de enviar, cada plano SHALL cumplir: referencia obligatoria de hasta 40; códigos solo letras sin tilde y números, como texto; plan de criterio de hasta 3 con sus ceros, sin repetir, al menos uno, y mayor obligatorio de hasta 4; campo de descripción técnica sin repetir, nombre de hasta 50 y dato de hasta 60; los diez obligatorios de la descripción técnica CV con dato; textos en Windows-1252, sin saltos de línea ni tabulaciones.

#### Scenario: Obligatorio sin dato
- **WHEN** la referencia SAP de un elemento no tiene el segmento de voltaje secundario
- **THEN** TensionSecundariaNominal aparece marcado como obligatorio sin dato y no se puede matricular la descripción técnica

#### Scenario: Dato demasiado largo
- **WHEN** un dato de la descripción técnica mide 61 caracteres
- **THEN** el campo aparece marcado con «Tiene 61 caracteres y Siesa admite 60»
