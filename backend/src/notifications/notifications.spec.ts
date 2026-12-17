import { BadRequestException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Repository } from 'typeorm';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Famille } from '../familles/famille.entity';
import type { Membre } from '../familles/membre.entity';
import type { Abonnement } from './abonnement.entity';
import { CoffreJetons } from './coffre-jetons';
import { CourrielService } from './courriel.service';
import { courrielHtml, courrielTexte, messages } from './messages';
import { NotificationsModule } from './notifications.module';
import { NotificationsService } from './notifications.service';
import { PushService } from './push.service';

const envoyerMail = vi.fn();
vi.mock('nodemailer', () => ({ createTransport: vi.fn(() => ({ sendMail: envoyerMail })) }));
const envoyerPush = vi.fn();
vi.mock('web-push', () => ({ setVapidDetails: vi.fn(), sendNotification: (...args: unknown[]) => envoyerPush(...args) }));

const famille = { id: 'f', nom: 'Les lutins' } as Famille;

describe('CoffreJetons', () => {
  it('chiffre le jeton et reconstruit le lien personnel', () => {
    const coffre = new CoffreJetons(new ConfigService({ APP_SECRET: 's', SITE_URL: 'https://noel.test/' }));
    const { jetonHash, jetonChiffre } = coffre.proteger('mon-jeton');
    expect(jetonHash).toHaveLength(64);
    expect(jetonChiffre).not.toContain('mon-jeton');
    expect(coffre.lienPersonnel(jetonChiffre)).toBe('https://noel.test/rejoindre/mon-jeton');
    expect(coffre.lienPersonnel(null)).toBe('https://noel.test/espace');
    expect(coffre.lienPersonnel(jetonChiffre, 'deballage')).toBe('https://noel.test/rejoindre/mon-jeton?vers=deballage');
    expect(coffre.lienPersonnel(null, 'deballage')).toBe('https://noel.test/deballage');
  });

  it('se rabat sur /espace sans secret ou si le secret a changé', () => {
    const sans = new CoffreJetons(new ConfigService({ SITE_URL: 'https://noel.test' }));
    expect(sans.proteger('j').jetonChiffre).toBeNull();
    expect(sans.lienPersonnel('quelquechose')).toBe('https://noel.test/espace');
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const chiffre = new CoffreJetons(new ConfigService({ APP_SECRET: 'ancien' })).proteger('j').jetonChiffre;
    expect(new CoffreJetons(new ConfigService({ APP_SECRET: 'nouveau' })).lienPersonnel(chiffre)).toBe('/espace');
  });
});

describe('messages', () => {
  it('rédige des e-mails personnels', () => {
    const m = messages.tirage('Bob', 'Les lutins');
    expect(courrielTexte(m, 'https://x/rejoindre/j')).toContain('https://x/rejoindre/j');
    expect(courrielHtml({ ...m, sujet: '<b>' }, 'https://x?a=1&b=2')).toContain('&lt;b&gt;');
    expect(courrielHtml(m, 'https://x?a=1&b=2')).toContain('a=1&amp;b=2');
    for (const fabrique of Object.values(messages)) expect((fabrique as (a: string, b: string, c: string) => { sujet: string })('Bob', 'G', 'le 25').sujet).toBeTruthy();
  });
});

describe('CourrielService', () => {
  afterEach(() => vi.restoreAllMocks());

  it('envoie par SMTP, ne fait rien sans serveur, journalise les échecs', async () => {
    expect(new CourrielService(new ConfigService({})).actif).toBe(false);
    await new CourrielService(new ConfigService({})).envoyer('a@b.fr', 's', 't', 'h');
    expect(envoyerMail).not.toHaveBeenCalled();
    const service = new CourrielService(new ConfigService({ SMTP_HOST: 'smtp.test', SMTP_PORT: '465', SMTP_USER: 'u', MAIL_FROM: 'Santa <s@t.fr>' }));
    expect(service.actif).toBe(true);
    await service.envoyer('a@b.fr', 'Sujet', 'Texte', '<p>Html</p>');
    expect(envoyerMail).toHaveBeenCalledWith({ from: 'Santa <s@t.fr>', to: 'a@b.fr', subject: 'Sujet', text: 'Texte', html: '<p>Html</p>' });
    const erreur = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    envoyerMail.mockRejectedValueOnce(new Error('refusé')).mockRejectedValueOnce('texte');
    await service.envoyer('a@b.fr', 's', 't', 'h');
    await service.envoyer('a@b.fr', 's', 't', 'h');
    expect(erreur).toHaveBeenCalledTimes(2);
    expect(erreur).toHaveBeenCalledWith('Envoi impossible à a@b.fr depuis « Santa <s@t.fr> »', 'refusé');
    const parDefaut = new CourrielService(new ConfigService({ SMTP_HOST: 'mailpit', SMTP_PORT: '1025', MAIL_FROM: '' }));
    expect(parDefaut.actif).toBe(true);
    await parDefaut.envoyer('a@b.fr', 's', 't', 'h');
    expect(envoyerMail).toHaveBeenLastCalledWith(expect.objectContaining({ from: 'Lutin Codé <no-reply@localhost>' }));
  });
});

