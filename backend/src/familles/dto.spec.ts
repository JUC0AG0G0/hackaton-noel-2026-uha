import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { CreerFamilleDto, EnigmeDto, PreferencesDto } from './familles.dto';
import { FamillesModule } from './familles.module';
import { hacherJeton, jetonDepuisEntete, nouveauJeton } from './jetons';

describe('validation des entrées', () => {
  it('accepte une famille valide et refuse une date mal formée', async () => {
    const ok = plainToInstance(CreerFamilleDto, { nom: 'F', evenement: 'Réveillon', dateEvenement: '2026-12-24', prenom: 'J' });
    expect(await validate(ok)).toHaveLength(0);
    expect(await validate(plainToInstance(CreerFamilleDto, { ...ok, dateEvenement: '24/12' }))).not.toHaveLength(0);
  });

  it('refuse un intérêt inconnu et un type d’énigme inconnu', async () => {
    expect(await validate(plainToInstance(PreferencesDto, { refus: [], interets: ['Licornes'] }))).not.toHaveLength(0);
    expect(await validate(plainToInstance(EnigmeDto, { type: 'sudoku', scenario: 's', question: 'q', solution: 'x' }))).not.toHaveLength(0);
    const cesar = { type: 'cesar', scenario: 's', question: 'q', solution: 'noel' };
    expect(await validate(plainToInstance(EnigmeDto, { ...cesar, decalage: 3 }))).toHaveLength(0);
    expect(await validate(plainToInstance(EnigmeDto, { ...cesar, decalage: 30 }))).not.toHaveLength(0);
  });
});

describe('jetons et module', () => {
  it('génère, hache et extrait un jeton', () => {
    const jeton = nouveauJeton();
    expect(hacherJeton(jeton)).toHaveLength(64);
    expect(jetonDepuisEntete(`Bearer ${jeton}`)).toBe(jeton);
    expect(jetonDepuisEntete('Basic x')).toBeNull();
    expect(jetonDepuisEntete(undefined)).toBeNull();
  });

  it('déclare le module Nest', () => {
    expect(Reflect.getMetadataKeys(FamillesModule).length).toBeGreaterThan(0);
  });
});
