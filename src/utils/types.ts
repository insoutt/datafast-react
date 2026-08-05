export interface CheckoutData {
  customer: Customer;
  cart: Cart;
}

export interface Cart {
  items: Item[];
}

export interface Item {
  name: string;
  description: string;
  val_base0: number;
  val_baseimp: number;
  val_iva: number;
  quantity: number;
}

export interface Customer {
  givenName: string;
  surname: string;
  email: string;
  phone: string;
  identificationDocId: string;
}

export interface DatafastThemeColors {
  /** Main card surface background. */
  background?: string;
  /** Primary text color (titles, amounts). */
  text?: string;
  /** Secondary/muted text color (descriptions, hints). */
  mutedText?: string;
  /** Border color for the card, divider and form. */
  border?: string;
  /** Payment (submit) button background. */
  buttonBackground?: string;
  /** Payment (submit) button text color. */
  buttonText?: string;
  /** "Pay with another card" button background (shown when saved cards exist). */
  registrationButtonBackground?: string;
  /** "Pay with another card" button text color. */
  registrationButtonText?: string;
  /** Input field background. */
  fieldBackground?: string;
  /** Input field text color. */
  fieldText?: string;
}

export interface DatafastTheme extends DatafastThemeColors {
  /** Color overrides applied automatically under `prefers-color-scheme: dark`. */
  dark?: DatafastThemeColors;
}

export type MessageStatus =
  | 'success-transaction'
  | 'error-transaction'
  | 'pending-transaction'
  | 'ping'
  | 'resize'
  | 'close';
export interface Message {
  status: MessageStatus;
  data: Record<string, any>;
  origin: string;
}

/** Campos presentes en cualquier resultado de transacción. */
export interface TransactionData {
  /**
   * UUID de la transacción. Coincide con `data.id` del webhook que la resuelve,
   * por lo que permite correlacionar el webhook con el pedido.
   */
  id: string;
  [key: string]: any;
}

export interface SuccessTransactionData extends TransactionData {}

export interface ErrorTransactionData extends TransactionData {
  /** Código de resultado de la pasarela. */
  code?: string;
  /** Mensaje para el usuario, ya localizado por la pasarela. */
  message?: string;
}

/**
 * Motivo por el que un pago no está liquidado.
 *
 * - `in_review`: la tarjeta **sí** fue cobrada y un operador está revisando el
 *   pago. Retener el pedido, no reembolsar ni volver a cobrar.
 * - `unresolved`: la pasarela no dio veredicto. La tarjeta **puede** haber sido
 *   cobrada. Retener el pedido y nunca volver a cobrar.
 *
 * En ambos casos se debe esperar el webhook `transaction.succeeded` o
 * `transaction.failed`.
 */
export type PendingTransactionStatus = 'in_review' | 'unresolved';

export interface PendingTransactionData extends TransactionData {
  /** Por qué no está liquidado el pago. */
  status: PendingTransactionStatus;
  /** Mensaje para el usuario, ya localizado por la pasarela. */
  message: string;
}
