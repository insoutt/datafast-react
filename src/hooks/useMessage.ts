import { useEffect } from 'react';
import type { Message, MessageStatus } from '../utils/types.js';
import { DTF_ORIGIN } from '../utils/constants.js';

export function useMessage() {
  const pingParent = () => {
    sendMessage('ping', {
      status: 'success',
      message: 'pong',
    });
  };

  const onSucessTransaction = (data: Record<string, any>) => {
    sendMessage('success-transaction', data);
  };

  const onErrorTransaction = (error: Record<string, any>) => {
    sendMessage('error-transaction', error);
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
      '*',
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
    onSucessTransaction,
    onErrorTransaction,
    sendHeight,
    sendClose,
  };
}
