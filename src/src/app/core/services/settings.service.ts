import { Injectable, signal } from '@angular/core';

export interface CurrencyConfig {
  code:     string;
  name:     string;
  locale:   string;
  decimals: number;
  symbol:   string;
}

export const CURRENCIES: CurrencyConfig[] = [
  { code: 'COP', name: 'Peso colombiano',       locale: 'es-CO', decimals: 0, symbol: '$'  },
  { code: 'USD', name: 'Dólar estadounidense',   locale: 'en-US', decimals: 2, symbol: '$'  },
  { code: 'EUR', name: 'Euro',                   locale: 'es-ES', decimals: 2, symbol: '€'  },
  { code: 'MXN', name: 'Peso mexicano',          locale: 'es-MX', decimals: 2, symbol: '$'  },
  { code: 'BRL', name: 'Real brasileño',         locale: 'pt-BR', decimals: 2, symbol: 'R$' },
  { code: 'CLP', name: 'Peso chileno',           locale: 'es-CL', decimals: 0, symbol: '$'  },
  { code: 'PEN', name: 'Sol peruano',            locale: 'es-PE', decimals: 2, symbol: 'S/' },
  { code: 'ARS', name: 'Peso argentino',         locale: 'es-AR', decimals: 2, symbol: '$'  },
];

const CURRENCY_KEY = 'sigi_currency';
const THEME_KEY    = 'sigi_theme';

@Injectable({ providedIn: 'root' })
export class SettingsService {

  currency = signal<CurrencyConfig>(this.loadCurrency());
  theme    = signal<'light' | 'dark'>(this.loadTheme());

  // ── Currency ──────────────────────────────────────────────────────────

  private loadCurrency(): CurrencyConfig {
    const code = localStorage.getItem(CURRENCY_KEY);
    return CURRENCIES.find(c => c.code === code) ?? CURRENCIES[0];
  }

  setCurrency(cfg: CurrencyConfig) {
    this.currency.set(cfg);
    localStorage.setItem(CURRENCY_KEY, cfg.code);
  }

  formatCurrency(value: number): string {
    const c = this.currency();
    try {
      return new Intl.NumberFormat(c.locale, {
        style:                 'currency',
        currency:              c.code,
        minimumFractionDigits: c.decimals,
        maximumFractionDigits: c.decimals,
      }).format(value);
    } catch {
      // Fallback if the browser doesn't support the locale/currency
      return `${c.symbol}${value.toFixed(c.decimals)}`;
    }
  }

  // ── Theme ─────────────────────────────────────────────────────────────

  private loadTheme(): 'light' | 'dark' {
    return (localStorage.getItem(THEME_KEY) as 'light' | 'dark') ?? 'light';
  }

  setTheme(t: 'light' | 'dark') {
    this.theme.set(t);
    document.documentElement.dataset['theme'] = t;
    localStorage.setItem(THEME_KEY, t);
  }

  /** Aplica el tema guardado al cargar la app (llamar en ShellComponent constructor). */
  applyStoredTheme() {
    document.documentElement.dataset['theme'] = this.theme();
  }
}
