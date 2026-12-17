import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Membre } from '../familles/membre.entity';

/** Abonnement aux notifications web d'un appareil (un membre peut en avoir plusieurs). */
@Entity()
export class Abonnement {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Membre, { onDelete: 'CASCADE', nullable: false })
  membre: Membre;

  @Column({ type: 'text', unique: true })
  endpoint: string;

  @Column({ type: 'varchar', length: 200 })
  p256dh: string;

  @Column({ type: 'varchar', length: 100 })
  auth: string;

  @CreateDateColumn()
  creeLe: Date;
}
