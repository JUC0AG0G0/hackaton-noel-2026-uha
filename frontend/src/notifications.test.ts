import { afterEach, describe, expect, it, vi } from 'vitest';
import { changements, notificationsDisponibles, notifierNavigateur } from './notifications';
import { unMoi } from './test/donnees';

describe('notifications', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('repère les nouveaux membres, le tirage et l’énigme de l’ouverture', () => {
    const avant = unMoi({ destinataire: null, enigmeAResoudre: null });
    const apres = unMoi({
      autres: [...avant.autres, { id: 'm4', prenom: 'Dan' }],
      famille: { ...avant.famille, statut: 'tiree' },
      destinataire: { prenom: 'Bob', interets: [] },
      enigmeAResoudre: { ...unMoi().enigmeAResoudre!, resolue: false },
    });
    expect(changements(avant, apres)).toEqual([
      '🎉 Dan a rejoint le groupe',
      '🎲 Le tirage a eu lieu : tu es le père Noël de Bob !',
      '🧩 C’est l’heure ! Résous l’énigme de ton père Noël pour ouvrir ton cadeau.',
    ]);
    expect(changements(apres, apres)).toEqual([]);

  });

  it('envoie une notification du navigateur seulement si elle est autorisée', () => {
    expect(notificationsDisponibles()).toBe(false);
    notifierNavigateur(['x']);
    const Notif = vi.fn();
    Object.assign(Notif, { permission: 'granted' });
    vi.stubGlobal('Notification', Notif);
    expect(notificationsDisponibles()).toBe(true);
    notifierNavigateur([]);
    expect(Notif).not.toHaveBeenCalled();
    notifierNavigateur(['a', 'b']);
    expect(Notif).toHaveBeenCalledWith('Lutin Codé', { body: 'a\nb', tag: 'lutin-code' });
    Notif.mockImplementation(() => {
      throw new Error('service worker requis');
    });
    expect(() => notifierNavigateur(['a'])).not.toThrow();
    Object.assign(Notif, { permission: 'denied' });
    Notif.mockClear();
    notifierNavigateur(['a']);
    expect(Notif).not.toHaveBeenCalled();
  });
});
