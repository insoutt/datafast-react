import type {
  ErrorTransactionData,
  MessageStatus,
  PendingTransactionData,
  SuccessTransactionData,
} from '../utils/types.js';
import { DTF_ORIGIN } from '../utils/constants.js';

export interface UseMessageOptions {
  /**
   * Origen exacto al que se publican los mensajes (`targetOrigin` de
   * `postMessage`). Por defecto `'*'`. Conviene fijarlo al origen del comercio
   * para que el payload no viaje a cualquier página que embeba el iframe.
   */
  targetOrigin?: string;
}

export function useMessage(options: UseMessageOptions = {}) {
  const { targetOrigin = '*' } = options;

  const pingParent = () => {
    sendMessage('ping', {
      status: 'success',
      message: 'pong',
    });
  };

  /** Pago liquidado. */
  const onSuccessTransaction = (data: SuccessTransactionData) => {
    sendMessage('success-transaction', data);
  };

  /** Rechazo real del emisor. No usar para resultados no concluyentes. */
  const onErrorTransaction = (error: ErrorTransactionData) => {
    sendMessage('error-transaction', error);
  };

  /**
   * Pago no liquidado: ni éxito ni rechazo. El comercio debe retener el pedido
   * y esperar el webhook que lo resuelva.
   */
  const onPendingTransaction = (data: PendingTransactionData) => {
    sendMessage('pending-transaction', data);
  };

  const sendMessage = (status: MessageStatus, data: Record<string, any>) => {
    const target = window.top ?? window.parent;
    if (typeof target?.postMessage === 'undefined') {
      throw new Error('window.top.postMessage is not defined');
    }
    target.postMessage(
      {
        status,
        data,
        origin: DTF_ORIGIN,
      },
      targetOrigin,
    );
  };

  const sendHeight = (height = document.body.scrollHeight) => {
    sendMessage('resize', { height });
  };

  const sendClose = () => {
    sendMessage('close', {});
  };

  return {
    pingParent,
    onSuccessTransaction,
    onErrorTransaction,
    onPendingTransaction,
    sendHeight,
    sendClose,
  };
}
