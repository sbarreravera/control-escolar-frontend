import { Component, input } from '@angular/core';
@Component({
  selector:'app-action-icon',
  standalone:true,
  template:`
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
       stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
      @switch (name()) {
        @case ('edit') { <path d="m16 3 5 5M4 20l4-1L21 6l-4-4L4 15z"/> }
        @case ('delete') { <path d="M3 6h18M8 6V3h8v3m3 0-1 15H6L5 6m5 4v7m4-7v7"/> }
        @case ('unlink') { <path d="m10 13 4-4M7 17l-2 2a4 4 0 0 1-6-6l3-3M17 7l2-2a4 4 0 0 1 6 6l-3 3M3 3l18 18" transform="translate(1 0) scale(.92)"/> }
        @case ('restore') { <path d="M3 11a9 9 0 1 1 2 7M3 4v7h7M12 7v5l3 2"/> }
        @case ('eye') { <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/> }
        @case ('eye-off') { <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M6 6a15 15 0 0 0-4 6s3.5 7 10 7c2 0 3.7-.7 5.2-1.7M10 5.2c.7-.1 1.3-.2 2-.2 6.5 0 10 7 10 7a14 14 0 0 1-2 2.8"/> }
        @case ('view') { <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/> }
        @case ('copy') { <rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/> }
        @case ('key') { <circle cx="8" cy="15" r="5"/><path d="m12 11 9-9m-4 4 3 3m-6 0 3 3"/> }
        @case ('check') { <path d="m5 12 4 4L19 6"/> }
        @case ('close') { <path d="m6 6 12 12M18 6 6 18"/> }
        @default { <path d="M12 3v18M3 12h18"/> }
      }
    </svg>
  `,
  styles:[`:host{display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;}`]
})
export class ActionIconComponent { readonly name=input.required<string>(); }
