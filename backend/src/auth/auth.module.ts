import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service.js';
import { AuthResolver } from './auth.resolver.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';

const jwtModule = JwtModule.registerAsync({
  imports: [ConfigModule],
  inject: [ConfigService],
  useFactory: (config: ConfigService) => ({
    secret: config.getOrThrow<string>('JWT_SECRET'),
    signOptions: { expiresIn: '7d' },
  }),
});

@Module({
  imports: [jwtModule],
  providers: [AuthService, AuthResolver, JwtAuthGuard],
  exports: [AuthService, JwtAuthGuard, jwtModule],
})
export class AuthModule {}
