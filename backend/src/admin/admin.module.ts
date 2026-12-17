import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Famille } from '../familles/famille.entity';
import { Membre } from '../familles/membre.entity';
import { NotificationsModule } from '../notifications/notifications.module';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

@Module({
  imports: [TypeOrmModule.forFeature([Famille, Membre]), NotificationsModule],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
