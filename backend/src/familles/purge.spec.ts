import { Logger } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FamillesService } from './familles.service';
import { INTERVALLE_PURGE_MS, PurgeService } from './purge.service';

describe('PurgeService', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('purge au démarrage puis toutes les heures, et s’arrête avec le module', async () => {
    vi.useFakeTimers();
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    const purger = vi.fn().mockResolvedValueOnce(2).mockResolvedValue(0);
    const purge = new PurgeService({ purger } as unknown as FamillesService);

    purge.onModuleInit();
    await vi.advanceTimersByTimeAsync(INTERVALLE_PURGE_MS);
    expect(purger).toHaveBeenCalledTimes(2);
    expect(log).toHaveBeenCalledTimes(1);

    purge.onModuleDestroy();
    await vi.advanceTimersByTimeAsync(INTERVALLE_PURGE_MS);
    expect(purger).toHaveBeenCalledTimes(2);
  });

  it('journalise une erreur sans planter', async () => {
    const erreur = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    await new PurgeService({ purger: vi.fn().mockRejectedValue(new Error('base')) } as unknown as FamillesService).lancer();
    await new PurgeService({ purger: vi.fn().mockRejectedValue('texte') } as unknown as FamillesService).lancer();
    expect(erreur).toHaveBeenCalledTimes(2);
  });
});
