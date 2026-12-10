import { FeedbackService } from '../../../core/ui/feedback.service';
import { PasswordEyeComponent } from '../../../core/ui/password-eye.component';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-staff-password-recovery',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, PasswordEyeComponent],
  template: `
    <main class="min-vh-100 d-flex align-items-center justify-content-center p-3 bg-body-tertiary">
      <section class="card shadow-sm w-100" style="max-width: 480px; border-radius: 20px">
        <div class="card-body p-4 p-md-5">
          <p class="small text-primary fw-bold mb-2">CONTROL ESCOLAR | ISAMAR</p>
          <h1 class="h4 mb-3">{{ isReset ? 'Crea una nueva contraseña' : 'Recupera tu contraseña' }}</h1>
          @if (success()) {
            <div class="alert alert-success" role="status">{{ success() }}</div>
          } @else if (isReset) {
            <form [formGroup]="resetForm" (ngSubmit)="complete()" novalidate>
              <p class="text-body-secondary">Introduce y confirma tu nueva contraseña.</p>
              <label class="form-label" for="newPassword">Nueva contraseña</label>
              <div class="input-group mb-3">
                <div class="password-field"><input #pwd1 id="newPassword" class="form-control" [type]="show() ? 'text' : 'password'"
                  formControlName="password" autocomplete="new-password"/><app-password-eye [field]="pwd1" [shown]="show()" (toggled)="show.set($event)"/></div>
                
              </div>
              <label class="form-label" for="confirmPassword">Confirmar contraseña</label>
              <div class="password-field"><input #pwd2 id="confirmPassword" class="form-control mb-2" [type]="show() ? 'text' : 'password'"
                formControlName="confirmation" autocomplete="new-password"/><app-password-eye [field]="pwd2" [shown]="show()" (toggled)="show.set($event)"/></div>
              <p class="small text-body-secondary">Mínimo 8 caracteres; máximo 72 bytes.</p>
              <button class="btn btn-primary w-100" type="submit" [disabled]="busy()">
                {{ busy() ? 'Guardando...' : 'Guardar contraseña' }}
              </button>
              <a routerLink="/recover-password" class="d-block mt-3">Solicitar un nuevo enlace</a>
            </form>
          } @else {
            <form [formGroup]="requestForm" (ngSubmit)="request()" novalidate>
              <p class="text-body-secondary">Ingresa el correo registrado de tu cuenta de personal escolar.</p>
              <label class="form-label" for="recoveryEmail">Correo electrónico</label>
              <input id="recoveryEmail" type="email" autocomplete="email" class="form-control mb-3" formControlName="email"/>
              <button class="btn btn-primary w-100" type="submit" [disabled]="busy()">
                {{ busy() ? 'Enviando...' : 'Enviar enlace de recuperación' }}
              </button>
            </form>
          }
          @if (error()) { <div class="alert alert-danger mt-3" role="alert">{{ error() }}</div> }
          <a routerLink="/login" class="d-block text-center mt-4">Volver al inicio de sesión</a>
        </div>
      </section>
    </main>
  `
})
export class StaffPasswordRecoveryComponent {
  private readonly feedback=inject(FeedbackService);
  private reportError(message:string):void {
    this.error.set(message);
    if(message) this.feedback.notify('error',message);
  }
  private reportSuccess(message:string):void {
    this.success.set(message);
    if(message) this.feedback.notify('success',message);
  }

  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  readonly token = this.route.snapshot.queryParamMap.get('token') ?? '';
  readonly isReset = this.route.snapshot.routeConfig?.path === 'reset-password';
  readonly busy = signal(false);
  readonly show = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly requestForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]]
  });
  readonly resetForm = this.fb.nonNullable.group({
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmation: ['', Validators.required]
  });

  request(): void {
    if (this.busy()) return;
    this.reportError('');
    if (this.requestForm.invalid) {
      this.reportError('Ingresa un correo electrónico válido.');
      return;
    }
    this.busy.set(true);
    this.auth.requestPasswordReset(this.requestForm.controls.email.value)
      .pipe(finalize(() => this.busy.set(false))).subscribe({
        next: () => this.reportSuccess('Si existe una cuenta activa con ese correo, recibirás un enlace. Revisa también el correo no deseado.'),
        error: () => this.reportError('No fue posible procesar la solicitud. Intenta nuevamente.')
      });
  }

  complete(): void {
    if (this.busy()) return;
    this.reportError('');
    const {password, confirmation} = this.resetForm.getRawValue();
    if (!/^[A-Za-z0-9_-]{43}$/.test(this.token)) {
      this.reportError('El enlace no es válido. Solicita uno nuevo.');
      return;
    }
    if (this.resetForm.invalid || !password.trim() || new TextEncoder().encode(password).length > 72) {
      this.reportError('La contraseña debe tener al menos 8 caracteres y máximo 72 bytes.');
      return;
    }
    if (password !== confirmation) {
      this.reportError('Las contraseñas no coinciden.');
      return;
    }
    this.busy.set(true);
    this.auth.completePasswordReset(this.token,password).pipe(finalize(() => this.busy.set(false)))
      .subscribe({
        next: () => {
          this.resetForm.reset();
          this.show.set(false);
          this.reportSuccess('Contraseña actualizada. Ya puedes iniciar sesión con tu nueva contraseña.');
        },
        error: err => this.reportError(err.status === 400 ? 'El enlace no es válido o venció. Solicita uno nuevo.' : 'No fue posible cambiar la contraseña. Intenta nuevamente.')
      });
  }
}
