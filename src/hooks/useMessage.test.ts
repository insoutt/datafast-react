// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useMessage } from './useMessage.js';
import { DTF_ORIGIN } from '../utils/constants.js';

describe('useMessage', () => {
  let postMessage: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    // window.top === window en jsdom, así que el spy intercepta el envío real.
    postMessage = vi
      .spyOn(window, 'postMessage')
      .mockImplementation(() => undefined);
  });

  afterEach(() => {
    postMessage.mockRestore();
  });

  it('posts the settled payment as success-transaction', () => {
    const data = {
      id: 'b1f0c2de-0000-4000-8000-000000000001',
      message: 'Pago aprobado',
    };

    useMessage().onSuccessTransaction(data);

    expect(postMessage).toHaveBeenCalledWith(
      { status: 'success-transaction', data, origin: DTF_ORIGIN },
      '*',
    );
  });

  it('posts an unsettled payment as pending-transaction', () => {
    const data = {
      id: 'b1f0c2de-0000-4000-8000-000000000002',
      status: 'in_review' as const,
      message: 'Tu pago está en revisión.',
    };

    useMessage().onPendingTransaction(data);

    expect(postMessage).toHaveBeenCalledWith(
      { status: 'pending-transaction', data, origin: DTF_ORIGIN },
      '*',
    );
  });

  it('posts a real decline as error-transaction', () => {
    const error = {
      id: 'b1f0c2de-0000-4000-8000-000000000003',
      code: '800.100.100',
      message: 'Tarjeta rechazada',
    };

    useMessage().onErrorTransaction(error);

    expect(postMessage).toHaveBeenCalledWith(
      { status: 'error-transaction', data: error, origin: DTF_ORIGIN },
      '*',
    );
  });

  it('uses the provided targetOrigin instead of the wildcard', () => {
    const data = {
      id: 'tx_1',
      status: 'unresolved' as const,
      message: 'No pudimos confirmar el pago.',
    };

    useMessage({
      targetOrigin: 'https://merchant.example',
    }).onPendingTransaction(data);

    expect(postMessage).toHaveBeenCalledWith(
      { status: 'pending-transaction', data, origin: DTF_ORIGIN },
      'https://merchant.example',
    );
  });

  it('applies targetOrigin to every message, not only transactions', () => {
    const { sendHeight, sendClose, pingParent } = useMessage({
      targetOrigin: 'https://merchant.example',
    });

    sendHeight(420);
    sendClose();
    pingParent();

    expect(postMessage).toHaveBeenNthCalledWith(
      1,
      { status: 'resize', data: { height: 420 }, origin: DTF_ORIGIN },
      'https://merchant.example',
    );
    expect(postMessage).toHaveBeenNthCalledWith(
      2,
      { status: 'close', data: {}, origin: DTF_ORIGIN },
      'https://merchant.example',
    );
    expect(postMessage).toHaveBeenNthCalledWith(
      3,
      {
        status: 'ping',
        data: { status: 'success', message: 'pong' },
        origin: DTF_ORIGIN,
      },
      'https://merchant.example',
    );
  });

  it('defaults sendHeight to the document height', () => {
    Object.defineProperty(document.body, 'scrollHeight', {
      configurable: true,
      value: 812,
    });

    useMessage().sendHeight();

    expect(postMessage).toHaveBeenCalledWith(
      { status: 'resize', data: { height: 812 }, origin: DTF_ORIGIN },
      '*',
    );
  });
});