describe('PushService', () => {
  afterEach(() => vi.restoreAllMocks());

  function service(cles = true) {
    const abonnements = {
      delete: vi.fn(),
      save: vi.fn(),
      find: vi.fn().mockResolvedValue([
        { id: 'a1', endpoint: 'https://fcm.googleapis.com/1', p256dh: 'p', auth: 'x' },
        { id: 'a2', endpoint: 'https://fcm.googleapis.com/2', p256dh: 'p', auth: 'x' },
        { id: 'a3', endpoint: 'https://fcm.googleapis.com/3', p256dh: 'p', auth: 'x' },
      ]),
    };
    const config = new ConfigService(cles ? { VAPID_PUBLIC_KEY: 'pub', VAPID_PRIVATE_KEY: 'priv' } : {});
    return { svc: new PushService(config, abonnements as unknown as Repository<Abonnement>), abonnements };
  }

  it('n’accepte que les services de notification des navigateurs', async () => {
    const { svc, abonnements } = service();
    const membre = { id: 'm' } as Membre;
    await expect(svc.abonner(membre, { endpoint: 'https://evil.test/x', keys: { p256dh: 'p', auth: 'a' } })).rejects.toThrow(BadRequestException);
    await svc.abonner(membre, { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: 'p', auth: 'a' } });
    expect(abonnements.save).toHaveBeenCalledWith({ membre: { id: 'm' }, endpoint: 'https://fcm.googleapis.com/fcm/send/abc', p256dh: 'p', auth: 'a' });
    await svc.desabonner(membre, 'https://fcm.googleapis.com/fcm/send/abc');
    expect(abonnements.delete).toHaveBeenLastCalledWith({ endpoint: 'https://fcm.googleapis.com/fcm/send/abc', membre: { id: 'm' } });
  });

  it('envoie à chaque appareil et oublie ceux qui ont expiré', async () => {
    const { svc, abonnements } = service();
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    envoyerPush.mockResolvedValueOnce(undefined).mockRejectedValueOnce({ statusCode: 410 }).mockRejectedValueOnce(new Error('réseau'));
    await svc.envoyer('m', { titre: 'T', texte: 'X', lien: 'L' });
    expect(envoyerPush).toHaveBeenCalledTimes(3);
    expect(abonnements.delete).toHaveBeenCalledWith({ id: 'a2' });
    expect(abonnements.delete).toHaveBeenCalledTimes(1);
  });

  it('ne fait rien sans clés VAPID', async () => {
    const { svc, abonnements } = service(false);
    expect(svc.clePublique).toBeNull();
    await svc.envoyer('m', { titre: 'T', texte: 'X', lien: 'L' });
    expect(abonnements.find).not.toHaveBeenCalled();
  });
});

describe('NotificationsService', () => {
  function service() {
    const coffre = { lienPersonnel: vi.fn((c: string | null) => `lien:${c}`) } as unknown as CoffreJetons;
    const courriel = { envoyer: vi.fn() };
    const push = { envoyer: vi.fn() };
    const svc = new NotificationsService(coffre, courriel as unknown as CourrielService, push as unknown as PushService);
    return { svc, courriel, push };
  }
  const bob = { id: 'b', prenom: 'Bob', email: 'bob@x.fr', jetonChiffre: 'cb' };
  const zoe = { id: 'z', prenom: 'Zoé', email: null, jetonChiffre: 'cz' };

  it('envoie e-mail et notification avec le lien personnel', async () => {
    const { svc, courriel, push } = service();
    await svc.tirage(famille, [bob, zoe]);
    expect(courriel.envoyer).toHaveBeenCalledTimes(1);
    expect(courriel.envoyer.mock.calls[0][0]).toBe('bob@x.fr');
    expect(courriel.envoyer.mock.calls[0][2]).toContain('lien:cb');
    expect(push.envoyer).toHaveBeenCalledWith('z', expect.objectContaining({ lien: 'lien:cz' }));
  });

  it('couvre la bienvenue, les révélations, les relances', async () => {
    const { svc, courriel, push } = service();
    await svc.bienvenue(bob, famille);
    expect(courriel.envoyer).toHaveBeenCalledTimes(1);
    expect(push.envoyer).not.toHaveBeenCalled();
    await svc.destinataireRevele(bob, famille);
    await svc.relance(famille, [zoe], true);
    await svc.relance(famille, [zoe], false);
    expect(push.envoyer).toHaveBeenCalledTimes(3);
    await svc.cadeauDepose(bob, famille, new Date('2026-12-25T00:00:00+01:00'));
    expect(courriel.envoyer.mock.calls.at(-1)![2]).toContain('25 décembre 2026');
    await svc.cadeauxOuverts(famille, [zoe]);
    expect(push.envoyer).toHaveBeenLastCalledWith('z', expect.objectContaining({ lien: 'lien:cz' }));
    expect(Reflect.getMetadataKeys(NotificationsModule).length).toBeGreaterThan(0);
  });
});
