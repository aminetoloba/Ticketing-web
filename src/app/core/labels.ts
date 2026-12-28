import { EventStatus, Role } from './models';

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  Draft: 'Brouillon',
  Published: 'Publié',
  Postponed: 'Reporté',
  Cancelled: 'Annulé',
  Completed: 'Terminé',
};

export const ROLE_LABELS: Record<Role, string> = {
  User: 'Utilisateur',
  Staff: 'Staff',
  Admin: 'Administrateur',
  SuperAdmin: 'Super administrateur',
};