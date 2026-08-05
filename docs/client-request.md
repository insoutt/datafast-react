# Request: represent unsettled payments in `@insoutt/datafast-react`

**Package:** `@insoutt/datafast-react`
**Version reviewed:** `2.4.7`
**Requested by:** the `cards` payment gateway (Datafast integration)
**Proposed release:** `2.5.0` (additive, no breaking change)

---

## Summary

The message channel between the checkout iframe and the merchant's page can express exactly two outcomes: `success-transaction` and `error-transaction`. Our gateway now produces **four**, and two of them are neither a success nor a rejection. With no way to say "not settled yet", the iframe is forced to report a payment that may well have been charged as `error-transaction`, and the merchant's page marks the order as rejected.

We ask for one additional message type and a matching callback prop, plus a transaction identifier on every outcome so the merchant can correlate a later webhook with the popup that just closed.

---

## Why this is needed now

Datafast (ACI/Peach) result codes are not a binary. Beyond genuine issuer declines there are:

| Code family  | Meaning                                                                            |
| ------------ | ---------------------------------------------------------------------------------- |
| `700.400.*`  | workflow/referencing errors — `700.400.580` is literally "cannot find transaction" |
| `900.*`      | acquirer communication errors — `900.100.300` is "timeout, uncertain result"       |
| `000.200.*`  | the checkout session is still open; nothing has been paid yet                      |
| `000.400.0*` | **the payment succeeded**, but the gateway asks a human to review it               |

None of the first three say anything about whether the money moved. The fourth says the money _did_ move.

We shipped a fix on our side for this: a non-authoritative answer no longer writes a decline, the HTTP API answers `202` instead of `422`, and every outcome now raises a signed webhook to the merchant. The postMessage channel is the one path still reporting these as errors, so the fix stops at the iframe boundary.

The failure it produces is concrete: a customer's card is charged, Datafast has not yet propagated the payment to its query endpoint, our verify returns `700.400.580`, and the merchant's `onErrorTransaction` handler marks the order rejected. Minutes later our reconciliation settles the same transaction to `success` and fires a `transaction.succeeded` webhook that the merchant has no way to reconcile with the order it already rejected.

---

## Current behaviour

`dist/hooks/useMessage.js` exposes:

```ts
onSucessTransaction: (data) => sendMessage('success-transaction', data);
onErrorTransaction: (error) => sendMessage('error-transaction', error);
```

`dist/components/PaymentButton.js:55-65` routes those to `props.onSuccessTransaction` and `props.onErrorTransaction`.

So the iframe has to map four states onto two messages:

| Our outcome                                            | Transaction status       | What the iframe can send today               | What the merchant concludes |
| ------------------------------------------------------ | ------------------------ | -------------------------------------------- | --------------------------- |
| Payment settled                                        | `success`                | `success-transaction`                        | correct                     |
| Genuine issuer decline                                 | `failed`                 | `error-transaction`                          | correct                     |
| Gateway flagged for manual review — **money captured** | `in_review`              | `error-transaction` with `code: 'in_review'` | **rejected** — wrong        |
| Gateway gave no verdict — **money may have moved**     | `unresolved` / `pending` | `error-transaction` with `code: 'in_review'` | **rejected** — wrong        |

The last two are also indistinguishable from each other: both arrive as `code: 'in_review'`, though one means "captured, an operator will decide" and the other means "we do not know yet, a webhook will follow".

---

## What we are asking for

### 1. A third message type for an unsettled payment

In `useMessage`:

```ts
export function useMessage() {
  // ...
  const onPendingTransaction = (data: PendingTransactionData) =>
    sendMessage('pending-transaction', data);

  return {
    pingParent,
    onSucessTransaction,
    onErrorTransaction,
    onPendingTransaction,
    sendHeight,
    sendClose,
  };
}
```

```ts
export type PendingTransactionStatus = 'in_review' | 'unresolved';

export interface PendingTransactionData {
  /** Transaction UUID. Matches `data.id` on the webhook that resolves it. */
  id: string;
  /** Why it is not settled — see the table below. */
  status: PendingTransactionStatus;
  /** Customer-facing text, already localised by the gateway. */
  message: string;
}
```

