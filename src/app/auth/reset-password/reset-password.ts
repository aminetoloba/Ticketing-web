import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { apiErrorMessage } from '../../core/api-error';
import { AuthService } from '../../core/auth-service';

@Component({
  selector: 'app-reset-password',
  imports: [ReactiveFormsModule, RouterLink],
  styleUrl: '../auth-form.scss',
  template: `
    <main class="auth">
      <h1>Nouveau mot de passe</h1>

      @if (done()) {
        <p role="status">Votre mot de passe a été modifié.</p>
        <p class="alt"><a routerLink="/login">Se connecter</a></p>
      } @else {
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="field">
            <label for="password">Nouveau mot de passe</label>
            <div class="password-field">
                <input id="password" [type]="showPassword() ? 'text' : 'password'"
                    formControlName="password" autocomplete="new-password" />
                <button type="button" class="eye" (click)="showPassword.set(!showPassword())"
                        [attr.aria-label]="showPassword() ? 'Masquer le mot de passe' : 'Afficher le mot de passe'">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
                    <circle cx="12" cy="12" r="3" />
                    @if (showPassword()) { <path d="M3 3l18 18" /> }
                </svg>
                </button>
            </div>
            </div>
            @if (form.controls.password.touched && form.controls.password.invalid) {
            <p class="field-error">
                8 caractères minimum, avec une majuscule, une minuscule et un chiffre.
            </p>
            }

            <div class="field">
            <label for="confirmPassword">Confirmer le mot de passe</label>
            <div class="password-field">
                <input id="confirmPassword" [type]="showConfirm() ? 'text' : 'password'"
                    formControlName="confirmPassword" autocomplete="new-password" />
                <button type="button" class="eye" (click)="showConfirm.set(!showConfirm())"
                        [attr.aria-label]="showConfirm() ? 'Masquer la confirmation' : 'Afficher la confirmation'">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
                    <circle cx="12" cy="12" r="3" />
                    @if (showConfirm()) { <path d="M3 3l18 18" /> }
                </svg>
                </button>
            </div>
            </div>
            @if (form.controls.confirmPassword.touched &&
                form.controls.confirmPassword.value !== form.controls.password.value) {
            <p class="field-error">Les deux mots de passe ne correspondent pas.</p>
            }

          @if (error(); as message) {
            <p class="error" role="alert">{{ message }}</p>
          }

          <button type="submit" [disabled]="submitting()">
            {{ submitting() ? 'Enregistrement…' : 'Enregistrer' }}
          </button>
        </form>
        <p class="alt"><a routerLink="/forgot-password">Demander un nouveau lien</a></p>
      }
    </main>
  `,
})
export class ResetPassword {
  private readonly auth = inject(AuthService);
  private readonly params = inject(ActivatedRoute).snapshot.queryParamMap;

  protected readonly form = new FormGroup({
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/)],
    }),
    confirmPassword: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  protected readonly showPassword = signal(false);
  protected readonly showConfirm = signal(false);
  protected readonly submitting = signal(false);
  protected readonly done = signal(false);
  protected readonly error = signal<string | null>(null);

  protected submit(): void {
    const { password, confirmPassword } = this.form.getRawValue();

    if (this.form.invalid || password !== confirmPassword) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.error.set(null);

    this.auth
      .resetPassword(this.params.get('userId') ?? '', this.params.get('token') ?? '', password)
      .subscribe({
        next: () => this.done.set(true),
        error: (error: unknown) => {
          this.error.set(apiErrorMessage(error));
          this.submitting.set(false);
        },
      });
  }
}