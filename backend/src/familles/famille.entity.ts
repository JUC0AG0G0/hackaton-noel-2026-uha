import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import type { Categorie } from './categories';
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

  /** Famille, amis, travail, école… */
  @Column({ type: 'varchar', length: 20, default: 'famille' })
  categorie: Categorie;

  /** Jour de la fête (AAAA-MM-JJ), facultatif : le groupe est supprimé le lendemain (sinon 60 jours après sa création). */
  @Column({ type: 'date', nullable: true })
  dateEvenement: string | null;

  /** Code du lien commun « /invitation/<code> » : chacun s'y inscrit avec son prénom. */
  @Column({ type: 'varchar', length: 64, nullable: true, unique: true })
  codeInvitation: string | null;

  @Column({ type: 'varchar', length: 20, default: 'inscriptions' })
  statut: StatutFamille;

  @CreateDateColumn()
  creeLe: Date;

  @OneToMany(() => Membre, (membre) => membre.famille)
  membres: Membre[];
}
