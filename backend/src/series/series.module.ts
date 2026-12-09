import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { SeriesService } from './series.service.js';
import { SeriesResolver } from './series.resolver.js';

@Module({
  imports: [AuthModule],
  providers: [SeriesService, SeriesResolver],
})
export class SeriesModule {}
