import type { Moi } from './api';

/** Intervalle de mise à jour automatique de l'espace. */
export const INTERVALLE_SUIVI_MS = 8000;

/** Ce qui a changé entre deux visites de l'espace, en messages lisibles. */
export function changements(avant: Moi, apres: Moi): string[] {
  const messages: string[] = [];
  const connus = new Set(avant.autres.map((a) => a.id));
  for (const nouveau of apres.autres.filter((a) => !connus.has(a.id))) {
    messages.push(`🎉 ${nouveau.prenom} a rejoint la famille`);
  }
  if (avant.famille.statut === 'inscriptions' && apres.famille.statut === 'tiree') {
    messages.push('🎲 Le tirage a eu lieu ! L’énigme de ton père Noël t’attend.');
  }
  const etaitVerrouille = !avant.destinataire || avant.destinataire.verrouille;
  if (etaitVerrouille && apres.destinataire && !apres.destinataire.verrouille) {
    messages.push(`🎁 Ton énigme a été résolue : tu es le père Noël de ${apres.destinataire.prenom} !`);
  }
  return messages;
}

export function notificationsDisponibles(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

/** Notification du navigateur (si autorisée), utile quand l'onglet est en arrière-plan. */
export function notifierNavigateur(messages: string[]): void {
  if (!notificationsDisponibles() || Notification.permission !== 'granted' || messages.length === 0) return;
  try {
    new Notification('Super Secret Santa', { body: messages.join('\n'), tag: 'super-secret-santa' });
  } catch {
    // certains navigateurs mobiles exigent un service worker : la notification dans la page suffit
  }
}
