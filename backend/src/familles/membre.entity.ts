import { Column, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import type { EnigmeStockee } from '../enigmes/enigmes';
import { Famille } from './famille.entity';

@Entity()
export class Membre {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Famille, (famille) => famille.membres, { onDelete: 'CASCADE', nullable: false })
  famille: Famille;

  @Column({ length: 40 })
  prenom: string;

  @Column({ default: false })
  estAdmin: boolean;

  /** Empreinte SHA-256 du jeton du lien personnel (le jeton lui-même n'est jamais stocké). */
  @Index({ unique: true })
  @Column({ length: 64 })
  jetonHash: string;

  /** Copie chiffrée du jeton, pour renvoyer son lien personnel par e-mail ou notification. */
  @Column({ type: 'text', nullable: true })
  jetonChiffre: string | null;

  /** E-mail facultatif, pour être prévenu de l'avancement. */
  @Column({ type: 'varchar', length: 254, nullable: true })
  email: string | null;

  @Column({ type: 'simple-json', default: '[]' })
  interets: string[];

  /** Membres à qui il refuse d'offrir un cadeau. */
  @Column({ type: 'simple-json', default: '[]' })
  refus: string[];

  /** Son énigme de père Noël (solution en empreinte salée). */
  @Column({ type: 'simple-json', nullable: true })
  enigme: EnigmeStockee | null;

  /** À qui il offre : rempli au tirage, jamais envoyé au front tant que l'énigme n'est pas résolue. */
  @Column({ type: 'uuid', nullable: true })
  destinataireId: string | null;

  /** Son destinataire a résolu son énigme : il peut découvrir à qui il offre. */
  @Column({ default: false })
  enigmeResolue: boolean;

  /** Mauvaises réponses qu'il a données à l'énigme de son propre père Noël. */
  @Column({ default: 0 })
  tentatives: number;
}
