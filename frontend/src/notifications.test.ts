import { afterEach, describe, expect, it, vi } from 'vitest';
import { changements, notificationsDisponibles, notifierNavigateur } from './notifications';
import { unMoi } from './test/donnees';

describe('notifications', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('repère les nouveaux membres, le tirage et la révélation', () => {
    const avant = unMoi({ destinataire: null });
    const apres = unMoi({
      autres: [...avant.autres, { id: 'm4', prenom: 'Dan' }],
      famille: { ...avant.famille, statut: 'tiree' },
      destinataire: { verrouille: false, prenom: 'Bob', interets: [] },
    });
    expect(changements(avant, apres)).toEqual([
      '🎉 Dan a rejoint la famille',
      '🎲 Le tirage a eu lieu ! L’énigme de ton père Noël t’attend.',
      '🎁 Ton énigme a été résolue : tu es le père Noël de Bob !',
    ]);
    expect(changements(apres, apres)).toEqual([]);
    expect(changements(unMoi({ destinataire: { verrouille: true } }), unMoi({ destinataire: { verrouille: true } }))).toEqual([]);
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
    expect(Notif).toHaveBeenCalledWith('Super Secret Santa', { body: 'a\nb', tag: 'super-secret-santa' });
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
