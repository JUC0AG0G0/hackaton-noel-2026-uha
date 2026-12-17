import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Membre } from './membre.entity';

export type StatutFamille = 'inscriptions' | 'tiree';

@Entity()
export class Famille {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 80 })
  nom: string;

  /** Nature de l'événement (réveillon, repas entre amis…). */
  @Column({ length: 80 })
  evenement: string;

  /** Jour de la fête (AAAA-MM-JJ), facultatif : le groupe est supprimé le lendemain (sinon 60 jours après sa création). */
  @Column({ type: 'date', nullable: true })
  dateEvenement: string | null;

  /** Code du lien commun « /invitation/<code> » : chacun s'y inscrit avec son prénom. */
  @Column({ type: 'varchar', length: 64, nullable: true, unique: true })
  codeInvitation: string | null;

  /** Webhook entrant du canal Slack du groupe (jamais renvoyé au front). */
  @Column({ type: 'text', nullable: true })
  slackWebhook: string | null;

  /** Heure d'ouverture des cadeaux dématérialisés (null : 25 décembre à minuit). */
  @Column({ type: 'timestamptz', nullable: true })
  ouvertureLe: Date | null;

  /** Les destinataires ont déjà été prévenus que leur cadeau peut être déballé. */
  @Column({ default: false })
  ouvertureNotifiee: boolean;

  @Column({ type: 'varchar', length: 20, default: 'inscriptions' })
  statut: StatutFamille;

  @CreateDateColumn()
  creeLe: Date;

  @OneToMany(() => Membre, (membre) => membre.famille)
  membres: Membre[];
}
