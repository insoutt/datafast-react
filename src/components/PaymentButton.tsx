import axios from 'axios';
import type {
  CheckoutData,
  ErrorTransactionData,
  PendingTransactionData,
  SuccessTransactionData,
} from '../utils/types.js';
import { DTF_ORIGIN } from '../utils/constants.js';
import { cva, type VariantProps } from 'class-variance-authority';
import Spinner from '../icons/Spinner.js';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import CreditCard from '../icons/CreditCard.js';
interface SuccessData {
  checkoutId: string;
}

type PaymentButtonRenderProps = {
  isLoading: boolean;
  createCheckout: () => void;
};
interface BasePaymentButtonProps extends VariantProps<typeof ButtonVariant> {
  checkoutUrl: string;
  onError: (error: Error) => void;
  onClose?: () => void;
  text?: string;
  children?: (props: PaymentButtonRenderProps) => ReactNode;
}

/** El backend del comercio crea el checkout; el navegador sólo recibe su id. */
interface InjectedCheckout {
  createCheckout: () => Promise<{ checkoutId: string }>;
  /** @deprecated Usa `createCheckout`. Se elimina en 4.0. */
  url?: never;
  /** @deprecated Usa `createCheckout`. Se elimina en 4.0. */
  publicToken?: never;
  /** @deprecated Usa `createCheckout`. Se elimina en 4.0. */
  checkoutData?: never;
}

/** @deprecated Usa `createCheckout`. Se elimina en 4.0. */
interface LegacyCheckout<T> {
  createCheckout?: undefined;
  /** @deprecated Usa `createCheckout`. Se elimina en 4.0. */
  url: string;
  /** @deprecated Usa `createCheckout`. Se elimina en 4.0. */
  publicToken: string;
  /** @deprecated Usa `createCheckout`. Se elimina en 4.0. */
  checkoutData: T;
}

interface StandardBaseProps extends BasePaymentButtonProps {
  type?: 'checkout';
  onSuccess: (data: SuccessData) => void;
  /** Pago liquidado. */
  onSuccessTransaction?: (data: SuccessTransactionData) => void;
  /** Rechazo real del emisor: el pedido puede marcarse como rechazado. */
  onErrorTransaction?: (error: ErrorTransactionData) => void;
  /**
   * Pago no liquidado (`in_review` o `unresolved`): ni éxito ni rechazo.
   * Retener el pedido, nunca volver a cobrar y esperar el webhook que lo
   * resuelva (`transaction.succeeded` / `transaction.failed`), correlacionado
   * por `data.id`.
   */
  onPendingTransaction?: (data: PendingTransactionData) => void;
}

type StandardProps = StandardBaseProps &
  (InjectedCheckout | LegacyCheckout<CheckoutData>);

interface RegistrationBaseProps extends BasePaymentButtonProps {
  type?: 'registration';
  onSuccess: (data: SuccessData) => void;
}

type RegistrationProps = RegistrationBaseProps &
  (InjectedCheckout | LegacyCheckout<Omit<CheckoutData, 'cart'>>);

export type PaymentButtonProps = StandardProps | RegistrationProps;

/**
 * Vista de las props que entregan un resultado de transacción. `RegistrationProps`
 * no define ninguna, por eso todas son opcionales.
 */
type TransactionHandlers = Partial<
  Pick<
    StandardProps,
    'onSuccessTransaction' | 'onErrorTransaction' | 'onPendingTransaction'
  >
>;

const TRANSACTION_STATUSES = [
  'success-transaction',
  'error-transaction',
  'pending-transaction',
];

const warnMissingPendingHandler = () => {
  if ((globalThis as any)?.process?.env?.NODE_ENV === 'production') return;
  console.warn(
    '[datafast-react] Se recibió un mensaje "pending-transaction" pero no se ' +
      'definió la prop onPendingTransaction. El pago no está liquidado: no es ' +
      'un rechazo ni un cobro confirmado. Sin ese handler el modal queda ' +
      'abierto y el pedido no se retiene. Ver README > PaymentButton.',
  );
};

