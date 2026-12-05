import { Module } from '@nestjs/common';
import { EventsModule } from '../events/events.module';
import { AdminMediaController, EventMediaController } from './media.controller';
import { MediaService } from './media.service';

@Module({ imports: [EventsModule], controllers: [EventMediaController, AdminMediaController], providers: [MediaService], exports: [MediaService] })
export class MediaModule {}
