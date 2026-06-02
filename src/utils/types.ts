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
  | 'ping'
  | 'resize'
  | 'close';
export interface Message {
  status: MessageStatus;
  data: Record<string, any>;
  origin: string;
}
