import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ErreurApi, joursAvant, lienInvitation } from './api';
import { enregistrerJeton, lireJeton, oublierJeton } from './session';

function repondre(status: number, corps?: unknown) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: status < 400,
    status,
    json: corps === undefined ? () => Promise.reject(new Error('vide')) : () => Promise.resolve(corps),
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('client API', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it('envoie le jeton et le corps JSON', async () => {
    enregistrerJeton('abc');
    const fetchMock = repondre(200, { correct: true });
    await expect(api.repondre('sapin')).resolves.toEqual({ correct: true });
    expect(fetchMock).toHaveBeenCalledWith('/api/moi/reponse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer abc' },
      body: JSON.stringify({ reponse: 'sapin' }),
    });
  });

  it('appelle chaque route au bon endroit', async () => {
    const fetchMock = repondre(204);
    await api.creerFamille({ nom: 'n', evenement: 'e', dateEvenement: '2026-12-24', prenom: 'p' });
    await api.moi();
    await api.majPreferences({ refus: [], interets: [] });
    await api.majEnigme({ type: 'devinette', scenario: 's', question: 'q', solution: 'r' });
    await api.ajouterMembre('Bob');
    await api.retirerMembre('a/b');
    await api.etat();
    await expect(api.tirage()).resolves.toBeUndefined();
    await api.majContact(null);
    await api.clePush();
    await api.abonnerPush({ endpoint: 'e' });
    await api.desabonnerPush('e');
    await api.majSlack(null);
    await api.relancer();
    await api.cadeaux();
    await api.retirerCadeau();
    await api.ouvrirCadeau();
    await api.majOuverture(null);
    expect(fetchMock.mock.calls.map(([url, init]) => `${init.method} ${url}`)).toEqual([
      'POST /api/familles',
      'GET /api/moi',
      'PUT /api/moi/preferences',
      'PUT /api/moi/enigme',
      'POST /api/famille/membres',
      'DELETE /api/famille/membres/a%2Fb',
      'GET /api/famille/etat',
      'POST /api/famille/tirage',
      'PUT /api/moi/contact',
      'GET /api/push/cle',
      'POST /api/moi/push',
      'DELETE /api/moi/push',
      'PUT /api/famille/slack',
      'POST /api/famille/relance',
      'GET /api/moi/cadeaux',
      'DELETE /api/moi/cadeau',
      'POST /api/moi/cadeau/ouvrir',
      'PUT /api/famille/ouverture',
    ]);
    expect(fetchMock.mock.calls[1][1].headers).toEqual({});
  });

  it('envoie le cadeau en multipart et récupère le fichier offert', async () => {
    enregistrerJeton('abc');
    const fetchMock = repondre(204);
    const fichier = new File(['x'], 'chat.png', { type: 'image/png' });
    await api.deposerCadeau({ lien: 'https://x.fr', message: 'Coucou', fichier });
    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers).toEqual({ Authorization: 'Bearer abc' });
    expect(init.body).toBeInstanceOf(FormData);
    expect([...(init.body as FormData).keys()]).toEqual(['lien', 'message', 'fichier']);
    await api.deposerCadeau({});
    expect([...(fetchMock.mock.calls[1][1].body as FormData).keys()]).toEqual([]);
    const blob = new Blob(['img']);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, blob: () => Promise.resolve(blob) }));
    expect(await api.fichierCadeau()).toBe(blob);
  });

  it('transforme les erreurs du serveur en ErreurApi lisible', async () => {
    repondre(400, { message: 'Paramètres invalides', details: ['a', 'b'] });
    await expect(api.moi()).rejects.toMatchObject({ message: 'a · b', statut: 400 });
    repondre(409, { message: 'Le tirage a déjà eu lieu', details: [] });
    await expect(api.tirage()).rejects.toThrow('Le tirage a déjà eu lieu');
    repondre(502);
    const erreur = await api.etat().catch((e: unknown) => e);
    expect(erreur).toBeInstanceOf(ErreurApi);
    expect((erreur as ErreurApi).message).toBe('Le serveur ne répond pas');
  });

  it('construit le lien d’invitation et compte les jours', () => {
    expect(lienInvitation('xyz', 'https://noel.test')).toBe('https://noel.test/rejoindre/xyz');
    expect(lienInvitation('xyz')).toBe(`${window.location.origin}/rejoindre/xyz`);
    expect(joursAvant('2026-12-24', new Date(2026, 11, 17, 22))).toBe(7);
    expect(joursAvant('2026-12-24')).toEqual(expect.any(Number));
  });
});

describe('session', () => {
  afterEach(() => vi.restoreAllMocks());

  it('mémorise et oublie le jeton', () => {
    enregistrerJeton('j');
    expect(lireJeton()).toBe('j');
    oublierJeton();
    expect(lireJeton()).toBeNull();
  });

  it('survit à un stockage indisponible', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqué');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqué');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('bloqué');
    });
    expect(lireJeton()).toBeNull();
    expect(() => enregistrerJeton('j')).not.toThrow();
    expect(() => oublierJeton()).not.toThrow();
  });
});
