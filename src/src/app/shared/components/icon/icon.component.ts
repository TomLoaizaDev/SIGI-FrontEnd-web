import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

const ICONS: Record<string, string> = {
  home:        'M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1V9.5z',
  package:     'M16 16V8.5L9 5 M3 7v10l9 5 9-5V7l-9-5-9 5zm9 5 9-5 m-9 5L3 7 m9 5v10',
  cart:        'M3 3h2l.4 2M7 13h10l3-8H5.4L7 13zm0 0L5.4 5M7 13l-2.3 4.5A1 1 0 0 0 5.6 19H19 M9 22a1 1 0 100-2 1 1 0 000 2zm9 0a1 1 0 100-2 1 1 0 000 2z',
  receipt:     'M5 3h14v18l-2.5-2L14 21l-2-2-2 2-2.5-2L5 21V3z M9 7h6 M9 11h6 M9 15h4',
  search:      'M21 21l-4.3-4.3 M11 19a8 8 0 100-16 8 8 0 000 16z',
  plus:        'M12 5v14M5 12h14',
  minus:       'M5 12h14',
  check:       'M5 12l5 5L20 7',
  x:           'M18 6L6 18M6 6l12 12',
  alert:       'M12 9v4 M12 17h.01 M10.3 3.86l-8.8 15.32A2 2 0 0 0 3.18 22h17.64a2 2 0 0 0 1.71-2.82L13.71 3.86a2 2 0 0 0-3.42 0z',
  info:        'M12 16v-4 M12 8h.01 M12 22a10 10 0 100-20 10 10 0 000 20z',
  trending:    'M22 7l-9 9-4-4-7 7 M16 7h6v6',
  trendingDown:'M22 17l-9-9-4 4-7-7 M16 17h6v-6',
  users:       'M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M8.5 11a4 4 0 100-8 4 4 0 000 8z M22 21v-2a4 4 0 0 0-3-3.87 M17 3.13a4 4 0 010 7.75',
  user:        'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 11a4 4 0 100-8 4 4 0 000 8z',
  tag:         'M20.59 13.41L13 21l-9-9 7.59-7.59A2 2 0 0 1 13 4h7v7a2 2 0 0 1-.41 1.41z M7 7h.01',
  chart:       'M3 3v18h18 M7 14l4-4 4 4 5-5',
  file:        'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M9 13h6 M9 17h6',
  download:    'M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4 M7 10l5 5 5-5 M12 15V3',
  upload:      'M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4 M17 8l-5-5-5 5 M12 3v12',
  filter:      'M22 3H2l8 9.46V19l4 2v-8.54L22 3z',
  bell:        'M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9 M13.73 21a2 2 0 0 1-3.46 0',
  sun:         'M12 1v2 M12 21v2 M4.22 4.22l1.42 1.42 M18.36 18.36l1.42 1.42 M1 12h2 M21 12h2 M4.22 19.78l1.42-1.42 M18.36 5.64l1.42-1.42 M12 17a5 5 0 100-10 5 5 0 000 10z',
  moon:        'M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z',
  chevL:       'M15 18l-6-6 6-6',
  chevR:       'M9 18l6-6-6-6',
  chevD:       'M6 9l6 6 6-6',
  chevU:       'M18 15l-6-6-6 6',
  edit:        'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7 M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z',
  trash:       'M3 6h18 M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2 M10 11v6 M14 11v6',
  cal:         'M19 4H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2z M16 2v4 M8 2v4 M3 10h18',
  ext:         'M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6 M15 3h6v6 M10 14L21 3',
  eye:         'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z M12 15a3 3 0 100-6 3 3 0 000 6z',
  refresh:     'M23 4v6h-6 M1 20v-6h6 M3.51 9a9 9 0 0114.85-3.36L23 10 M1 14l4.64 4.36A9 9 0 0020.49 15',
  more:        'M12 13a1 1 0 100-2 1 1 0 000 2zm0-7a1 1 0 100-2 1 1 0 000 2zm0 14a1 1 0 100-2 1 1 0 000 2z',
  arrow:       'M5 12h14 M12 5l7 7-7 7',
  box:         'M12 2 3 7v10l9 5 9-5V7l-9-5z M3 7l9 5 9-5 M12 12v10',
  key:         'M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4',
  shield:      'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  settings:    'M12 15a3 3 0 100-6 3 3 0 000 6z M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z',
};

@Component({
  selector: 'sigi-icon',
  standalone: true,
  imports: [CommonModule],
  template: `
    <svg [attr.width]="size" [attr.height]="size" viewBox="0 0 24 24" fill="none"
         stroke="currentColor" stroke-width="1.75" stroke-linecap="round"
         stroke-linejoin="round" aria-hidden="true">
      <path *ngFor="let p of paths" [attr.d]="p" />
    </svg>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IconComponent {
  @Input() name = '';
  @Input() size: number | string = 16;

  get paths(): string[] {
    const d = ICONS[this.name] ?? '';
    if (!d) return [];
    return d.split(/ (?=M)/).filter(Boolean);
  }
}
