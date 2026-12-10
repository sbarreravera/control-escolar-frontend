import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PasswordEyeComponent } from './password-eye.component';

@Component({standalone:true,imports:[PasswordEyeComponent],template:`
  <div class="password-field"><input #password type="password" id="test-password" value="original123"/>
    <app-password-eye [field]="password"/>
  </div>
`})
class HostComponent {}

describe('PasswordEyeComponent',()=>{
  it('shows and hides the existing password without submitting or changing its value',()=>{
    const fixture=TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const field:HTMLInputElement=fixture.nativeElement.querySelector('input');
    const button:HTMLButtonElement=fixture.nativeElement.querySelector('button');
    expect(field.type).toBe('password');
    expect(button.type).toBe('button');
    expect(button.getAttribute('aria-label')).toBe('Mostrar contraseña');
    button.click();
    fixture.detectChanges();
    expect(field.type).toBe('text');
    expect(field.value).toBe('original123');
    expect(button.getAttribute('aria-label')).toBe('Ocultar contraseña');
    button.click();
    fixture.detectChanges();
    expect(field.type).toBe('password');
    expect(field.value).toBe('original123');
  });
});
