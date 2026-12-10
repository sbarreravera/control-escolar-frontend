import { FeedbackService } from '../../../core/ui/feedback.service';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  inject,
  signal
} from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import {
  ActivatedRoute,
  Router,
  RouterLink
} from '@angular/router';
import { IconDirective } from '@coreui/icons-angular';
import {
  ButtonDirective,
  CardBodyComponent,
  CardComponent,
  FormControlDirective,
  FormDirective,
  InputGroupComponent,
  InputGroupTextDirective
} from '@coreui/angular';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    CardComponent,
    CardBodyComponent,
    FormDirective,
    InputGroupComponent,
    InputGroupTextDirective,
    IconDirective,
    FormControlDirective,
    ButtonDirective
  ]
})
export class LoginComponent {
  private readonly feedback=inject(FeedbackService);
  private reportError(message:string | null):void {
    this.errorMessage.set(message);
    if(message) this.feedback.notify('error',message);
  }


  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly showPassword = signal(false);
  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly loginForm = this.formBuilder.nonNullable.group({
    email: [
      '',
      [
        Validators.required,
        Validators.email
      ]
    ],
    password: [
      '',
      Validators.required
    ]
  });

  submit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.reportError('Ingresa un correo válido y tu contraseña.');
      return;
    }

    this.submitting.set(true);
    this.reportError(null);

    const { email, password } =
      this.loginForm.getRawValue();

    this.authService
      .login(email, password)
      .pipe(
        finalize(() => this.submitting.set(false))
      )
      .subscribe({
        next: () => {
          const returnUrl =
            this.route.snapshot.queryParamMap
              .get('returnUrl');

          void this.router.navigateByUrl(
            returnUrl?.startsWith('/')
              ? returnUrl
              : this.authService.defaultRoute()
          );
        },
        error: (error: HttpErrorResponse) => {
          if (error.status === 401) {
            this.reportError(
              'El correo o la contraseña son incorrectos.'
            );
            return;
          }

          if (error.status === 0) {
            this.reportError(
              'No fue posible conectarse con el servidor.'
            );
            return;
          }

          this.reportError(
            'No fue posible iniciar sesión. Inténtalo nuevamente.'
          );
        }
      });
  }
}