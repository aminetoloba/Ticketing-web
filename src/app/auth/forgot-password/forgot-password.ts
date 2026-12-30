import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { apiErrorMessage } from '../../core/api-error';
import { AuthService } from '../../core/auth-service';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink],
  styleUrl: '../auth-form.scss',
  template: `
    <main class="auth">
      <h1>Mot de passe oublié</h1>

      @if (sent()) {
        <p role="status">
          Si un compte existe pour cette adresse, un lien de réinitialisation vient d’être envoyé.
        </p>
      } @else {
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <label>
            Email
            <input type="email" formControlName="email" autocomplete="email" />
          </label>
          @if (form.controls.email.touched && form.controls.email.invalid) {
            <p class="field-error">Saisissez une adresse email valide.</p>
          }
          @if (error(); as message) {
            <p class="error" role="alert">{{ message }}</p>
          }
          <button type="submit" [disabled]="submitting()">
            {{ submitting() ? 'Envoi…' : 'Recevoir le lien' }}
          </button>
        </form>
      }

      <p class="alt"><a routerLink="/login">Retour à la connexion</a></p>
    </main>
  `,
})
export class ForgotPassword {
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  protected readonly form = new FormGroup({
    email: new FormControl(this.route.snapshot.queryParamMap.get('email') ?? '', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
  });

  protected readonly submitting = signal(false);
  protected readonly sent = signal(false);
  protected readonly error = signal<string | null>(null);

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.error.set(null);

    this.auth.forgotPassword(this.form.controls.email.value).subscribe({
      next: () => this.sent.set(true),
      error: (error: unknown) => {
        this.error.set(apiErrorMessage(error));
        this.submitting.set(false);
      },
    });
  }
}