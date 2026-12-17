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

  /** Jour de l'événement (AAAA-MM-JJ) : la famille est supprimée le lendemain. */
  @Column({ type: 'date' })
  dateEvenement: string;

  @Column({ type: 'varchar', length: 20, default: 'inscriptions' })
  statut: StatutFamille;

  @CreateDateColumn()
  creeLe: Date;

  @OneToMany(() => Membre, (membre) => membre.famille)
  membres: Membre[];
}
