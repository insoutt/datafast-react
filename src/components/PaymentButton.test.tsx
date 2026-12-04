// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import axios from 'axios';
import { PaymentButton } from './PaymentButton.js';
import { getScriptUrl } from '../utils/helpers.js';
import { DTF_ORIGIN } from '../utils/constants.js';

vi.mock('axios', () => ({
  default: { post: vi.fn() },
}));

vi.mock('../utils/helpers.js', async () => {
  const actual = await vi.importActual<typeof import('../utils/helpers.js')>(
    '../utils/helpers.js',
  );
  return { ...actual, getScriptUrl: vi.fn() };
});

const checkoutData = {
  customer: {
    givenName: 'Jane',
    surname: 'Doe',
    email: 'jane@example.com',
    phone: '555-0000',
    identificationDocId: '0102030405',
  },
  cart: {
    items: [
      {
        name: 'Plan Pro',
        description: 'Monthly subscription',
        val_base0: 0,
        val_baseimp: 10,
        val_iva: 1.2,
        quantity: 1,
      },
    ],
  },
};

describe('PaymentButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  afterEach(() => {
    cleanup();
  });

  it('posts checkout data and calls onSuccess', async () => {
    const onSuccess = vi.fn();
    const onError = vi.fn();
    const response = { data: { data: { id: 'checkout_123' } } };

    vi.mocked(axios.post).mockResolvedValueOnce(response as any);
    vi.mocked(getScriptUrl).mockReturnValueOnce(
      'https://example.com/paymentWidgets.js?checkoutId=checkout_123',
    );

    const { getByRole } = render(
      <PaymentButton
        url="https://api.example.com/checkout"
        checkoutUrl="https://sandbox.example.com/checkout"
        publicToken="public_test_token"
        checkoutData={checkoutData}
        onSuccess={onSuccess}
        onError={onError}
      />,
    );

    fireEvent.click(getByRole('button', { name: /pagar con tarjeta/i }));

    expect(axios.post).toHaveBeenCalledWith(
      'https://api.example.com/checkout',
      checkoutData,
      {
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: 'Bearer public_test_token',
        },
      },
    );

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith({
        checkoutId: 'checkout_123',
      });
    });
    expect(onError).not.toHaveBeenCalled();
  });

  it('shows a spinner while the request is pending', async () => {
    const onSuccess = vi.fn();
    const onError = vi.fn();
    let resolvePost: ((value: unknown) => void) | undefined;

    const pendingPromise = new Promise((resolve) => {
      resolvePost = resolve;
    });

    vi.mocked(axios.post).mockReturnValueOnce(pendingPromise as Promise<any>);

    const { container, getByRole } = render(
      <PaymentButton
        url="https://api.example.com/checkout"
        checkoutUrl="https://sandbox.example.com/checkout"
        publicToken="public_test_token"
        checkoutData={checkoutData}
        onSuccess={onSuccess}
        onError={onError}
      />,
    );

    fireEvent.click(getByRole('button', { name: /pagar con tarjeta/i }));

    expect(container.querySelector('svg.df-animate-spin')).not.toBeNull();

    resolvePost?.({ data: { data: { id: 'checkout_456' } } });

    await waitFor(() => {
      expect(container.querySelector('svg.df-animate-spin')).toBeNull();
    });
  });

  it('calls onError when the request fails', async () => {
    const onSuccess = vi.fn();
    const onError = vi.fn();
    const error = new Error('Network failure');

    vi.mocked(axios.post).mockRejectedValueOnce(error);

    const { getByRole } = render(
      <PaymentButton
        url="https://api.example.com/checkout"
        checkoutUrl="https://sandbox.example.com/checkout"
        publicToken="public_test_token"
        checkoutData={checkoutData}
        onSuccess={onSuccess}
        onError={onError}
      />,
    );

    fireEvent.click(getByRole('button', { name: /pagar con tarjeta/i }));

    await waitFor(() => {
      expect(onError).toHaveBeenCalledWith(error);
    });
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('uses the injected createCheckout instead of posting', async () => {
    const onSuccess = vi.fn();
    const onError = vi.fn();
    const createCheckout = vi.fn().mockResolvedValue({ checkoutId: 'inj_1' });

    const { getByRole } = render(
      <PaymentButton
        checkoutUrl="https://sandbox.example.com/checkout/:id"
        createCheckout={createCheckout}
        onSuccess={onSuccess}
        onError={onError}
      />,
    );

    fireEvent.click(getByRole('button', { name: /pagar con tarjeta/i }));

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith({ checkoutId: 'inj_1' });
    });
    expect(createCheckout).toHaveBeenCalledTimes(1);
    expect(axios.post).not.toHaveBeenCalled();
    expect(document.querySelector('iframe')?.getAttribute('src')).toBe(
      'https://sandbox.example.com/checkout/inj_1',
    );
    expect(onError).not.toHaveBeenCalled();
  });

  it('calls onError when the injected createCheckout rejects', async () => {
    const onSuccess = vi.fn();
    const onError = vi.fn();
    const error = new Error('Unauthorized');
    const createCheckout = vi.fn().mockRejectedValue(error);

    const { getByRole } = render(
      <PaymentButton
        checkoutUrl="https://sandbox.example.com/checkout/:id"
        createCheckout={createCheckout}
        onSuccess={onSuccess}
        onError={onError}
      />,
    );

    fireEvent.click(getByRole('button', { name: /pagar con tarjeta/i }));

    await waitFor(() => {
      expect(onError).toHaveBeenCalledWith(error);
    });
    expect(onSuccess).not.toHaveBeenCalled();
    expect(document.querySelector('iframe')).toBeNull();
  });

  it('shows the spinner while the injected createCheckout is pending', async () => {
    let resolveCheckout: ((value: { checkoutId: string }) => void) | undefined;
    const createCheckout = vi.fn(
      () =>
        new Promise<{ checkoutId: string }>((resolve) => {
          resolveCheckout = resolve;
        }),
    );

    const { container, getByRole } = render(
      <PaymentButton
        checkoutUrl="https://sandbox.example.com/checkout/:id"
        createCheckout={createCheckout}
        onSuccess={vi.fn()}
        onError={vi.fn()}
      />,
    );

    fireEvent.click(getByRole('button', { name: /pagar con tarjeta/i }));

    expect(container.querySelector('svg.df-animate-spin')).not.toBeNull();

    resolveCheckout?.({ checkoutId: 'inj_2' });

    await waitFor(() => {
      expect(container.querySelector('svg.df-animate-spin')).toBeNull();
    });
  });

  it('warns once in development when url/publicToken are used', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.mocked(axios.post)
      .mockResolvedValueOnce({ data: { data: { id: 'checkout_1' } } } as any)
      .mockResolvedValueOnce({ data: { data: { id: 'checkout_2' } } } as any);

    const { getByRole } = render(
      <PaymentButton
        url="https://api.example.com/checkout"
        checkoutUrl="https://sandbox.example.com/checkout/:id"
        publicToken="public_test_token"
        checkoutData={checkoutData}
        onSuccess={vi.fn()}
        onError={vi.fn()}
      />,
    );
    const button = getByRole('button', { name: /pagar con tarjeta/i });

    fireEvent.click(button);
    await waitFor(() => expect(axios.post).toHaveBeenCalledTimes(1));
    fireEvent.click(button);
    await waitFor(() => expect(axios.post).toHaveBeenCalledTimes(2));

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('createCheckout');
    expect(warn.mock.calls[0]?.[0]).toContain(
      'https://github.com/insoutt/datafast-react#crear-el-checkout-desde-tu-backend',
    );
    warn.mockRestore();
  });

  it('does not warn when createCheckout is injected', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const onSuccess = vi.fn();

    const { getByRole } = render(
      <PaymentButton
        checkoutUrl="https://sandbox.example.com/checkout/:id"
        createCheckout={() => Promise.resolve({ checkoutId: 'inj_3' })}
        onSuccess={onSuccess}
        onError={vi.fn()}
      />,
    );

    fireEvent.click(getByRole('button', { name: /pagar con tarjeta/i }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalled());

    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe('PaymentButton transaction messages', () => {
  const checkoutUrl = 'https://sandbox.example.com/checkout/:id';
  const origin = 'https://sandbox.example.com';

  const postMessage = (status: string, data: Record<string, any>) => {
    window.dispatchEvent(
      new MessageEvent('message', {
        origin,
        data: { status, data, origin: DTF_ORIGIN },
      }),
    );
  };

  const renderButton = (props: Record<string, any> = {}) =>
    render(
      <PaymentButton
        url="https://api.example.com/checkout"
        checkoutUrl={checkoutUrl}
        publicToken="public_test_token"
        checkoutData={checkoutData}
        onSuccess={vi.fn()}
        onError={vi.fn()}
        {...props}
      />,
    );

  beforeEach(() => {
    vi.clearAllMocks();
  });
  afterEach(() => {
    cleanup();
  });

  it('routes pending-transaction to onPendingTransaction', () => {
    const onPendingTransaction = vi.fn();
    const onErrorTransaction = vi.fn();
    renderButton({ onPendingTransaction, onErrorTransaction });

    const data = {
      id: 'b1f0c2de-0000-4000-8000-000000000001',
      status: 'in_review',
      message: 'Tu pago está en revisión.',
    };
    postMessage('pending-transaction', data);

    expect(onPendingTransaction).toHaveBeenCalledWith(data);
    expect(onErrorTransaction).not.toHaveBeenCalled();
  });

  it('does not report a pending transaction as an error', () => {
    const onErrorTransaction = vi.fn();
    const onSuccessTransaction = vi.fn();
    renderButton({ onErrorTransaction, onSuccessTransaction });

    postMessage('pending-transaction', {
      id: 'b1f0c2de-0000-4000-8000-000000000002',
      status: 'unresolved',
      message: 'No pudimos confirmar el pago.',
    });

    expect(onErrorTransaction).not.toHaveBeenCalled();
    expect(onSuccessTransaction).not.toHaveBeenCalled();
  });

  it('warns once when a pending message arrives without a handler', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    renderButton({ onErrorTransaction: vi.fn() });

    postMessage('pending-transaction', { id: 'x', status: 'in_review' });
    postMessage('pending-transaction', { id: 'x', status: 'in_review' });

    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('onPendingTransaction');
    warn.mockRestore();
  });

  it('delivers only the first terminal outcome', () => {
    const onErrorTransaction = vi.fn();
    const onSuccessTransaction = vi.fn();
    const onPendingTransaction = vi.fn();
    renderButton({
      onErrorTransaction,
      onSuccessTransaction,
      onPendingTransaction,
    });

    postMessage('error-transaction', { id: 'tx_1', code: '800.100.100' });
    postMessage('error-transaction', { id: 'tx_1', code: '800.100.100' });
    postMessage('success-transaction', { id: 'tx_1' });
    postMessage('pending-transaction', { id: 'tx_1', status: 'in_review' });

    expect(onErrorTransaction).toHaveBeenCalledTimes(1);
    expect(onSuccessTransaction).not.toHaveBeenCalled();
    expect(onPendingTransaction).not.toHaveBeenCalled();
  });

  it('does not consume the outcome guard when no handler is defined', () => {
    const onErrorTransaction = vi.fn();
    renderButton({ onErrorTransaction });

    // Sin onSuccessTransaction: el mensaje no se entrega y no debe agotar el
    // único resultado del checkout.
    postMessage('success-transaction', { id: 'tx_1' });
    postMessage('error-transaction', { id: 'tx_1', code: '800.100.100' });

    expect(onErrorTransaction).toHaveBeenCalledWith({
      id: 'tx_1',
      code: '800.100.100',
    });
  });

  it('delivers an outcome again after a new checkout is opened', async () => {
    const onErrorTransaction = vi.fn();

    vi.mocked(axios.post)
      .mockResolvedValueOnce({ data: { data: { id: 'checkout_1' } } } as any)
      .mockResolvedValueOnce({ data: { data: { id: 'checkout_2' } } } as any);

    const { getByRole } = renderButton({ onErrorTransaction });
    const button = getByRole('button', { name: /pagar con tarjeta/i });

    fireEvent.click(button);
    await waitFor(() => expect(axios.post).toHaveBeenCalledTimes(1));
    postMessage('error-transaction', { id: 'tx_1', code: '800.100.100' });
    expect(onErrorTransaction).toHaveBeenCalledTimes(1);

    fireEvent.click(button);
    await waitFor(() => expect(axios.post).toHaveBeenCalledTimes(2));
    postMessage('error-transaction', { id: 'tx_2', code: '800.100.100' });

    expect(onErrorTransaction).toHaveBeenCalledTimes(2);
    expect(onErrorTransaction).toHaveBeenLastCalledWith({
      id: 'tx_2',
      code: '800.100.100',
    });
  });

  it('delivers an outcome again after a second injected checkout', async () => {
    const onErrorTransaction = vi.fn();
    const createCheckout = vi
      .fn()
      .mockResolvedValueOnce({ checkoutId: 'inj_1' })
      .mockResolvedValueOnce({ checkoutId: 'inj_2' });
    const onSuccess = vi.fn();

    const { getByRole } = render(
      <PaymentButton
        checkoutUrl={checkoutUrl}
        createCheckout={createCheckout}
        onSuccess={onSuccess}
        onError={vi.fn()}
        onErrorTransaction={onErrorTransaction}
      />,
    );
    const button = getByRole('button', { name: /pagar con tarjeta/i });

    fireEvent.click(button);
    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    postMessage('error-transaction', { id: 'tx_1', code: '800.100.100' });
    expect(onErrorTransaction).toHaveBeenCalledTimes(1);

    fireEvent.click(button);
    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(2));
    postMessage('error-transaction', { id: 'tx_2', code: '800.100.100' });

    expect(createCheckout).toHaveBeenCalledTimes(2);
    expect(axios.post).not.toHaveBeenCalled();
    expect(onSuccess).toHaveBeenLastCalledWith({ checkoutId: 'inj_2' });
    expect(onErrorTransaction).toHaveBeenCalledTimes(2);
    expect(onErrorTransaction).toHaveBeenLastCalledWith({
      id: 'tx_2',
      code: '800.100.100',
    });
  });

  it('ignores an unknown status', () => {
    const onSuccessTransaction = vi.fn();
    const onErrorTransaction = vi.fn();
    const onPendingTransaction = vi.fn();
    renderButton({
      onSuccessTransaction,
      onErrorTransaction,
      onPendingTransaction,
    });

    postMessage('refunded-transaction', { id: 'tx_1' });

    expect(onSuccessTransaction).not.toHaveBeenCalled();
    expect(onErrorTransaction).not.toHaveBeenCalled();
    expect(onPendingTransaction).not.toHaveBeenCalled();
  });

  it('ignores messages that do not carry the datafast origin marker', () => {
    const onSuccessTransaction = vi.fn();
    renderButton({ onSuccessTransaction });

    window.dispatchEvent(
      new MessageEvent('message', {
        origin,
        data: {
          status: 'success-transaction',
          data: { id: 'tx_1' },
          origin: 'other-widget',
        },
      }),
    );

    expect(onSuccessTransaction).not.toHaveBeenCalled();
  });

  it('ignores messages from an unexpected origin', () => {
    const onPendingTransaction = vi.fn();
    renderButton({ onPendingTransaction });

    window.dispatchEvent(
      new MessageEvent('message', {
        origin: 'https://evil.example.com',
        data: {
          status: 'pending-transaction',
          data: { id: 'tx_1', status: 'in_review' },
          origin: DTF_ORIGIN,
        },
      }),
    );

    expect(onPendingTransaction).not.toHaveBeenCalled();
  });

  it('validates the origin when checkoutUrl is relative', () => {
    const onPendingTransaction = vi.fn();
    renderButton({ checkoutUrl: '/checkout/:id', onPendingTransaction });

    const data = { id: 'tx_1', status: 'in_review' };
    const dispatch = (messageOrigin: string) =>
      window.dispatchEvent(
        new MessageEvent('message', {
          origin: messageOrigin,
          data: { status: 'pending-transaction', data, origin: DTF_ORIGIN },
        }),
      );

    dispatch('https://evil.example.com');
    expect(onPendingTransaction).not.toHaveBeenCalled();

    dispatch(window.location.origin);
    expect(onPendingTransaction).toHaveBeenCalledWith(data);
  });
});
