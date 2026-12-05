import { Module } from '@nestjs/common';
import { TemplatesModule } from '../templates/templates.module';
import { AdminRequestsController, CustomerRequestsController } from './requests.controller';
import { RequestsService } from './requests.service';

@Module({
  imports: [TemplatesModule],
  controllers: [CustomerRequestsController, AdminRequestsController],
  providers: [RequestsService],
  exports: [RequestsService],
})
export class RequestsModule {}
