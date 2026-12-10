import { Component, computed, input, output, signal } from '@angular/core';
import { ActionIconComponent } from './action-icon.component';

@Component({
  selector:'app-password-eye',standalone:true,imports:[ActionIconComponent],
  template:`
    <button type="button" class="password-eye-control"
      [attr.aria-label]="visible()?'Ocultar contraseña':'Mostrar contraseña'"
      [attr.title]="visible()?'Ocultar contraseña':'Mostrar contraseña'"
      [attr.aria-pressed]="visible()" [attr.aria-controls]="field().id || null"
      [disabled]="field().disabled" (click)="toggle()">
      <app-action-icon [name]="visible()?'eye-off':'eye'"/>
    </button>
  `,
  styles:[`:host{position:absolute;inset-inline-end:0.2rem;top:0;bottom:0;display:flex;align-items:center;z-index:3;}
    button{border:0;background:transparent;color:var(--cui-secondary-color,#56616f);display:grid;place-items:center;width:2.5rem;height:2.5rem;border-radius:.35rem;}
    button:focus-visible{outline:2px solid var(--cui-primary,#5856d6);outline-offset:-3px;}`]
})
export class PasswordEyeComponent {
  readonly field=input.required<HTMLInputElement>();
  readonly shown=input<boolean | undefined>(undefined);
  readonly toggled=output<boolean>();
  private readonly localVisible=signal(false);
  readonly visible=computed(()=>this.shown() ?? this.localVisible());
  toggle():void {
    const field=this.field();
    const next=!this.visible();
    if(this.shown()===undefined) {
      field.type=next?'text':'password';
      this.localVisible.set(next);
    }
    this.toggled.emit(next);
  }
}