const warnDeprecatedRequest = () => {
  if ((globalThis as any)?.process?.env?.NODE_ENV === 'production') return;
  console.warn(
    '[datafast-react] Las props url y publicToken están deprecadas y se ' +
      'eliminan en 4.0: usa createCheckout para crear el checkout desde tu ' +
      'backend. Ver https://github.com/insoutt/datafast-react#crear-el-checkout-desde-tu-backend',
  );
};

export const PaymentButton = (props: PaymentButtonProps) => {
  const {
    onError,
    text = 'Pagar con tarjeta',
    variant,
    onClose,
    onSuccess,
    checkoutUrl,
    children,
  } = props;

  const FALLBACK_HEIGHT = 600;

  const [isLoading, setIsLoading] = useState(false);
  const [sandboxFrameSrc, setSandboxFrameSrc] = useState<string | null>(null);
  const [iframeHeight, setIframeHeight] = useState<number | null>(null);
  const [headerHeight, setHeaderHeight] = useState(32);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /**
   * Un checkout sólo entrega un resultado. Cubre los tres tipos para que un
   * re-render del iframe no dispare el handler del comercio dos veces.
   */
  const outcomeHandledRef = useRef(false);
  const pendingWarnedRef = useRef(false);
  const deprecationWarnedRef = useRef(false);
  /** Evita que el listener quede capturando props de la primera renderización. */
  const propsRef = useRef(props);
  propsRef.current = props;

  /**
   * Origen del que se aceptan mensajes. `checkoutUrl` puede ser relativo
   * (sandbox en el mismo origen), así que se resuelve contra la página actual
   * en lugar de quedar en `null` y desactivar la validación.
   */
  const expectedOrigin = useMemo(() => {
    try {
      const base =
        typeof window !== 'undefined' ? window.location.href : undefined;
      return new URL(checkoutUrl, base).origin;
    } catch {
      return null;
    }
  }, [checkoutUrl]);

  const closeSandbox = useCallback(() => {
    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    setSandboxFrameSrc(null);
    setIframeHeight(null);
    onClose?.();
  }, [onClose]);

  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (expectedOrigin && e.origin !== expectedOrigin) return;
      if (e.data?.origin !== DTF_ORIGIN) return;
      if (
        e.data?.status === 'resize' &&
        typeof e.data?.data?.height === 'number'
      ) {
        if (fallbackTimerRef.current) {
          clearTimeout(fallbackTimerRef.current);
          fallbackTimerRef.current = null;
        }
        setIframeHeight(e.data.data.height);
      }

      if (e.data?.status === 'close') {
        closeSandbox();
        return;
      }

      if (!TRANSACTION_STATUSES.includes(e.data?.status)) return;

      const handlers = propsRef.current as TransactionHandlers;

      if (
        e.data.status === 'pending-transaction' &&
        !handlers.onPendingTransaction
      ) {
        if (!pendingWarnedRef.current) {
          pendingWarnedRef.current = true;
          warnMissingPendingHandler();
        }
        return;
      }

      // Un checkout entrega un único resultado; los repetidos se descartan.
      // El guard se consume sólo cuando el handler existe y se invoca: un
      // estado sin handler no debe agotar el único resultado del checkout.
      if (outcomeHandledRef.current) return;

      if (e.data.status === 'success-transaction') {
        if (!handlers.onSuccessTransaction) return;
        outcomeHandledRef.current = true;
        handlers.onSuccessTransaction(e.data.data);
      } else if (e.data.status === 'error-transaction') {
        if (!handlers.onErrorTransaction) return;
        outcomeHandledRef.current = true;
        handlers.onErrorTransaction(e.data.data);
      } else if (handlers.onPendingTransaction) {
        outcomeHandledRef.current = true;
        handlers.onPendingTransaction(e.data.data);
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [expectedOrigin, closeSandbox]);

  const handleIframeLoad = useCallback(() => {
    if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    fallbackTimerRef.current = setTimeout(() => {
      setIframeHeight((h) => h ?? FALLBACK_HEIGHT);
    }, 2000);
  }, []);

  useEffect(() => {
    return () => {
      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    };
  }, []);

  useLayoutEffect(() => {
    if (headerRef.current) {
      setHeaderHeight(headerRef.current.offsetHeight);
    }
  }, [sandboxFrameSrc]);

  const openSandbox = useCallback(
    (data: { checkoutId: string }) => {
      outcomeHandledRef.current = false;
      pendingWarnedRef.current = false;
      setSandboxFrameSrc(checkoutUrl.replace(':id', data.checkoutId));
    },
    [checkoutUrl],
  );

  const startCheckout = () => {
    setIsLoading(true);
    if (!props.createCheckout && !deprecationWarnedRef.current) {
      deprecationWarnedRef.current = true;
      warnDeprecatedRequest();
    }
    const request = props.createCheckout
      ? props.createCheckout()
      : axios
          .post(props.url, props.checkoutData, {
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
              Authorization: `Bearer ${props.publicToken}`,
            },
          })
          .then((response) => ({
            checkoutId: response.data.data.id as string,
          }));
    request
      .then(({ checkoutId }) => {
        openSandbox({ checkoutId });
        onSuccess({ checkoutId });
      })
      .catch((error) => onError(error))
      .finally(() => setIsLoading(false));
  };

  const iframeStyle: CSSProperties = {
    height: iframeHeight ? `${iframeHeight}px` : '100%',
    flex: iframeHeight ? 'none' : 1,
    maxHeight: `calc(95vh - ${headerHeight}px)`,
    overflowY: 'auto',
  };

  const sandboxModal =
    sandboxFrameSrc && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="df-fixed df-inset-0 df-z-[9999] df-flex df-items-center df-justify-center df-bg-black/50 df-p-4"
            role="presentation"
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Checkout"
              className="df-relative df-flex df-w-full df-max-w-lg df-max-h-[95vh] df-flex-col df-overflow-hidden df-rounded-lg df-bg-white df-shadow-lg df-border df-border-white"
              onClick={(e) => e.stopPropagation()}
            >
              <div
                ref={headerRef}
                className="df-flex df-items-center df-justify-end"
              >
                <button
                  type="button"
                  onClick={closeSandbox}
                  className="df-flex df-size-8 df-border df-items-center df-justify-center df-rounded-md df-text-gray-600 hover:df-bg-gray-100 df-m-1"
                  aria-label="Cerrar"
                >
                  x
                </button>
              </div>
              <iframe
                ref={iframeRef}
                title="Checkout"
                src={sandboxFrameSrc}
                className="df-w-full df-border-0"
                style={iframeStyle}
                allow="payment *"
                onLoad={handleIframeLoad}
              />
            </div>
          </div>,
          document.body,
        )
      : null;

  if (children) {
    return (
      <>
        {sandboxModal}
        {children({
          isLoading,
          createCheckout: startCheckout,
        })}
      </>
    );
  }

  return (
    <>
      {sandboxModal}
      <button
        onClick={startCheckout}
        className={ButtonVariant({ variant, disabled: isLoading })}
      >
        {isLoading ? (
          <Spinner className="df-size-4 df-animate-spin" />
        ) : (
          <CreditCard className="df-size-4" />
        )}
        {text}
      </button>
    </>
  );
};

const ButtonVariant = cva(
  'df-px-4 df-py-2 df-rounded-md df-flex df-items-center df-gap-1',
  {
    variants: {
      variant: {
        primary: 'df-bg-green-800 df-text-white',
        dark: 'df-bg-gray-800 df-text-white',
      },
      disabled: {
        true: 'df-opacity-50',
      },
    },
    defaultVariants: {
      variant: 'primary',
    },
  },
);
