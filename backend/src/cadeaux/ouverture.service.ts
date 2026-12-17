import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { CadeauxService } from './cadeaux.service';

export const INTERVALLE_OUVERTURE_MS = 60_000;

/** Vérifie chaque minute si l'heure d'ouverture d'un groupe est arrivée, pour prévenir les destinataires. */
@Injectable()
export class OuvertureService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('Ouverture');
  private minuteur?: ReturnType<typeof setInterval>;

  constructor(private readonly cadeaux: CadeauxService) {}

  onModuleInit(): void {
    this.minuteur = setInterval(() => void this.lancer(), INTERVALLE_OUVERTURE_MS);
  }

  onModuleDestroy(): void {
    clearInterval(this.minuteur);
  }

  async lancer(): Promise<void> {
    try {
      const nombre = await this.cadeaux.notifierOuvertures();
      if (nombre) this.logger.log(`${nombre} groupe(s) : c'est l'heure de déballer !`);
    } catch (erreur) {
      this.logger.error('Vérification des ouvertures impossible', erreur instanceof Error ? erreur.stack : String(erreur));
    }
  }
}