| `status`     | Meaning                                                          | What the merchant should do                                                                                |
| ------------ | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `in_review`  | The card **was** charged. An operator is reviewing the payment.  | Hold the order. Do not refund, do not re-charge. Wait for `transaction.succeeded` or `transaction.failed`. |
| `unresolved` | The gateway gave no verdict. The card **may** have been charged. | Hold the order. Never re-charge. Wait for the resolving webhook.                                           |

Both mean "do not treat this as a rejection, and do not treat it as paid".

### 2. The matching prop on `PaymentButton`

In `StandardProps` (`dist/components/PaymentButton.d.ts`):

```ts
onPendingTransaction?: (data: PendingTransactionData) => void;
```

routed the same way as the existing two in the `message` handler:

```ts
else if (e.data?.status === 'pending-transaction' && 'onPendingTransaction' in props) {
  props.onPendingTransaction?.(e.data.data);
}
```

Please export `PendingTransactionData` and `PendingTransactionStatus` from the package root, alongside `PaymentButtonProps`.

### 3. A transaction id on every outcome

Today only `success-transaction` carries an id (`data.id`). The other outcomes carry none.

Our webhooks are keyed on the transaction UUID, and `X-Webhook-Id` is stable per `(transaction, outcome)` so a redelivery can be deduplicated. Without that id in the pending and error payloads, a merchant receiving `transaction.succeeded` twenty minutes after the popup closed cannot tell which order it belongs to. Please treat `id: string` as part of the contract for all three message types — we will always send it.

---

## Backward compatibility

Additive. Nothing existing changes shape or name.

A merchant on `2.4.x` receives an unknown `status` and ignores it, so the popup stays open with no callback firing. That is a worse UX than today but a _safer_ outcome than today's false rejection, and it only affects the two states that are currently being misreported anyway.

Two things would make the transition cleaner, and we would like your opinion on both:

- **Document the fallback.** If a merchant cannot upgrade, the guidance should be: treat `error-transaction` with `code: 'in_review'` as "hold, await webhook", not as a rejection.
- **Consider a console warning** in `2.5.0` when a `pending-transaction` message arrives and no `onPendingTransaction` prop is set, so an un-upgraded integration surfaces the gap in development rather than silently stalling.

---

## Secondary observations

Lower priority, noticed while reading `2.4.7`. Not blocking our request.

**`error-transaction` is not deduplicated.** `PaymentButton.js:55-61` guards `success-transaction` behind `successHandledRef`, but the `error-transaction` branch at `:62-65` has no equivalent. A re-render on the iframe side that recreates the error object fires the merchant's handler again. Worth the same ref guard, or a shared "terminal outcome already delivered" flag covering all three types.

**Naming.** `onSucessTransaction` in `useMessage` is missing an `s`, while `PaymentButton` uses the correct `onSuccessTransaction`. If `2.5.0` is a good moment, adding `onSuccessTransaction` as an alias and deprecating the misspelling would align the two halves of the API. Not urgent — we can keep calling the current name.

**Origin check.** `useMessage.sendMessage` posts with `'*'` as `targetOrigin`. The receiving side does validate `expectedOrigin`, so this is not exploitable on its own, but the payload does travel to whatever page framed the iframe. Accepting an optional target origin would let the gateway tighten it.

**`usePopup` mirrors the same gap.** `setupListener` accepts `popupIsReady`, `onPaymentSuccess` and `onPaymentError` only, and the `action` switch has no pending case. If the popup flow is still supported, it needs the same third state.

---

## What we will do on our side

Once `2.5.0` is available:

- `resources/js/pages/checkout/datafast/verify.tsx` — call `onPendingTransaction({ id, status, message })` instead of overloading `onErrorTransaction` with `code: 'in_review'`.
- `resources/js/pages/tokenization/datafast/verify.tsx` — same treatment; tokenization now runs through the same result-code taxonomy.
- `Front/CheckoutVerifyController` — pass the transaction UUID and status into the `review` prop, which currently carries only a message.
- Restore the "Volver al comercio" button on the review screen. It is commented out today (`verify.tsx:86-93`), so a customer in that state has no way to close the popup and no `close` message is ever sent. This is our bug, not the package's, and we will fix it regardless.

---

## Contact

Questions about the result-code taxonomy, the webhook payload shape, or the `X-Webhook-Signature` scheme: reply on this document or on the gateway PR that introduced them.
