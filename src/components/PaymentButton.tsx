import axios from 'axios';
import type { CheckoutData } from '../utils/types.js';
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
  url: string;
  publicToken: string;
  checkoutUrl: string;
  onError: (error: Error) => void;
  onClose?: () => void;
  text?: string;
  children?: (props: PaymentButtonRenderProps) => ReactNode;
}

interface StandardProps extends BasePaymentButtonProps {
  type?: 'checkout';
  onSuccess: (data: SuccessData) => void;
  onSuccessTransaction?: (data: Record<string, any>) => void;
  onErrorTransaction?: (error: Record<string, any>) => void;
  checkoutData: CheckoutData;
}

interface RegistrationProps extends BasePaymentButtonProps {
  type?: 'registration';
  onSuccess: (data: SuccessData) => void;
  checkoutData: Omit<CheckoutData, 'cart'>;
}

export type PaymentButtonProps = StandardProps | RegistrationProps;

export const PaymentButton = (props: PaymentButtonProps) => {
  const {
    url,
    checkoutData,
    onError,
    text = 'Pagar con tarjeta',
    variant,
    onClose,
    onSuccess,
    publicToken,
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
  const successHandledRef = useRef(false);

  const expectedOrigin = useMemo(() => {
    try {
      return new URL(checkoutUrl).origin;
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
      console.log('message handler', expectedOrigin, e.origin, e.data);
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
      } else if (
        e.data?.status === 'success-transaction' &&
        'onSuccessTransaction' in props
      ) {
        if (!successHandledRef.current) {
          successHandledRef.current = true;
          props.onSuccessTransaction?.(e.data.data);
        }
      } else if (
        e.data?.status === 'error-transaction' &&
        'onErrorTransaction' in props
      ) {
        props.onErrorTransaction?.(e.data.data);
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
      successHandledRef.current = false;
      setSandboxFrameSrc(checkoutUrl.replace(':id', data.checkoutId));
    },
    [checkoutUrl],
  );

  const createCheckout = () => {
    setIsLoading(true);
    axios
      .post(url, checkoutData, {
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${publicToken}`,
        },
      })
      .then((response) => {
        const checkoutId = response.data.data.id as string;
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
          createCheckout,
        })}
      </>
    );
  }

  return (
    <>
      {sandboxModal}
      <button
        onClick={createCheckout}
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
