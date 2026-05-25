import { Pipe, PipeTransform } from '@angular/core';
import { SettingsService } from '../../core/services/settings.service';

@Pipe({ name: 'sigiCurrency', standalone: true, pure: false })
export class CurrencyFormatPipe implements PipeTransform {
  constructor(private settings: SettingsService) {}

  transform(value: number | null | undefined): string {
    if (value == null) return '—';
    return this.settings.formatCurrency(value);
  }
}
