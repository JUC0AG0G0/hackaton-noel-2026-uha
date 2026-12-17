import { BadRequestException, ConflictException, ForbiddenException, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { mkdtemp, readFile, rm, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { Readable } from 'stream';
import type { Repository } from 'typeorm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Famille } from '../familles/famille.entity';
import type { FamillesService } from '../familles/familles.service';
import type { Membre } from '../familles/membre.entity';
import type { NotificationsService } from '../notifications/notifications.service';
import type { Cadeau } from './cadeau.entity';
import { CadeauxController } from './cadeaux.controller';
import { CadeauxModule } from './cadeaux.module';
import { CadeauxService, TAILLE_MAX_OCTETS } from './cadeaux.service';
import { dateOuverture, estOuvert, noelSuivant } from './ouverture';
import { INTERVALLE_OUVERTURE_MS, OuvertureService } from './ouverture.service';
import { StockageService } from './stockage.service';

const envoyerS3 = vi.fn();
vi.mock('@aws-sdk/client-s3', () => {
  const commande = (nom: string) =>
    class {
      constructor(readonly entree: unknown) {}
      nom = nom;
    };
  return {
    S3Client: class {
      send = envoyerS3;
    },
    HeadBucketCommand: commande('head'),
    CreateBucketCommand: commande('create'),
    PutObjectCommand: commande('put'),
    GetObjectCommand: commande('get'),
    DeleteObjectCommand: commande('delete'),
  };
});

describe('date d’ouverture', () => {
  it('vise Noël à minuit, heure de Paris, puis l’année suivante après le 25', () => {
    expect(noelSuivant(new Date('2026-12-17T10:00:00Z')).toISOString()).toBe('2026-12-24T23:00:00.000Z');
    expect(noelSuivant(new Date('2026-12-26T10:00:00Z')).toISOString()).toBe('2027-12-24T23:00:00.000Z');
    expect(noelSuivant().getUTCMonth()).toBe(11);
    const avancee = { ouvertureLe: new Date('2026-12-20T18:00:00Z') };
    expect(dateOuverture(avancee)).toBe(avancee.ouvertureLe);
    expect(estOuvert(avancee, new Date('2026-12-20T18:00:00Z'))).toBe(true);
    expect(estOuvert({ ouvertureLe: null }, new Date('2026-12-17T10:00:00Z'))).toBe(false);
  });
});

describe('StockageService', () => {
  beforeEach(() => envoyerS3.mockReset());
  afterEach(() => vi.restoreAllMocks());
  const config = new ConfigService({ S3_ENDPOINT: 'http://minio:9000', S3_ACCESS_KEY: 'k', S3_SECRET_KEY: 's', S3_BUCKET: 'b' });

  it('range les fichiers sur le disque sans S3, sans sortir du dossier', async () => {
    const dossier = await mkdtemp(join(tmpdir(), 'cadeaux-'));
    const disque = new StockageService(new ConfigService({ STOCKAGE_DOSSIER: dossier }));
    expect(disque.mode).toBe('disque');
    await disque.onModuleInit();
    await disque.deposer('groupe/cle', Buffer.from('coucou'), 'image/png');
    const morceaux: Buffer[] = [];
    for await (const m of await disque.lire('groupe/cle')) morceaux.push(m as Buffer);
    expect(Buffer.concat(morceaux).toString()).toBe('coucou');
    await disque.supprimer('groupe/cle');
    await expect(readFile(join(dossier, 'groupe/cle'))).rejects.toThrow();
    await expect(disque.deposer('../evasion', Buffer.from('x'), 'image/png')).rejects.toThrow('Clé de stockage invalide');
    const alerte = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    await disque.supprimer('../evasion');
    expect(alerte).toHaveBeenCalled();
    await rm(dossier, { recursive: true, force: true });
  });

  it('signale un dossier de stockage inutilisable sans planter', async () => {
    const fichier = join(await mkdtemp(join(tmpdir(), 'cadeaux-')), 'pas-un-dossier');
    await writeFile(fichier, 'x');
    const erreur = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    await new StockageService(new ConfigService({ STOCKAGE_DOSSIER: join(fichier, 'sous') })).onModuleInit();
    expect(erreur).toHaveBeenCalled();
  });

  it('crée le compartiment s’il manque, dépose, lit et supprime', async () => {
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    const stockage = new StockageService(config);
    expect(stockage.mode).toBe('s3');
    envoyerS3.mockRejectedValueOnce(new Error('absent')).mockResolvedValueOnce({});
    await stockage.onModuleInit();
    expect(envoyerS3.mock.calls.map(([c]) => c.nom)).toEqual(['head', 'create']);
    envoyerS3.mockResolvedValueOnce({});
    await stockage.onModuleInit();
    const flux = Readable.from(['x']);
    envoyerS3.mockResolvedValueOnce({}).mockResolvedValueOnce({ Body: flux }).mockResolvedValueOnce({});
    await stockage.deposer('cle', Buffer.from('x'), 'image/png');
    expect(envoyerS3.mock.calls.at(-1)![0].entree).toMatchObject({ Bucket: 'b', Key: 'cle', ContentType: 'image/png' });
    expect(await stockage.lire('cle')).toBe(flux);
    await stockage.supprimer('cle');
  });

  it('journalise un stockage injoignable sans planter', async () => {
    const erreur = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const alerte = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const stockage = new StockageService(config);
    envoyerS3.mockRejectedValueOnce('panne').mockRejectedValueOnce('panne').mockRejectedValueOnce('panne');
    await stockage.onModuleInit();
    await stockage.supprimer('cle');
    expect(erreur).toHaveBeenCalledWith('Stockage injoignable', 'panne');
    expect(alerte).toHaveBeenCalledWith('Suppression impossible de cle : panne');
  });
});

describe('CadeauxService', () => {
  const famille = { id: 'f', nom: 'Les lutins', statut: 'tiree', ouvertureLe: new Date('2999-12-25T00:00:00Z'), ouvertureNotifiee: false } as Famille;
  const ouverte = { ...famille, ouvertureLe: new Date('2000-01-01T00:00:00Z') } as Famille;
  let base: Cadeau[];
  let stockage: { deposer: ReturnType<typeof vi.fn>; lire: ReturnType<typeof vi.fn>; supprimer: ReturnType<typeof vi.fn> };
  let notifier: { cadeauDepose: ReturnType<typeof vi.fn>; cadeauxOuverts: ReturnType<typeof vi.fn> };
  let familles: { update: ReturnType<typeof vi.fn>; find: ReturnType<typeof vi.fn> };
  let service: CadeauxService;

  const pereNoel = (f = famille) => ({ id: 'p', prenom: 'Paul', famille: f, destinataireId: 'd', enigmeResolue: true, estAdmin: false }) as Membre;
  const destinataire = (f = famille) => ({ id: 'd', prenom: 'Dora', famille: f }) as Membre;
  const fichier = (mimetype = 'image/png', size = 10) => ({ buffer: Buffer.from('img'), mimetype, size, originalname: 'chat.png' });

  let enigmeResolue: boolean;

  beforeEach(() => {
    base = [];
    enigmeResolue = true;
    const correspond = (c: Cadeau, where: Record<string, unknown>) =>
      'destinataireId' in where ? c.destinataireId === where.destinataireId : (c.pereNoel as Membre).id === (where.pereNoel as { id: string }).id;
    // Le père Noël enregistré avec le cadeau, tel que le chargerait la relation
    const avecPereNoel = (c?: Cadeau) => (c ? { ...c, pereNoel: { ...pereNoel(), ...(c.pereNoel as Membre), enigmeResolue: enigmeResolue } } : null);
    const cadeaux = {
      findOne: vi.fn(async ({ where }: { where: Record<string, unknown> }) => avecPereNoel(base.find((c) => correspond(c, where)))),
      find: vi.fn(async () => base),
      save: vi.fn(async (c: Cadeau) => base.push({ ...c, id: `c${base.length}` })),
      delete: vi.fn(async ({ id }: { id: string }) => (base = base.filter((c) => c.id !== id))),
      update: vi.fn(async ({ id }: { id: string }, modif: Partial<Cadeau>) => Object.assign(base.find((c) => c.id === id)!, modif)),
    };
    const membres = {
      findOne: vi.fn(async () => destinataire()),
      find: vi.fn(async () => [destinataire(ouverte), { id: 'x', prenom: 'Xavier' }]),
    };
    familles = { update: vi.fn(), find: vi.fn(async () => [ouverte, famille]) };
    stockage = { deposer: vi.fn(), lire: vi.fn(async () => Readable.from(['x'])), supprimer: vi.fn() };
    notifier = { cadeauDepose: vi.fn(), cadeauxOuverts: vi.fn() };
    service = new CadeauxService(
      cadeaux as unknown as Repository<Cadeau>,
      membres as unknown as Repository<Membre>,
      familles as unknown as Repository<Famille>,
      stockage as unknown as StockageService,
      notifier as unknown as NotificationsService,
    );
  });

  it('dépose un lien, prévient le destinataire sans révéler l’expéditeur, puis le remplace par une image', async () => {
    await service.deposer(pereNoel(), { lien: ' https://exemple.fr/carte ', message: ' Joyeux Noël ! ' });
    expect(base[0]).toMatchObject({ type: 'lien', lien: 'https://exemple.fr/carte', message: 'Joyeux Noël !', destinataireId: 'd' });
    expect(notifier.cadeauDepose).toHaveBeenCalledWith(expect.objectContaining({ id: 'd' }), famille, famille.ouvertureLe);
    const vueDestinataire = await service.vue(destinataire());
    expect(vueDestinataire.recu).toEqual({ disponible: false, ouvert: false, enigmeResolue: true });
    expect(JSON.stringify(vueDestinataire)).not.toMatch(/Paul|exemple\.fr|Joyeux/);
    expect((await service.vue(pereNoel())).envoye).toMatchObject({ type: 'lien', message: 'Joyeux Noël !' });

    await service.deposer(pereNoel(), {}, fichier());
    expect(stockage.deposer).toHaveBeenCalledWith(expect.stringMatching(/^f\//), Buffer.from('img'), 'image/png');
    expect(base).toHaveLength(1);
    expect(base[0]).toMatchObject({ type: 'image', lien: 'chat.png', typeMime: 'image/png' });
    expect(notifier.cadeauDepose).toHaveBeenCalledTimes(1);
    await service.deposer(pereNoel(), {}, fichier('video/mp4'));
    expect(stockage.supprimer).toHaveBeenCalledWith(expect.stringMatching(/^f\//));
    expect(base[0].type).toBe('video');
  });

  it('refuse un dépôt trop tôt, trop tard, un lien douteux ou un mauvais fichier', async () => {
    await expect(service.deposer({ ...pereNoel(), destinataireId: null } as Membre, { lien: 'https://x.fr' })).rejects.toThrow(ForbiddenException);
    await expect(service.deposer(pereNoel(ouverte), { lien: 'https://x.fr' })).rejects.toThrow(ConflictException);
    await expect(service.deposer(pereNoel(), { lien: 'javascript:alert(1)' })).rejects.toThrow(BadRequestException);
    await expect(service.deposer(pereNoel(), { lien: 'pas une adresse' })).rejects.toThrow(BadRequestException);
    await expect(service.deposer(pereNoel(), {})).rejects.toThrow(BadRequestException);
    await expect(service.deposer(pereNoel(), {}, fichier('application/pdf'))).rejects.toThrow('Format accepté');
    await expect(service.deposer(pereNoel(), {}, fichier('image/png', TAILLE_MAX_OCTETS + 1))).rejects.toThrow('trop lourd');
  });

  it('se déballe seulement à l’heure, renvoie le contenu et le fichier', async () => {
    await service.deposer(pereNoel(), { message: 'Pour toi' }, fichier());
    await expect(service.ouvrir(destinataire())).rejects.toThrow(ForbiddenException);
    enigmeResolue = false;
    await expect(service.ouvrir(destinataire(ouverte))).rejects.toThrow('Résous d’abord l’énigme');
    enigmeResolue = true;
    const contenu = await service.ouvrir(destinataire(ouverte));
    expect(contenu).toEqual({ type: 'image', message: 'Pour toi', lien: null, typeMime: 'image/png' });
    expect(base[0].ouvert).toBe(true);
    expect(await service.ouvrir(destinataire(ouverte))).toMatchObject({ type: 'image' });
    expect((await service.fichier(destinataire(ouverte))).typeMime).toBe('image/png');
    base[0].typeMime = null;
    expect((await service.fichier(destinataire(ouverte))).typeMime).toBe('application/octet-stream');
    expect((await service.vue(pereNoel(ouverte))).envoye?.ouvert).toBe(true);
  });

  it('gère l’absence de cadeau, les liens et le retrait', async () => {
    await expect(service.ouvrir(destinataire(ouverte))).rejects.toThrow(NotFoundException);
    await expect(service.retirer(pereNoel())).rejects.toThrow(NotFoundException);
    expect((await service.vue(destinataire())).recu).toBeNull();
    await service.deposer(pereNoel(), { lien: 'https://x.fr/' });
    expect((await service.ouvrir(destinataire(ouverte))).lien).toBe('https://x.fr/');
    await expect(service.fichier(destinataire(ouverte))).rejects.toThrow('lien');
    await service.retirer(pereNoel());
    expect(base).toHaveLength(0);
    await service.deposer(pereNoel(), {}, fichier());
    await service.retirer(pereNoel());
    expect(stockage.supprimer).toHaveBeenCalled();
  });

  it('laisse l’organisateur avancer l’ouverture, puis revenir à Noël', async () => {
    await service.majOuverture({ ...pereNoel(), estAdmin: true } as Membre, '2026-12-20T18:00:00+01:00');
    expect(familles.update).toHaveBeenCalledWith({ id: 'f' }, { ouvertureLe: new Date('2026-12-20T17:00:00Z'), ouvertureNotifiee: false });
    await service.majOuverture({ ...pereNoel(), estAdmin: true } as Membre, null);
    expect(familles.update).toHaveBeenLastCalledWith({ id: 'f' }, { ouvertureLe: null, ouvertureNotifiee: false });
    await expect(service.majOuverture(pereNoel(), null)).rejects.toThrow(ForbiddenException);
  });

  it('prévient une seule fois les destinataires quand l’heure est venue', async () => {
    base.push({ id: 'c0', destinataireId: 'd', pereNoel: { id: 'p' } } as Cadeau);
    expect(await service.notifierOuvertures()).toBe(1);
    expect(notifier.cadeauxOuverts).toHaveBeenCalledWith(ouverte, [expect.objectContaining({ id: 'd' })]);
    expect(familles.update).toHaveBeenCalledWith({ id: 'f' }, { ouvertureNotifiee: true });
  });
});

describe('CadeauxController et planificateur', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('authentifie puis délègue, et sert le fichier sans cache', async () => {
    const membre = { id: 'm' } as Membre;
    const familles = { authentifier: vi.fn(async () => membre) } as unknown as FamillesService;
    const cadeaux = {
      vue: vi.fn(async () => 'vue'),
      deposer: vi.fn(),
      retirer: vi.fn(),
      ouvrir: vi.fn(async () => 'contenu'),
      fichier: vi.fn(async () => ({ flux: Readable.from(['x']), typeMime: 'video/mp4' })),
      majOuverture: vi.fn(),
    };
    const ctrl = new CadeauxController(familles, cadeaux as unknown as CadeauxService);
    expect(await ctrl.vue('Bearer j')).toBe('vue');
    await ctrl.deposer({ lien: 'https://x.fr' }, undefined, 'Bearer j');
    await ctrl.retirer('Bearer j');
    expect(await ctrl.ouvrir('Bearer j')).toBe('contenu');
    const reponse = { set: vi.fn() };
    expect(await ctrl.fichier(reponse as never, 'Bearer j')).toBeTruthy();
    expect(reponse.set).toHaveBeenCalledWith(expect.objectContaining({ 'Content-Type': 'video/mp4', 'Cache-Control': 'private, no-store' }));
    await ctrl.ouverture({ ouvertureLe: null }, 'Bearer j');
    expect(cadeaux.deposer).toHaveBeenCalledWith(membre, { lien: 'https://x.fr' }, undefined);
    expect(cadeaux.majOuverture).toHaveBeenCalledWith(membre, null);
    expect(Reflect.getMetadataKeys(CadeauxModule).length).toBeGreaterThan(0);
  });

  it('vérifie les ouvertures chaque minute, journalise et s’arrête avec le module', async () => {
    vi.useFakeTimers();
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    const erreur = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const notifierOuvertures = vi.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(0).mockRejectedValueOnce(new Error('x')).mockRejectedValueOnce('y');
    const planif = new OuvertureService({ notifierOuvertures } as unknown as CadeauxService);
    planif.onModuleInit();
    await vi.advanceTimersByTimeAsync(INTERVALLE_OUVERTURE_MS * 4);
    expect(notifierOuvertures).toHaveBeenCalledTimes(4);
    expect(erreur).toHaveBeenCalledTimes(2);
    planif.onModuleDestroy();
    await vi.advanceTimersByTimeAsync(INTERVALLE_OUVERTURE_MS);
    expect(notifierOuvertures).toHaveBeenCalledTimes(4);
  });
});
