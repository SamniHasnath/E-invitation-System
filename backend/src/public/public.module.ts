import { Module } from '@nestjs/common';
import { PublicController } from './public.controller';
import { PublicService } from './public.service';
import { EventsModule } from '../events/events.module';
import { InvitationsModule } from '../invitations/invitations.module';

@Module({ imports: [EventsModule, InvitationsModule], controllers: [PublicController], providers: [PublicService] })
export class PublicModule {}
