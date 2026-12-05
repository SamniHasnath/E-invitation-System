import { Module } from '@nestjs/common';
import { CustomerController } from './customer.controller';
import { EventsModule } from '../events/events.module';

@Module({ imports: [EventsModule], controllers: [CustomerController] })
export class CustomerModule {}
