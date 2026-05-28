import { useEffect, useRef, useState, type CSSProperties } from 'react';
import ShieldCheck from '../icons/ShieldCheck.js';
import type { DatafastTheme } from '../utils/types.js';
import {
  buildIframeStyles,
  buildThemeVars,
  getInnerText,
  getScriptUrl,
} from '../utils/helpers.js';
import { DTF_ORIGIN } from '../utils/constants.js';
import { LoadingState } from './LoadingState.js';
import type { WpwlOptions } from '../types/wpwl.js';

export type Brands = 'VISA' | 'MASTER' | 'AMEX' | 'DINERS' | 'DISCOVER';
interface BaseDatafastProps {
  checkoutId: string;
  callbackUrl: string;
  isTest?: boolean;
  title?: string;
  description?: string;
  type?: 'redirection' | 'inline';
  availableBrands?: Array<Brands>;
  theme?: DatafastTheme;
  loadingTitle?: string;
  loadingDescription?: string;
  allowedOrigins?: string | string[];
  onResponsePayment?: (data: any) => void;
  onScriptError?: (error: Event | string) => void;
}

interface CheckoutProps extends BaseDatafastProps {
  action?: 'checkout';
  amount?: number;
  rememberCard?: boolean;
  rememberCardLabel?: string;
  rememberCardDescription?: string;
  config?: Omit<WpwlOptions, 'style'>;
}

interface RegistrationProps extends BaseDatafastProps {
  action: 'registration';
  config?: Omit<WpwlOptions, 'style' | 'registrations'>;
}

export type DatafastProps = CheckoutProps | RegistrationProps;

