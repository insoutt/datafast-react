/**
 * @see https://gist.github.com/xEdelweiss/66ab5ed51320fef41738fd6774af4b1f
 *
 * Used from gist and added some missing properties.
 */
export type WpwlOptions = {
  /**
   * Sets the language/country of the payment forms.
   * Expects ISO 639-1 for languages and ISO 3166-1 alpha-2 for countries.
   * Default is "en-US".
   * Supported languages are: ar, be, bg, cn, cz, de, da, el, en, es, fi, fr, gr, hu, it, ja, ko, nl, no, pl, pt, ro, ru, sv, sk, sl, tr.
   * Right-to-left languages are not supported by the number formatter.
   * When using "ar", for example, set `numberFormatting: false`.
   * @example
   * locale: "de-AT"
   * @example
   * locale: "de"
   * @example
   * locale: "nl"
   */
  locale?: string;

  /**
   * Sets the style of the payment forms.
   * You can choose from "card", "logos", and "plain" style.
   * Default is "card".
   * @example
   * style: "card"
   */
  style?: 'card' | 'logos' | 'plain';

  /**
   * Sets focus to the selected input/select element on the payment page upon loading.
   * @example
   * autofocus: 'card.holder'
   */
  autofocus?: string;

  /**
   * Triggers when all payment forms are ready.
   * @param array - Array of objects containing containerKey and ccMethods.
   * @example
   * onReady: (array) => {
   *   array.forEach((value) => {
   *     console.log(`containerKey ${value.containerKey} ccMethods ${value.ccMethods.toString()}`);
   *   });
   * }
   */
  onReady?: (array: { containerKey: string; ccMethods: string[] }[]) => void;

  /**
   * Determines whether the CVV field is presented on the payment form.
   * @example
   * requireCvv: false
   */
  requireCvv?: boolean;

  /**
   * Determines whether the CVV field can be empty.
   * By default, it is false.
   * @example
   * allowEmptyCvv: true
   */
  allowEmptyCvv?: boolean;

  /**
   * Determines whether the card expiry date field should be validated.
   * By default, it is validated (false).
   * @example
   * disableCardExpiryDateValidation: true
   */
  disableCardExpiryDateValidation?: boolean;

  /**
   * Use to make the credit card form SAQA compliant.
   * Enabling this will render the card holder and expiry date fields in separate iFrames.
   * By default, it is false.
   * @example
   * enableSAQACompliance: true
   */
  enableSAQACompliance?: boolean;

  /**
   * If set to true, the payment is not completed.
   * Instead, the form will initiate a callback to the onSaveTransactionData function,
   * which can initiate a redirection to a summary page.
   * @example
   * useSummaryPage: true
   */
  useSummaryPage?: boolean;

  /**
   * Triggers when all payment forms are ready.
   * @param array - An array of JSON objects.
   * @example
   * ```
   * onSaveTransactionData: function(data) {
   *   console.log(data);
   * }
   * ```
   */
  onSaveTransactionData?: (data: any) => void;

  /**
   * Provides configuration options for the browser.
   */
  browser?: {
      /**
       * Dimensions of the challenge window displayed during 3D Secure 2 authentication.
       * @default 5
       */
      threeDChallengeWindow?: number;
  };

  /**
   * Sets the size of the 3D secure iframe.
   * @example
   * ```
   * threeDIframeSize: {
   *   width: '100%',
   *   height: '580px'
   * }
   * ```
   */
  threeDIframeSize?: { width: string; height: string };

  /**
   * Specifies the target where the form will be submitted.
   * @example
   * ```
   * paymentTarget: 'my3dIframe'
   * ```
   */
  paymentTarget?: string;

  /**
   * Specifies the target for the shopper result. Works in combination with `paymentTarget` option.
   * @example
   * ```
   * paymentTarget: 'myCustomIframe',
   * shopperResultTarget: 'myCustomIframe'
   * ```
   */
  shopperResultTarget?: string;

  /**
   * Sets the alternative payment brand which should get rendered inline.
   * No browser redirect will happen; all information required to process the transaction
   * will be collected by an inline integration.
   * The consumer will not leave the context of the merchant checkout page.
   *
   * @example
   * inlineFlow: ['KLARNA_PAYMENTS_PAYNOW', 'KLARNA_PAYMENTS_PAYLATER', 'KLARNA_PAYMENTS_SLICEIT']
   */
  inlineFlow?: string[];

  /**
   * Disables the submit of the payment form when the Enter key is pressed.
   * By default, it is set to false.
   *
   * @example
   * disableSubmitOnEnter: true
   */
  disableSubmitOnEnter?: boolean;

  /**
   * If set to `true`, the CPF field on the DHPP form will be displayed.
   * The CPF field is needed for payments processed in Brazil.
   *
   * @example
   * showTaxNumberField: true
   */
  showTaxNumberField?: boolean;

  /**
   * If set to `true`, the credit card form will display a hint on where the CVV is located
   * when the mouse is hovering over the CVV field.
   *
   * @example
   * showCVVHint: true
   */
  showCVVHint?: boolean;

  /**
   * If set to `true`, the DHPP form contains more than one credit card brand (e.g., MASTER, VISA, AMEX),
   * and the option `brandDetection` is set to `true` (default is `false`),
   * then DHPP updates the brand field automatically based on the first four digits entered in the credit card number field.
   *
   * @example
   * brandDetection: true
   */
  brandDetection?: boolean;

  /**
   * Changes the default priority of brand detection when `brandDetection` is enabled.
   * It can be useful in case of two brands that share the same BINs.
   * If a brand is omitted in the list, it will take the default priority.
   *
   * @example
   * brandDetectionPriority: ["ALIA", "IK_PRIVATE_LABEL", "MAESTRO", "VISA"]
   */
  brandDetectionPriority?: string[];

  /**
   * Specifies the type of brand detection to be used.
   * Available options are "regex" and "binlist".
   * By default, regular expressions ("regex") are used for brand detection.
   * The option "binlist" instructs DHPP to search for brands from its internal BIN database.
   * Usually, "binlist" produces better results than "regex".
   *
   * @example
   * brandDetectionType: "binlist"
   */
  brandDetectionType?: "regex" | "binlist";

  /**
   * Determines whether to display the BIC field for the DIRECTDEBIT_SEPA brand.
   * @default false
   * @example
   * displayBic: true
   */
  displayBic?: boolean;

  /**
   * Specifies whether the `card.holder` field should be split into separate fields for given name and surname.
   * @default false
   * @example
   * forceCardHolderEqualsBillingName: true
   */
  forceCardHolderEqualsBillingName?: boolean;

  /**
   * Defines the billing address fields to be displayed.
   * @example
   * billingAddress: {
   *   country: "US",
   *   state: "NY",
   *   city: "New York",
   *   postcode: "12345",
   *   street1: "Suite 1234",
   *   street2: "Some Road"
   * }
   */
  billingAddress?: {
      country: string;
      state: string;
      city: string;
      postcode: string;
      street1: string;
      street2?: string;
  };

  /**
   * Describes which billing fields are mandatory and cannot be empty.
   * This option needs to be used with the `billingAddress` option.
   * @example
   * mandatoryBillingFields: {
   *   country: true,
   *   state: true,
   *   city: true,
   *   postcode: true,
   *   street1: true,
   *   street2: false
   * }
   */
  mandatoryBillingFields?: {
      country: boolean;
      state: boolean;
      city: boolean;
      postcode: boolean;
      street1: boolean;
      street2?: boolean;
  };

  /**
   * Specifies whether validation should be used.
   * @default true
   * @example
   * validation: false
   */
  validation?: boolean;

  /**
   * Custom validation function for card payments.
   * @example
   * validateCard: function() {
   *   // Custom validation logic
   * }
   */
  validateCard?: () => void;

  /**
   * Custom validation function for direct debit payments.
   * @example
   * validateDirectDebit: function() {
   *   // Custom validation logic
   * }
   */
  validateDirectDebit?: () => void;

  /**
   * Custom validation function for online transfer payments.
   * @example
   * validateOnlineTransfer: function() {
   *   // Custom validation logic
   * }
   */
  validateOnlineTransfer?: () => void;

  /**
   * Custom validation function for virtual account payments.
   * @example
   * validateVirtualAccount: function() {
   *   // Custom validation logic
   * }
   */
  validateVirtualAccount?: () => void;

  /**
   * Custom validation function for prepayment payments.
   * @example
   * validatePrepayment: function() {
   *   // Custom validation logic
   * }
   */
  validatePrepayment?: () => void;

  /**
   * Custom validation function for invoice payments.
   * @example
   * validateInvoice: function() {
   *   // Custom validation logic
   * }
   */
  validateInvoice?: () => void;

  /**
   * Custom validation function for on delivery payments.
   * @example
   * validateOnDelivery: function() {
   *   // Custom validation logic
   * }
   */
  validateOnDelivery?: () => void;

  /**
   * Callback triggered every time a brand is detected. Provides a list of possible brands and the current active brand selected in the payment brand dropdown.
   *
   * @param brands - List of possible brands.
   * @param activeBrand - Currently active brand selected in the payment brand dropdown. `undefined` if the entered card number does not match any brand.
   * @param cardClassParameter - Indicates the card form that triggered the `onDetectBrand` callback.
   * @example
   * ```
   * onDetectBrand: function(brands, activeBrand, cardClassParameter) {
   *     for (var index = 0; index < brands.length; index++) {
   *         console.log(brands[index]);
   *     }
   *     console.log('activeBrand ' + activeBrand);
   *     console.log('cardClassParameter ' + cardClassParameter);
   * }
   * ```
   */
  onDetectBrand?: (
      brands: string[],
      activeBrand: string | undefined,
      cardClassParameter: string
  ) => void;

  /**
   * Callback triggered when the shopper leaves the card security code field.
   *
   * @param isValid - Indicates whether the security code is valid.
   * @example
   * ```
   * onBlurSecurityCode: function(isValid) {
   *     // Perform actions based on the validity of the security code
   *     if (isValid) {
   *         console.log("Security code is valid");
   *     } else {
   *         console.log("Security code is invalid");
   *     }
   * }
   * ```
   */
  onBlurSecurityCode?: (isValid: boolean) => void;

  /**
   * Callback triggered when the shopper leaves the card number field.
   * @param {boolean} isValid - Indicates whether the entered card number is valid.
   * @example
   * ```
   * onBlurCardNumber: function(isValid) {
   *   if (isValid) {
   *     console.log('Card number is valid');
   *   } else {
   *     console.log('Invalid card number');
   *   }
   * }
   * ```
   */
  onBlurCardNumber?: (isValid: boolean) => void;

  /**
   * Callback triggered when the shopper leaves the card holder field.
   * @param {boolean} isValid - Indicates whether the entered card holder name is valid.
   * @example
   * ```
   * onBlurCardHolder: function(isValid) {
   *   if (isValid) {
   *     console.log('Card holder name is valid');
   *   } else {
   *     console.log('Invalid card holder name');
   *   }
   * }
   * ```
   */
  onBlurCardHolder?: (isValid: boolean) => void;

  /**
   * Callback triggered when the shopper leaves the expiry date field.
   * @param {boolean} isValid - Indicates whether the entered expiry date is valid.
   * @example
   * ```
   * onBlurExpiryDate: function(isValid) {
   *   if (isValid) {
   *     console.log('Expiry date is valid');
   *   } else {
   *     console.log('Invalid expiry date');
   *   }
   * }
   * ```
   */
  onBlurExpiryDate?: (isValid: boolean) => void;

  /**
   * Callback that triggers when the shopper cancels the transaction in the lightbox.
   *
   * @param {Function} onLightboxCancel - The callback function.
   * @example
   * ```
   * onLightboxCancel: function() {
   *   // Handle cancellation logic
   * }
   * ```
   */
  onLightboxCancel?: () => void;

  /**
   * Triggers the payment form submission for a defined payment container.
   *
   * @param {string} className - The class name of the form container.
   * @example
   * ```
   * executePayment("wpwl-container-card-289266444291");
   * ```
   */
  executePayment?: (className: string) => void;

  /**
   * Triggers before card payment submission.
   *
   * @param {Event} event - The submit event.
   * @example
   * ```
   * onBeforeSubmitCard: function(event) {
   *   // Perform custom validation or modify form data
   *   event.preventDefault(); // Cancel the default submit action
   * }
   * ```
   */
  onBeforeSubmitCard?: (event: Event) => void;

  /**
   * Triggers before direct debit payment submission.
   * @param event - The event object.
   * @remarks Context (`this`) is the form. Override the internal submit function. Use `event.preventDefault()` or `return false` to cancel the payment submit action.
   * @example
   * ```javascript
   * onBeforeSubmitDirectDebit: function(event) {
   *   // Custom validation logic or actions
   *   if (someCondition) {
   *     event.preventDefault(); // Cancel the payment submit action
   *   }
   * }
   * ```
   */
  onBeforeSubmitDirectDebit?: (event: Event) => void;

  /**
   * Triggers before online transfer payment submission.
   * @param event - The event object.
   * @remarks Context (`this`) is the form. Override the internal submit function. Use `event.preventDefault()` or `return false` to cancel the payment submit action.
   * @example
   * ```javascript
   * onBeforeSubmitOnlineTransfer: function(event) {
   *   // Custom validation logic or actions
   *   if (someCondition) {
   *     event.preventDefault(); // Cancel the payment submit action
   *   }
   * }
   * ```
   */
  onBeforeSubmitOnlineTransfer?: (event: Event) => void;

  /**
   * Triggers before virtual account payment submission.
   * @param event - The event object.
   * @remarks Context (`this`) is the form. Override the internal submit function. Use `event.preventDefault()` or `return false` to cancel the payment submit action.
   * @example
   * ```javascript
   * onBeforeSubmitVirtualAccount: function(event) {
   *   // Custom validation logic or actions
   *   if (someCondition) {
   *     event.preventDefault(); // Cancel the payment submit action
   *   }
   * }
   * ```
   */
  onBeforeSubmitVirtualAccount?: (event: Event) => void;

  /**
   * Triggers before prepayment submission.
   * @param event - The event object.
   * @remarks Context (`this`) is the form. Override the internal submit function. Use `event.preventDefault()` or `return false` to cancel the payment submit action.
   * @example
   * ```javascript
   * onBeforeSubmitPrepayment: function(event) {
   *   // Custom validation logic or actions
   *   if (someCondition) {
   *     event.preventDefault(); // Cancel the payment submit action
   *   }
   * }
   * ```
   */
  onBeforeSubmitPrepayment?: (event: Event) => void;

  /**
   * Triggers before invoice payment submission.
   * @param event - The event object.
   * @remarks Context (`this`) is the form. Override the internal submit function. Use `event.preventDefault()` or `return false` to cancel the payment submit action.
   * @example
   * ```javascript
   * onBeforeSubmitInvoice: function(event) {
   *   // Custom validation logic or actions
   *   if (someCondition) {
   *     event.preventDefault(); // Cancel the payment submit action
   *   }
   * }
   * ```
   */
  onBeforeSubmitInvoice?: (event: Event) => void;

  /**
   * Triggers before on delivery payment submission.
   * @param event - The event object.
   * @remarks Context (`this`) is the form. Override the internal submit function. Use `event.preventDefault()` or `return false` to cancel the payment submit action.
   * @example
   * ```javascript
   * onBeforeSubmitOnDelivery: function(event) {
   *   // Custom validation logic or actions
   *   if (someCondition) {
   *     event.preventDefault(); // Cancel the payment submit action
   *   }
   * }
   * ```
   */
  onBeforeSubmitOnDelivery?: (event: Event) => void;

  /**
   * Triggers after the payment submission.
   * @remarks Context (`this`) is the form.
   * @example
   * ```javascript
   * onAfterSubmit: function() {
   *   // Perform post-submission actions
   *   console.log('Payment submitted successfully');
   * }
   * ```
   */
  onAfterSubmit?: () => void;

  /**
   * Triggers when the 3D secure targetIframe has loaded.
   * @remarks Context (`this`) is the iframe.
   * @example
   * ```javascript
   * onLoadThreeDIframe: function() {
   *   // Perform actions after the 3D secure iframe has loaded
   *   console.log('3D secure iframe loaded');
   * }
   * ```
   */
  onLoadThreeDIframe?: () => void;

  /**
   * Sets the style of the loading spinner.
   * We use the spin.js library to display the spinner.
   * The full list of settings can be found on the internet if you search for spin.js.
   */
  spinner?: {
    lines?: number;
    length?: number;
    width?: number;
    radius?: number;
    scale?: number;
    corners?: number;
    speed?: number;
    rotate?: number;
    animation?: string;
    direction?: number;
    color?: string;
    fadeColor?: string | string[]; // CSS color or array of colors
    top?: string;
    left?: string;
    shadow?: string;
    zIndex?: number;
    className?: string;
    position?: string;
  };

  /**
   * Sets available countries for SOFORT Uberweisung.
   */
  sofortCountries?: {
      [countryCode: string]: string;
  };

  /**
   * Callback triggered when the communication between the PCI iframe and the payment form is established.
   * @this The iframe communication object.
   * @example
   * onReadyIframeCommunication: function() {
   *   this.$iframe.height(200);
   * }
   */
  onReadyIframeCommunication?: (data: { $iframe: any }) => void;

  /**
   * Callback triggered when the shopper focuses the input element in the PCI iframe.
   * @this The iframe communication object.
   * @example
   * onFocusIframeCommunication: function() {
   *   this.$iframe.height(200);
   * }
   */
  onFocusIframeCommunication?: (data: { $iframe: any }) => void;

  /**
   * Callback triggered when the shopper leaves the input element in the PCI iframe.
   * @this The iframe communication object.
   * @example
   * onBlurIframeCommunication: function() {
   *   this.$iframe.height(200);
   * }
   */
  onBlurIframeCommunication?: (data: { $iframe: any }) => void;

  /**
   * Determines whether to show input labels.
   * Default is `true`.
   *
   * @example
   * showLabels: false
   */
  showLabels?: boolean;

  /**
   * Determines whether to show input placeholders.
   * Default is `true`.
   *
   * @example
   * showPlaceholders: false
   */
  showPlaceholders?: boolean;

  /**
   * Overrides the default labels for input fields.
   *
   * @example
   * labels: {
   *   cardHolder: "Name on card",
   *   cvv: "Security code"
   * }
   */
  labels?: {
    accountBank?: string;
    accountHolder?: string;
    accountNumber?: string;
    bankName?: string;
    brand?: string;
    cancel?: string;
    cardHolder?: string;
    cardNumber?: string;
    country?: string;
    pin?: string;
    cvv?: string;
    expiryDate?: string;
    submit?: string;
    applyNow?: string;
    nextStep?: string;
    givenName?: string;
    surname?: string;
    learnMore?: string;
    mmyy?: string;
    ddmmyyyy?: string;
    register?: string;
    billingAddress?: string;
    showOtherPaymentMethods?: string;
    cvvHelp?: string;
    cvvHint?: string;
    cvvHintAmex?: string;
    cvvHintMaestro?: string;
  };

  /**
   * Overrides the default error messages.
   *
   * @example
   * errorMessages: {
   *   cardHolderError: "Invalid name on card",
   *   cvvError: "Invalid security code"
   * }
   */
  errorMessages?: {
    pinError?: string;
    pinEmptyError?: string;
    accountBankError?: string;
    accountHolderError?: string;
    accountNumberError?: string;
    cardHolderError?: string;
    cardNumberError?: string;
    cardBinError?: string;
    cvvError?: string;
    expiryMonthError?: string;
    expiryYearError?: string;
  };

  /**
   * Callback that triggers if an error occurs during checkout.
   * The `error.name` property should be checked for details.
   *
   * @param error - The error object containing information about the error.
   *
   * @example
   * onError: (error) => {
   *   if (error.name === "InvalidCheckoutIdError") {
   *     // Handle invalid checkout ID error
   *   } else if (error.name === "WidgetError") {
   *     console.log(`Brand: ${error.brand}, Event: ${error.event}`);
   *   }
   *   console.log(error.message);
   * }
   */
  onError?: (error: {
    brand: string;
    name:
      | 'InvalidCheckoutIdError'
      | 'PciIframeSubmitError'
      | 'PciIframeCommunicationError'
      | 'WidgetError'
      | string;
    message: string | object;
    event?: any;
  }) => void;

  /**
   * Configuration for Forter risk check.
   * This parameter is used when Forter as a Risk check is enabled on the channel.
   * When fast checkout payment brands are used for Forter configured channels.
   *
   * @example
   * forter: {
   *   siteId: "ForterSiteId"
   * }
   */
  forter?: { siteId: string };

  // Custom
  numberFormatting?: boolean;
  showBirthDate?: boolean;

  shopperResultUrl?: string;
  showOneClickWidget?: boolean;
  hideOtherPaymentButton?: boolean;
  allowEmptyCardHolderName?: boolean;
  maskCvv?: boolean;

  iframeStyles?: {
    'card-number-placeholder'?: Record<string, string>;
    'cvv-placeholder'?: Record<string, string>;
  };

  registrations?: {
    requireCvv?: boolean;
    hideInitialPaymentForms?: boolean;
  };

  onChangeBrand?: (brand: string) => void;

}