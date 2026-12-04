---
'@insoutt/datafast-react': minor
---

`PaymentButton` acepta la prop `createCheckout: () => Promise<{ checkoutId: string }>` para crear el checkout desde el backend del comercio, sin que ninguna credencial llegue al navegador. `url`, `publicToken` y `checkoutData` quedan deprecados (siguen funcionando igual en 3.x y emiten un aviso único en desarrollo); se eliminarán en 4.0.
