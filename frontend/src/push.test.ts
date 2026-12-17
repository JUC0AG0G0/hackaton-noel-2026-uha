import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from './api';
import { activerPush, activerPushAuto, desactiverPush, etatPush, pushPossible, versOctets } from './push';

vi.mock('./api', async (original) => {
  const reel = await original<typeof import('./api')>();
  return { ...reel, api: { clePush: vi.fn(), abonnerPush: vi.fn(), desabonnerPush: vi.fn() } };
});
const m = vi.mocked(api);

function installerNavigateur(permission: NotificationPermission, abonnementExistant: unknown = null) {
  const abonnement = { endpoint: 'https://fcm.googleapis.com/x', toJSON: () => ({ endpoint: 'https://fcm.googleapis.com/x' }), unsubscribe: vi.fn() };
  const pushManager = { getSubscription: vi.fn().mockResolvedValue(abonnementExistant), subscribe: vi.fn().mockResolvedValue(abonnement) };
  Object.defineProperty(navigator, 'serviceWorker', { value: { register: vi.fn().mockResolvedValue({ pushManager }) }, configurable: true });
  vi.stubGlobal('PushManager', function PushManager() {});
  vi.stubGlobal('Notification', Object.assign(vi.fn(), { permission, requestPermission: vi.fn().mockResolvedValue(permission === 'default' ? 'granted' : permission) }));
  return { pushManager, abonnement };
}

describe('notifications web (push)', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(navigator, 'serviceWorker');
  });

  it('convertit la clé VAPID et détecte un navigateur incompatible', async () => {
    expect([...versOctets('AQID')]).toEqual([1, 2, 3]);
    expect([...versOctets('_-8')]).toEqual([255, 239]);
    expect(pushPossible()).toBe(false);
    expect(await etatPush()).toBe('indisponible');
    m.clePush.mockResolvedValue({ cle: 'AQID' });
    expect(await activerPush()).toBe('indisponible');
  });

  it('abonne l’appareil puis le désabonne', async () => {
    m.clePush.mockResolvedValue({ cle: 'AQID' });
    const { pushManager, abonnement } = installerNavigateur('default');
    expect(await etatPush()).toBe('desactive');
    expect(await activerPush()).toBe('active');
    expect(pushManager.subscribe).toHaveBeenCalledWith({ userVisibleOnly: true, applicationServerKey: expect.any(Uint8Array) });
    expect(m.abonnerPush).toHaveBeenCalledWith({ endpoint: 'https://fcm.googleapis.com/x' });
    pushManager.getSubscription.mockResolvedValue(abonnement);
    expect(await etatPush()).toBe('active');
    expect(await desactiverPush()).toBe('desactive');
    expect(m.desabonnerPush).toHaveBeenCalledWith('https://fcm.googleapis.com/x');
    expect(abonnement.unsubscribe).toHaveBeenCalled();
    pushManager.getSubscription.mockResolvedValue(null);
    expect(await desactiverPush()).toBe('desactive');
  });

  it('respecte un refus et un serveur sans clé', async () => {
    m.clePush.mockResolvedValue({ cle: 'AQID' });
    installerNavigateur('denied');
    expect(await etatPush()).toBe('refuse');
    expect(await activerPush()).toBe('refuse');
    m.clePush.mockResolvedValue({ cle: null });
    expect(await etatPush()).toBe('indisponible');
  });

  it('s’abonne tout seul à l’entrée dans un espace', async () => {
    expect(await activerPushAuto()).toBe('indisponible');
    m.clePush.mockResolvedValue({ cle: 'AQID' });
    installerNavigateur('default');
    expect(await activerPushAuto()).toBe('active');
    installerNavigateur('granted');
    expect(await activerPushAuto()).toBe('active');
    expect(m.abonnerPush).toHaveBeenCalledTimes(2);
    installerNavigateur('denied');
    expect(await activerPushAuto()).toBe('refuse');
  });

  it('attend le premier geste si le navigateur l’exige', async () => {
    m.clePush.mockResolvedValue({ cle: 'AQID' });
    const { pushManager } = installerNavigateur('default');
    const demande = vi.mocked(Notification.requestPermission);
    demande.mockRejectedValueOnce(new Error('geste requis')).mockResolvedValueOnce('granted');
    expect(await activerPushAuto()).toBe('desactive');
    window.dispatchEvent(new Event('pointerdown'));
    await vi.waitFor(() => expect(pushManager.subscribe).toHaveBeenCalled());
    window.dispatchEvent(new Event('keydown'));
    expect(demande).toHaveBeenCalledTimes(2);
    // Fenêtre fermée sans répondre : on ne redemande pas tout de suite
    demande.mockResolvedValueOnce('default');
    expect(await activerPushAuto()).toBe('desactive');
    window.dispatchEvent(new Event('keydown'));
    // Refusé dans la fenêtre : on n'insiste pas
    vi.mocked(Notification.requestPermission).mockImplementationOnce(async () => {
      Object.assign(Notification, { permission: 'denied' });
      return 'denied';
    });
    expect(await activerPushAuto()).toBe('refuse');
  });
});
