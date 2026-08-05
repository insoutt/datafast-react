---
'@insoutt/datafast-react': major
---

Agregado el estado `pending-transaction` para pagos no liquidados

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
