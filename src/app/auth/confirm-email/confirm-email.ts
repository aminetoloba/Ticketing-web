import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { apiErrorMessage } from '../../core/api-error';
import { AuthService } from '../../core/auth-service';

@Component({
  selector: 'app-confirm-email',
  imports: [RouterLink],
  template: `
    <main class="auth">
      <h1>Confirmation de l'e-mail</h1>
      @if (error(); as message) {
        <p class="error" role="alert">{{ message }}</p>
        <p>Essayez de vous connecter : vous pourrez demander un nouveau lien.</p>
      } @else if (done()) {
        <p role="status">Votre adresse est confirmée.</p>
      } @else {
        <p>Vérification en cours…</p>
      }
      <a routerLink="/login">Se connecter</a>
    </main>
  `,
  styleUrl: '../auth-form.scss',
})
export class ConfirmEmail {
  protected readonly done = signal(false);
  protected readonly error = signal<string | null>(null);

  constructor() {
    const params = inject(ActivatedRoute).snapshot.queryParamMap;

    inject(AuthService)
      .confirmEmail(params.get('userId') ?? '', params.get('token') ?? '')
      .subscribe({
        next: () => this.done.set(true),
        error: (error: unknown) => this.error.set(apiErrorMessage(error)),
      });
  }
}