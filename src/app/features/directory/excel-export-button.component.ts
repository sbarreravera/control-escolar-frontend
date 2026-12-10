import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-excel-export-button',
  standalone: true,
  template: `
    <button type="button" class="btn btn-success excel-icon"
      [disabled]="disabled() || exporting()"
      [attr.title]="exporting() ? 'Exportando a Excel...' : 'Exportar a Excel (.xlsx)'"
      [attr.aria-label]="exporting() ? 'Exportando a Excel' : 'Exportar a Excel'"
      [attr.aria-busy]="exporting()" (click)="download.emit()">
      @if (exporting()) {
        <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
      } @else {
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
          stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
          <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/>
          <path d="M13 2v7h7M8 11l4 6m0-6-4 6M15 13h2m-2 3h2"/>
        </svg>
      }
    </button>
  `,
  styles: [`
    .excel-icon { display:inline-flex; width:2.75rem; min-height:2.5rem; align-items:center; justify-content:center; color:#fff; }
    .excel-icon:hover,.excel-icon:focus-visible { color:#fff; }
  `]
})
export class ExcelExportButtonComponent {
  readonly exporting=input(false);
  readonly disabled=input(false);
  readonly download=output<void>();
}
