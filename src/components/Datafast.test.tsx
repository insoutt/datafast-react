// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { Datafast } from './Datafast.js';
import { getScriptUrl } from '../utils/helpers.js';

const baseProps = {
  checkoutId: 'SII3093309.uat01-vm-tx01',
  callbackUrl: 'https://example.com/callback',
};

describe('Datafast', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders header and form with callback action', () => {
    const { getByText, container } = render(
      <Datafast {...baseProps} description="Ingresa tu tarjeta" />,
    );

    expect(getByText('Información de pago')).toBeTruthy();
    expect(getByText('Ingresa tu tarjeta')).toBeTruthy();
    expect(getByText('Seguro')).toBeTruthy();

    const form = container.querySelector('form.paymentWidgets');
    expect(form).not.toBeNull();
    expect(form?.getAttribute('action')).toBe(baseProps.callbackUrl);
    expect(form?.getAttribute('data-brands')).toBe('VISA MASTER AMEX');
  });

  it('sets wpwlOptions and manages script tag lifecycle', () => {
    const { unmount } = render(
      <Datafast
        {...baseProps}
        config={{
          locale: 'en',
          showCVVHint: false,
          labels: { cardNumber: 'Card number' },
        }}
      />,
    );

    const options = (window as any).wpwlOptions;
    expect(options).toBeTruthy();
    expect(options.locale).toBe('en');
    expect(options.showCVVHint).toBe(false);
    expect(options.labels).toEqual({ cardNumber: 'Card number' });

    const script = document.querySelector(
      `script[src="${getScriptUrl(true, baseProps.checkoutId)}"]`,
    );
    expect(script).not.toBeNull();

    unmount();

    const removedScript = document.querySelector(
      `script[src="${getScriptUrl(true, baseProps.checkoutId)}"]`,
    );
    expect(removedScript).toBeNull();
  });

  it('renders iframe and amount summary when inline', () => {
    const { container, getByText } = render(
      <Datafast {...baseProps} type="inline" amount={12.5} />,
    );

    expect(container.querySelector('iframe#wp_iframe_response')).not.toBeNull();
    expect(getByText(/Total a pagar/)).toBeTruthy();
    expect(getByText(/\$\s*12\.50/)).toBeTruthy();
  });

  it('keeps the inline response iframe hidden until the payment flow shows it', () => {
    const { container } = render(<Datafast {...baseProps} type="inline" />);
    const iframe = container.querySelector(
      'iframe#wp_iframe_response',
    ) as HTMLIFrameElement;
    const iframeWrapper = iframe.parentElement;

    expect(iframeWrapper?.classList.contains('df-hidden')).toBe(true);

    iframe.setAttribute('src', 'https://example.com/callback?status=success');
    fireEvent.load(iframe);
    expect(iframeWrapper?.classList.contains('df-hidden')).toBe(true);

    act(() => {
      (window as any).wpwlOptions.onAfterSubmit();
    });

    expect(iframeWrapper?.classList.contains('df-block')).toBe(true);
  });
});
