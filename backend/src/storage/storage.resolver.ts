import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { StorageService } from './storage.service.js';
import { UploadSignature } from './models/upload-signature.model.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';

import { RequireOrgGuard } from '../auth/require-org.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { RequestUser } from '../auth/jwt-auth.guard.js';
import { RequestWindow } from '../auth/request-window.js';

@Resolver()
export class StorageResolver {
  private readonly signatures = new RequestWindow(120, 60_000);

  constructor(private readonly storageService: StorageService) {}

  @UseGuards(JwtAuthGuard, RequireOrgGuard)
  @Mutation(() => UploadSignature)
  requestUploadSignature(
    @CurrentUser() user: RequestUser,
    @Args('folder', { nullable: true }) folder?: string,
    @Args('extension', { nullable: true }) extension?: string,
  ) {
    this.signatures.consume(user.id);
    return this.storageService.getUploadSignature(folder, extension);
  }
}
