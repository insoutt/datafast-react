import type { WpwlOptions } from '../types/wpwl.js';
import { BASE_URL_PROD, BASE_URL_TEST } from './constants.js';
import type { DatafastTheme, DatafastThemeColors } from './types.js';

export const getScriptUrl = (
  isTest: boolean,
  checkoutId: string,
  action?: 'registration' | 'checkout',
) => {
  const baseUrl = isTest ? BASE_URL_TEST : BASE_URL_PROD;
  return `${baseUrl}/v1/paymentWidgets.js?checkoutId=${checkoutId}${action === 'registration' ? `/registration` : ''}`;
};

const THEME_TOKENS: Record<keyof DatafastThemeColors, string> = {
  background: 'background',
  text: 'text',
  mutedText: 'muted-text',
  border: 'border',
  buttonBackground: 'button-bg',
  buttonText: 'button-text',
  registrationButtonBackground: 'registration-button-bg',
  registrationButtonText: 'registration-button-text',
  fieldBackground: 'field-bg',
  fieldText: 'field-text',
};

/**
 * Maps a `theme` prop to the CSS custom properties consumed by styles.css.
 * Light colors become `--dtf-l-*`, dark overrides become `--dtf-d-*`; the
 * stylesheet resolves them per `prefers-color-scheme`.
 */
export const buildThemeVars = (
  theme?: DatafastTheme,
): Record<string, string> => {
  const vars: Record<string, string> = {};
  if (!theme) return vars;

  const assign = (mode: 'l' | 'd', colors: DatafastThemeColors) => {
    (Object.keys(THEME_TOKENS) as (keyof DatafastThemeColors)[]).forEach(
      (key) => {
        const value = colors[key];
        if (value) {
          vars[`--dtf-${mode}-${THEME_TOKENS[key]}`] = value;
        }
      },
    );
  };

  assign('l', theme);
  if (theme.dark) {
    assign('d', theme.dark);
  }
  return vars;
};

/**
 * The card-number and CVV fields render inside cross-origin iframes, so CSS
 * variables cannot reach them. Their placeholders can only be styled through
 * the widget's `iframeStyles` option.
 */
export const buildIframeStyles = (
  theme?: DatafastTheme,
): NonNullable<WpwlOptions['iframeStyles']> => {
  const styles: NonNullable<WpwlOptions['iframeStyles']> = {};
  const placeholderColor = theme?.mutedText;
  if (placeholderColor) {
    styles['card-number-placeholder'] = { color: placeholderColor };
    styles['cvv-placeholder'] = { color: placeholderColor };
  }
  return styles;
};

export const getInnerText = (className: string): string | null => {
  const element = document.querySelector(className);
  if (element) {
    return (element as HTMLElement).innerText;
  }
  return null;
};
