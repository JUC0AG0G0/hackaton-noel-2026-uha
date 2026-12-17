import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationsModule } from '../notifications/notifications.module';
import { FamillesController } from './familles.controller';
import { FamillesService } from './familles.service';
import { Famille } from './famille.entity';
import { Membre } from './membre.entity';
import { PurgeService } from './purge.service';

@Module({
  imports: [TypeOrmModule.forFeature([Famille, Membre]), NotificationsModule],
  controllers: [FamillesController],
  providers: [FamillesService, PurgeService],
  exports: [FamillesService],
})
export class FamillesModule {}
