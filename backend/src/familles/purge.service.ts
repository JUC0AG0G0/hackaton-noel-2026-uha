import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { FamillesService } from './familles.service';

/** Une vérification par heure suffit : la famille disparaît le lendemain de l'événement. */
export const INTERVALLE_PURGE_MS = 60 * 60 * 1000;

/** Supprime automatiquement les familles dont l'événement est passé. */
@Injectable()
export class PurgeService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('Purge');
  private minuteur?: ReturnType<typeof setInterval>;

  constructor(private readonly familles: FamillesService) {}

  onModuleInit(): void {
    void this.lancer();
    this.minuteur = setInterval(() => void this.lancer(), INTERVALLE_PURGE_MS);
  }

  onModuleDestroy(): void {
    clearInterval(this.minuteur);
  }

  async lancer(): Promise<void> {
    try {
      const nombre = await this.familles.purger();
      if (nombre) this.logger.log(`${nombre} famille(s) supprimée(s) après leur événement`);
    } catch (erreur) {
      this.logger.error('Purge impossible', erreur instanceof Error ? erreur.stack : String(erreur));
    }
  }
}
