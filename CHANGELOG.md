# @insoutt/datafast-react

## 3.1.0

### Minor Changes

- 0408742: `PaymentButton` acepta la prop `createCheckout: () => Promise<{ checkoutId: string }>` para crear el checkout desde el backend del comercio, sin que ninguna credencial llegue al navegador. `url`, `publicToken` y `checkoutData` quedan deprecados (siguen funcionando igual en 3.x y emiten un aviso único en desarrollo); se eliminarán en 4.0.

## 3.0.1

### Patch Changes

- 5a18fa0: Publicación de prueba para validar el pipeline automatizado de release. No hay
  cambios en el código del paquete: el contenido de `dist` es idéntico al de
  3.0.0 y sólo se actualiza el README incluido en el tarball.

## 3.0.0

### Major Changes

- 50eacf1: Agregado el estado `pending-transaction` para pagos no liquidados

  **Breaking:** `useMessage` ya no expone `onSucessTransaction`. Renombrar las llamadas a `onSuccessTransaction`.
  - `PaymentButton` acepta `onPendingTransaction`, que recibe `{ id, status: 'in_review' | 'unresolved', message }`. Antes estos casos llegaban como `onErrorTransaction` con `code: 'in_review'` y el comercio marcaba el pedido como rechazado aunque la tarjeta hubiera sido cobrada.
  - `useMessage` expone `onPendingTransaction` y `onSuccessTransaction` (reemplaza a `onSucessTransaction`, eliminado).
  - `useMessage(options)` acepta `targetOrigin` para no publicar el payload con `'*'`.
  - Los tres resultados de transacción incluyen `id` para correlacionar el webhook que los resuelve.
  - Sólo se entrega un resultado por checkout: `error-transaction` y `pending-transaction` ya no pueden dispararse dos veces (antes sólo `success-transaction` estaba protegido). El límite se consume únicamente cuando el handler existe y se invoca, así un estado sin handler no descarta el resultado siguiente.
  - La validación de origen falla cerrado. `checkoutUrl` relativo (sandbox en el mismo origen) se resuelve contra la página actual en lugar de desactivar la comprobación; si no se puede determinar un origen esperado, no se acepta ningún mensaje.
  - El listener de mensajes usa las props actuales en lugar de las capturadas en la primera renderización.
  - Se emite un `console.warn` en desarrollo si llega `pending-transaction` y no se definió `onPendingTransaction`.
  - Nuevos tipos exportados: `PendingTransactionData`, `PendingTransactionStatus`, `SuccessTransactionData`, `ErrorTransactionData`, `TransactionData`, `MessageStatus`, `UseMessageOptions`.

## 2.4.7

### Patch Changes

- 3f41397: Corregir problema con eventos duplicados al realizar el pago

## 2.4.6

### Patch Changes

- 8eaf63c: Agregados eventos onSuccessTransaction y onErrorTransaction para verificar estado del pago

## 2.4.5

### Patch Changes

- 607205c: Correccion en boton color primario

## 2.4.4

### Patch Changes

- 1f4c59f: Mejoras en seguridad y de rendimiento

## 2.4.3

### Patch Changes

- 2567438: Refactorizacion y mejoras en componentes

## 2.4.2

### Patch Changes

- f3c30a6: Mostrar formulario 3DS

## 2.4.1

### Patch Changes

- 4dd07ce: Actualizar URL de produccion

## 2.4.0

### Minor Changes

- a4cfd9e: Agregar soporte para guardar tarjeta

## 2.3.2

### Patch Changes

- c7211d0: Exportar type Brands

## 2.3.1

### Patch Changes

- 59ef4bd: Ocultar iframe cuando no se obtenga la respuesta

## 2.3.0

### Minor Changes

- 434c24b: Agregar tema para perzonalizar componente

## 2.2.0

### Minor Changes

- d399f26: Fix styles

## 2.1.0

### Minor Changes

- 4d172b3: Drop popup support and improve payment button

## 2.0.4

### Patch Changes

- 90d6261: Add support for inline and popup

## 2.0.3

### Patch Changes

- ade4142: Cambiar prop `scriptUrl` por `checkoutId` en componente Datafast

## 2.0.2

### Patch Changes

- 2300d9f: Minor change

## 2.0.1

### Patch Changes

- 4797859: Fix test

## 2.0.0

### Major Changes

- 5e4550d: Primera version