export function Datafast(props: DatafastProps) {
  const {
    checkoutId,
    isTest = true,
    callbackUrl,
    config,
    theme,
    description = 'Ingresa los datos de tu tarjeta',
    type = 'redirection',
    action = 'checkout',
    availableBrands = ['VISA', 'MASTER', 'AMEX'],
    loadingTitle = 'Cargando formulario de pago',
    loadingDescription = 'Esto puede tardar unos segundos.',
    allowedOrigins,
    onResponsePayment,
    onScriptError,
  } = props;

  const checkoutOptions =
    props.action === 'registration'
      ? {
          rememberCard: false,
          rememberCardLabel: 'Recordar tarjeta para futuras compras',
          rememberCardDescription: '',
          amount: 0,
          title: 'Registro de tarjeta',
        }
      : {
          title: 'Información de pago',
          rememberCard: props.rememberCard ?? false,
          rememberCardLabel:
            props.rememberCardLabel ?? 'Recordar tarjeta para futuras compras',
          rememberCardDescription: props.rememberCardDescription ?? '',
          amount: props.amount ?? 0,
        };

  const {
    rememberCard,
    rememberCardLabel,
    rememberCardDescription,
    amount,
    title,
  } = checkoutOptions;
  const iframeResponse = useRef<HTMLIFrameElement | null>(null);
  const [showCheckout, setShowCheckout] = useState<boolean>(true);
  const [showIframeResponse, setShowIframeResponse] = useState<boolean>(false);
  const [isDark, setIsDark] = useState<boolean>(false);

  const hasDarkTheme = Boolean(theme?.dark);
  const isInline = type === 'inline';

  // WPWL callbacks below close over props at mount time. Keep latest values in
  // a ref so consumer-supplied callbacks and toggles reflect the current render.
  const propsRef = useRef({
    isInline,
    config,
    rememberCard,
    rememberCardLabel,
    rememberCardDescription,
  });
  propsRef.current = {
    isInline,
    config,
    rememberCard,
    rememberCardLabel,
    rememberCardDescription,
  };

  useEffect(() => {
    setConfig();

    const script = setupScript();

    window.addEventListener('message', onMessage, false);

    return () => {
      script?.remove();
      window.removeEventListener('message', onMessage);
      // @ts-ignore — clear global so a subsequent mount starts from a clean state
      delete window.wpwlOptions;
    };
  }, []);

  // Dark mode is opt-in: only follow the OS scheme when a `theme.dark`
  // object was supplied. Without it the component stays in light mode.
  useEffect(() => {
    if (!hasDarkTheme || typeof window === 'undefined' || !window.matchMedia) {
      setIsDark(false);
      return;
    }

    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => setIsDark(query.matches);

    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, [hasDarkTheme]);

  useEffect(() => {
    if (!isInline) setShowIframeResponse(false);
  }, [isInline]);

  const setConfig = () => {
    const defaultConfig: WpwlOptions = {
      locale: 'es',
      showCVVHint: true,
      registrations: {
        requireCvv: true,
      },
      labels: {
        cvv: 'CVV',
      },
    };

    if (isInline) {
      defaultConfig.paymentTarget = 'wp_iframe_response';
      // Define que la página de respuesta (shopperResultUrl) se cargue en el iframe
      defaultConfig.shopperResultTarget = 'wp_iframe_response';
      // Tu URL de respuesta normal (esta se cargará DENTRO del iframe)
      defaultConfig.shopperResultUrl = callbackUrl;
    }

    const customConfig = {
      ...defaultConfig,
      ...config,
    };

    const iframeStyles = {
      ...buildIframeStyles(theme),
      ...config?.iframeStyles,
    };

    // @ts-ignore
    if (window.wpwlOptions) {
      console.warn(
        '[datafast-react] window.wpwlOptions is already set; another <Datafast> instance may be mounted. Only one instance is supported on the page at a time.',
      );
    }
    // @ts-ignore
    window.wpwlOptions = {
      ...customConfig,
      style: 'plain',
      ...(Object.keys(iframeStyles).length > 0 ? { iframeStyles } : {}),
      onReady: (
        data: {
          containerKey: string;
          ccMethods: string[];
        }[],
      ) => {
        const cardHolderGroup = document.querySelector(
          '.wpwl-group-cardHolder',
        );
        const expiryGroup = document.querySelector('.wpwl-group-expiry');
        const cardCvvGroup = document.querySelector('.wpwl-group-cvv');

        if (cardHolderGroup && expiryGroup && cardCvvGroup) {
          const wrapper = document.createElement('div');
          wrapper.className = 'df-flex wpwl-wrapper df-gap-2 mt-2';
          wrapper.appendChild(expiryGroup);
          wrapper.appendChild(cardCvvGroup);
          cardHolderGroup.appendChild(wrapper);
        }

        const cardContainer = document.querySelectorAll(
          '.wpwl-group-registration',
        );
        if (cardContainer) {
          cardContainer.forEach((container) => {
            const checkbox = container.querySelectorAll(
              '.wpwl-wrapper-registration-registrationId',
            )[0];
            const registrationNumber = getInnerText(
              '.wpwl-wrapper-registration-number',
            )?.replace('**', '');
            // @ts-ignore
            const expiryDate = getInnerText(
              '.wpwl-wrapper-registration-expiry',
            )?.replace('**', '');
            const holderName = getInnerText(
              '.wpwl-wrapper-registration-holder',
            );
            const brand = container.querySelector(
              '.wpwl-wrapper-registration-brand',
            );
            const details = container.querySelector(
              '.wpwl-wrapper-registration-details',
            );

            if (checkbox && brand && details) {
              const wrapper = document.createElement('div');
              wrapper.className = 'df-flex df-items-center df-gap-2';
              while (checkbox.firstChild) {
                wrapper.appendChild(checkbox.firstChild);
              }

              const brandBox = document.createElement('div');
              brandBox.className =
                'df-flex df-h-10 df-w-16 df-ml-2 df-items-center df-justify-center df-rounded df-bg-white';
              while (brand.firstChild) {
                brandBox.appendChild(brand.firstChild);
              }
              wrapper.appendChild(brandBox);

              const info = document.createElement('div');

              const numberRow = document.createElement('div');
              numberRow.className = 'sm:df-truncate df-text-sm df-font-mono';
              const sup = document.createElement('sup');
              const maskedSpan = document.createElement('span');
              maskedSpan.className = 'df-hidden df-sm:inline';
              maskedSpan.textContent = '**** ****';
              sup.appendChild(maskedSpan);
              sup.appendChild(document.createTextNode(' ****'));
              numberRow.appendChild(sup);
              numberRow.appendChild(
                document.createTextNode(` ${registrationNumber ?? ''}`),
              );
              info.appendChild(numberRow);

              const meta = document.createElement('div');
              meta.className = 'sm:df-truncate df-text-xs';
              const holderSpan = document.createElement('span');
              holderSpan.textContent = holderName ?? '';
              const expirySpan = document.createElement('span');
              expirySpan.textContent = ` - Vence ${expiryDate ?? ''}`;
              meta.appendChild(holderSpan);
              meta.appendChild(expirySpan);
              info.appendChild(meta);

              wrapper.appendChild(info);
              checkbox.appendChild(wrapper);
              brand.remove();
              details.remove();
            }
          });
        }

        const datafastHtml =
          '<div class="dt-poweredby"><img src="https://www.datafast.com.ec/images/verified.png" style="display:block;margin:0 auto; width:100%;"><div/>';
        const wpwlFormCard = document.querySelector('form.wpwl-form-card');
        const wpwlButton = wpwlFormCard?.querySelector('.wpwl-button');
        wpwlButton?.insertAdjacentHTML('beforebegin', datafastHtml);

        const {
          rememberCard: latestRememberCard,
          rememberCardLabel: latestLabel,
          rememberCardDescription: latestDescription,
        } = propsRef.current;

        if (latestRememberCard) {
          const box = document.createElement('div');
          box.className = 'wpwl--remember-box';

          const header = document.createElement('div');
          header.className = 'wpwl--header';
          const input = document.createElement('input');
          input.id = 'remember';
          input.type = 'checkbox';
          input.name = 'createRegistration';
          input.className = 'wpwl--checkbox';
          const label = document.createElement('label');
          label.className = 'wpwl--remember-label';
          label.htmlFor = 'remember';
          label.textContent = latestLabel;
          header.appendChild(input);
          header.appendChild(label);
          box.appendChild(header);

          const paragraph = document.createElement('p');
          paragraph.className = `wpwl--paragraph${latestDescription ? '' : ' df-hidden'}`;
          paragraph.textContent = latestDescription;
          box.appendChild(paragraph);

          if (wpwlButton?.parentNode) {
            wpwlButton.parentNode.insertBefore(box, wpwlButton);
          }
        }

        propsRef.current.config?.onReady?.(data);
      },
      onLoadThreeDIframe: () => {
        if (propsRef.current.isInline) {
          setShowCheckout(false);
          setShowIframeResponse(true);
        }
        propsRef.current.config?.onLoadThreeDIframe?.();
      },
      onAfterSubmit: () => {
        // State transitions: checkout-visible → iframe-visible (3DS) → response received.
        // Only flip iframe visibility in inline mode; redirection mode doesn't render an iframe.
        if (propsRef.current.isInline) setShowIframeResponse(true);
        propsRef.current.config?.onAfterSubmit?.();
      },
      onBeforeSubmitCard: (event: any) => {
        const latestConfig = propsRef.current.config;
        if (latestConfig?.onBeforeSubmitCard) {
          return latestConfig.onBeforeSubmitCard(event);
        }
        // @ts-ignore
        if (document.querySelector('.wpwl-control-cardHolder')?.value === '') {
          document
            .querySelector('.wpwl-control-cardHolder')
            ?.classList.add('wpwl-has-error');
          const errorHint = document.createElement('div');
          errorHint.className = 'wpwl-hint wpwl-hint-cardHolderError';
          errorHint.textContent = 'Nombre del titular de la tarjeta no válido';
          document.querySelector('.wpwl-control-cardHolder')?.after(errorHint);
          const payButton = document.querySelector('.wpwl-button-pay');
          payButton?.classList.add('wpwl-button-error');
          payButton?.setAttribute('disabled', 'disabled');
          return false;
        } else {
          return true;
        }
      },
    } as WpwlOptions;
  };

  const handleResponsePayment = (data: any) => {
    setShowCheckout(false);
    onResponsePayment?.(data);
  };

  const onMessage = (event: any) => {
    if (allowedOrigins) {
      const allowed = Array.isArray(allowedOrigins)
        ? allowedOrigins
        : [allowedOrigins];
      if (!allowed.includes(event.origin)) return;
    }
    if (
      event?.data?.origin === DTF_ORIGIN &&
      typeof event?.data?.status !== 'undefined'
    ) {
      handleResponsePayment(event.data);
    }
  };

  const setupScript = () => {
    const src = getScriptUrl(isTest, checkoutId, action);
    const existing = document.querySelector(
      `script[src="${src}"]`,
    ) as HTMLScriptElement | null;
    if (existing) return existing;

    const script = document.createElement('script');
    script.src = src;
    script.onerror = (event) => onScriptError?.(event);
    document.body.appendChild(script);
    return script;
  };

  const onSubmit = (event: any) => {
    event?.preventDefault();
  };

  return (
    <div
      className={isDark ? 'dtf-root dtf-dark' : 'dtf-root'}
      style={buildThemeVars(theme) as CSSProperties}
    >
      {/* Checkout form */}
      {showCheckout && (
        <div className="dtf-card df-w-full df-max-w-lg">
          {/* Header */}
          <div className="dtf-divider df-border-b df-p-6">
            <div className="df-flex df-items-center df-justify-between">
              <div>
                <h2 className="df-text-lg df-font-semibold df-tracking-tight">
                  {title}
                </h2>
                <p className="dtf-muted df-mt-1 df-text-sm">{description}</p>
              </div>
              <div className="df-flex df-items-center df-gap-1 df-rounded-full df-bg-zinc-100 dark:df-bg-zinc-700 df-px-3 df-py-1.5 df-text-xs df-text-muted-foreground">
                <ShieldCheck className="df-size-3.5 df-text-green-600" />
                <span>Seguro</span>
              </div>
            </div>
          </div>
          {/* checkout body */}
          <div className="df-p-4">
            <form
              action={callbackUrl}
              onSubmit={onSubmit}
              className="paymentWidgets"
              data-brands={availableBrands.join(' ')}
            >
              <LoadingState
                title={loadingTitle}
                description={loadingDescription}
              />
            </form>
          </div>

          {/* Order Summary */}
          {amount > 0 && (
            <div className="df-rounded-lg df-bg-gray-50 df-p-4 dark:df-bg-gray-800">
              <div className="df-flex df-items-center df-justify-between">
                <span className="dtf-muted df-text-sm">Total a pagar:</span>
                <span className="df-text-xl df-font-semibold df-text-foreground dark:df-text-white">
                  ${amount.toFixed(2)}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Iframe response */}
      {isInline && (
        <div className={showIframeResponse ? 'df-block' : 'df-hidden'}>
          <iframe
            ref={iframeResponse}
            name="wp_iframe_response"
            id="wp_iframe_response"
          ></iframe>
        </div>
      )}
    </div>
  );
}
