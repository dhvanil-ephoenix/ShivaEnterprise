import { Global, Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { StorageService } from './storage.service.js';
import { StorageResolver } from './storage.resolver.js';

@Global()
@Module({
  imports: [AuthModule],
  providers: [StorageService, StorageResolver],
  exports: [StorageService],
})
export class StorageModule {}
