import { BadRequestException, NotFoundException, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Repository } from 'typeorm';
import { describe, expect, it, vi } from 'vitest';
import type { Famille } from '../familles/famille.entity';
import { hacherJeton } from '../familles/jetons';
import { CoffreJetons } from '../notifications/coffre-jetons';
import type { Membre } from '../familles/membre.entity';
import { AdminController } from './admin.controller';
import { AdminModule } from './admin.module';
import { AdminService } from './admin.service';

const membre = (id: string, prenom: string, modif: Partial<Membre> = {}) =>
  ({ id, prenom, estAdmin: false, interets: [], refus: [], enigme: null, enigmeResolue: false, ...modif }) as Membre;

const familleSource = {
  id: 'f1',
  nom: 'Famille',
  evenement: 'Réveillon',
  dateEvenement: '2999-12-24',
  statut: 'tiree',
  creeLe: new Date(0),
  membres: [
    membre('b', 'Bob', { refus: ['a', 'zzz'], enigme: {} as Membre['enigme'], enigmeResolue: true }),
    membre('a', 'Ana', { estAdmin: true, interets: ['Lecture'] }),
  ],
} as unknown as Famille;

function service(adminToken?: string) {
  let compteur = 0;
  const familles = {
    find: vi.fn().mockResolvedValue([familleSource]),
    findOne: vi.fn(async ({ where }: { where: { id: string } }) => (where.id === 'f1' ? familleSource : null)),
    save: vi.fn(async (f: Partial<Famille>) => ({ ...f, id: 'f2' })),
    delete: vi.fn(async ({ id }: { id: string }) => ({ affected: id === 'f1' ? 1 : 0 })),
  };
  const membres = {
    save: vi.fn(async (m: Partial<Membre>) => ({ ...m, id: `n${++compteur}` })),
    update: vi.fn(),
  };
  const svc = new AdminService(
    familles as unknown as Repository<Famille>,
    membres as unknown as Repository<Membre>,
    new ConfigService(adminToken ? { ADMIN_TOKEN: adminToken } : {}),
    new CoffreJetons(new ConfigService({})),
  );
  return { svc, familles, membres };
}

describe('AdminService', () => {
  it('exige le bon jeton, et se désactive sans ADMIN_TOKEN', () => {
    expect(() => service().svc.verifier('Bearer x')).toThrow(ServiceUnavailableException);
    const { svc } = service('secret');
    expect(() => svc.verifier(undefined)).toThrow(UnauthorizedException);
    expect(() => svc.verifier('Bearer faux')).toThrow(UnauthorizedException);
    expect(() => svc.verifier('Bearer secret')).not.toThrow();
  });

  it('liste les familles sans énigme ni tirage', async () => {
    const [famille] = await service('s').svc.lister();
    expect(famille.ouvertureLe).toMatch(/-12-24T23:00:00.000Z$/);
    expect(famille.membres).toEqual([
      { id: 'a', prenom: 'Ana', estAdmin: true, pret: false, aDecouvert: false },
      { id: 'b', prenom: 'Bob', estAdmin: false, pret: true, aDecouvert: true },
    ]);
    expect(JSON.stringify(famille)).not.toMatch(/destinataire|enigme"/);
  });

  it('supprime une famille existante', async () => {
    const { svc } = service('s');
    await expect(svc.supprimer('f1')).resolves.toBeUndefined();
    await expect(svc.supprimer('autre')).rejects.toThrow(NotFoundException);
  });

  it('reconduit une famille avec de nouveaux liens, les intérêts et les refus', async () => {
    const { svc, membres, familles } = service('s');
    const resultat = await svc.reconduire('f1', '3000-12-24');
    expect(familles.save).toHaveBeenCalledWith(expect.objectContaining({ ouvertureLe: new Date('3000-12-23T23:00:00Z'), statut: 'inscriptions' }));
    expect(resultat.familleId).toBe('f2');
    expect(resultat.liens.map((l) => l.prenom)).toEqual(['Ana', 'Bob']);
    const sauves = membres.save.mock.calls.map(([m]) => m);
    expect(sauves.map((m) => [m.prenom, m.interets, m.enigme, m.jetonHash])).toEqual([
      ['Bob', [], null, hacherJeton(resultat.liens[1].jeton)],
      ['Ana', ['Lecture'], null, hacherJeton(resultat.liens[0].jeton)],
    ]);
    // Bob refusait Ana : le refus suit le nouvel identifiant d'Ana (n2), l'inconnu est ignoré
    expect(membres.update).toHaveBeenCalledWith({ id: 'n1' }, { refus: ['n2'] });
    expect(membres.update).toHaveBeenCalledTimes(1);
    await svc.reconduire('f1');
    expect(familles.save).toHaveBeenLastCalledWith(expect.objectContaining({ ouvertureLe: null }));
    await expect(svc.reconduire('f1', '2000-01-01')).rejects.toThrow(BadRequestException);
    await expect(svc.reconduire('autre', '3000-01-01')).rejects.toThrow(NotFoundException);
  });
});

describe('AdminController', () => {
  it('vérifie le jeton avant chaque action', async () => {
    const svc = {
      verifier: vi.fn(),
      lister: vi.fn().mockResolvedValue([]),
      supprimer: vi.fn(),
      reconduire: vi.fn().mockResolvedValue('ok'),
    };
    const ctrl = new AdminController(svc as unknown as AdminService);
    expect(await ctrl.lister('Bearer s')).toEqual([]);
    await ctrl.supprimer('f1', 'Bearer s');
    expect(await ctrl.reconduire('f1', { dateEvenement: '3000-12-24' }, 'Bearer s')).toBe('ok');
    expect(svc.verifier).toHaveBeenCalledTimes(3);
    expect(svc.reconduire).toHaveBeenCalledWith('f1', '3000-12-24');
    expect(Reflect.getMetadataKeys(AdminModule).length).toBeGreaterThan(0);
  });
});
