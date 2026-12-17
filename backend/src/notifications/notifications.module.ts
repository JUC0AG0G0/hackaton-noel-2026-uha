import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Abonnement } from './abonnement.entity';
import { CoffreJetons } from './coffre-jetons';
import { CourrielService } from './courriel.service';
import { NotificationsService } from './notifications.service';
import { PushService } from './push.service';
import { SlackService } from './slack.service';

@Module({
  imports: [TypeOrmModule.forFeature([Abonnement])],
  providers: [CoffreJetons, CourrielService, PushService, SlackService, NotificationsService],
  exports: [CoffreJetons, PushService, NotificationsService],
})
export class NotificationsModule {}
