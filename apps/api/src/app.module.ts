import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HandoverModule } from './handover/handover.module.js';
import { HealthController } from './health/health.controller.js';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), HandoverModule],
  controllers: [HealthController],
})
export class AppModule {}
