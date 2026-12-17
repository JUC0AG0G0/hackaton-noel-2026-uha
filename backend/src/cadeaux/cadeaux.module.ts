import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Famille } from '../familles/famille.entity';
import { FamillesModule } from '../familles/familles.module';
import { Membre } from '../familles/membre.entity';
import { NotificationsModule } from '../notifications/notifications.module';
import { Cadeau } from './cadeau.entity';
import { CadeauxController } from './cadeaux.controller';
import { CadeauxService } from './cadeaux.service';
import { OuvertureService } from './ouverture.service';
import { StockageService } from './stockage.service';

@Module({
  imports: [TypeOrmModule.forFeature([Cadeau, Membre, Famille]), FamillesModule, NotificationsModule],
  controllers: [CadeauxController],
  providers: [CadeauxService, StockageService, OuvertureService],
})
export class CadeauxModule {}
