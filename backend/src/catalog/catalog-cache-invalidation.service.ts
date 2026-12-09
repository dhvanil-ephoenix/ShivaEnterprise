import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client, type Notification } from 'pg';
import { PrismaService } from '../prisma/prisma.service.js';
import { CatalogCacheService } from './catalog-cache.service.js';

export const CATALOG_PG_CLIENT_FACTORY = Symbol('CATALOG_PG_CLIENT_FACTORY');
export const CATALOG_CACHE_CHANNEL = 'catalog_cache_invalidation';

export type PgClientFactory = (connectionString: string) => Client;

export function createPgListener(connectionString: string): Client {
  return new Client({ connectionString, application_name: 'shiva-catalog-cache-listener' });
}

function getListenerUrl(config: ConfigService): string {
  const configured = config.get<string>('DATABASE_LISTENER_URL')?.trim();
  if (configured) return configured;

  const connection = config.getOrThrow<string>('DATABASE_URL');
  if (!URL.canParse(connection)) return connection;
  const url = new URL(connection);
  // Neon routes connections through PgBouncer when the endpoint has this suffix.
  // LISTEN needs a dedicated session, while other database queries can stay pooled.
  if (url.hostname.endsWith('.neon.tech') && /^ep-[a-z0-9-]+-pooler\./.test(url.hostname)) {
    url.hostname = url.hostname.replace(/^(ep-[a-z0-9-]+)-pooler\./, '$1.');
    return url.toString();
  }
  return connection;
}

@Injectable()
export class CatalogCacheInvalidationService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CatalogCacheInvalidationService.name);
  private readonly databaseUrl: string;
  private readonly frontendRevalidateUrl?: string;
  private readonly frontendRevalidateSecret?: string;
  private listener?: Client;
  private reconnectTimer?: NodeJS.Timeout;
  private reconnectDelayMs = 1_000;
  private connecting = false;
  private stopping = false;
  private frontendRefresh?: Promise<void>;
  private frontendRefreshRequested = false;
  private readonly shutdown = new AbortController();

  constructor(
    private readonly cache: CatalogCacheService,
    private readonly prisma: PrismaService,
    config: ConfigService,
    @Inject(CATALOG_PG_CLIENT_FACTORY) private readonly createClient: PgClientFactory,
  ) {
    this.databaseUrl = getListenerUrl(config);
    this.frontendRevalidateUrl = config.get<string>('FRONTEND_REVALIDATE_URL');
    this.frontendRevalidateSecret = config.get<string>('CATALOG_REVALIDATE_SECRET');
  }

  async onModuleInit(): Promise<void> {
    this.cache.setInvalidationBroadcaster((organizationId) =>
      this.publishInvalidation(organizationId),
    );
    await this.connectListener();
  }

  async onModuleDestroy(): Promise<void> {
    this.stopping = true;
    this.shutdown.abort();
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = undefined;
    const client = this.listener;
    this.listener = undefined;
    if (client) await client.end().catch(() => undefined);
  }

  private async connectListener(): Promise<void> {
    if (this.stopping || this.connecting) return;
    this.connecting = true;

    const client = this.createClient(this.databaseUrl);
    this.listener = client;
    client.on('notification', (notification) => this.receiveInvalidation(notification));
    client.on('error', () => this.disconnect(client));
    client.on('end', () => this.disconnect(client));

    try {
      await client.connect();
      if (this.listener !== client || this.stopping) return;
      await client.query(`LISTEN ${CATALOG_CACHE_CHANNEL}`);
      if (this.listener === client) {
        this.cache.clear();
        this.reconnectDelayMs = 1_000;
      }
    } catch {
      this.logger.warn('PostgreSQL cache notifications unavailable; retrying connection');
      this.disconnect(client);
    } finally {
      this.connecting = false;
    }
  }

  private receiveInvalidation(notification: Notification): void {
    if (notification.channel !== CATALOG_CACHE_CHANNEL) return;
    const organizationId = notification.payload;
    if (!organizationId || organizationId.length > 200) {
      this.cache.clear();
      return;
    }
    this.cache.invalidateFromPeer(organizationId);
  }

  private async publishInvalidation(organizationId: string): Promise<void> {
    try {
      await this.prisma.$queryRaw`SELECT pg_notify(${CATALOG_CACHE_CHANNEL}, ${organizationId})::text`;
    } catch {
      // The write already committed and the local cache is already cold. Keep
      // that successful mutation successful, while making the remote-cache
      // limitation visible to operators.
      this.logger.warn(
        'Catalog change committed, but cross-instance cache invalidation could not be broadcast',
      );
    }

    this.scheduleFrontendRefresh();
  }

  private scheduleFrontendRefresh(): void {
    const { frontendRevalidateUrl: url, frontendRevalidateSecret: secret } = this;
    if (!url || !secret || this.stopping) return;
    this.frontendRefreshRequested = true;
    if (this.frontendRefresh) return;

    this.frontendRefresh = Promise.resolve().then(async () => {
      while (this.frontendRefreshRequested && !this.stopping) {
        this.frontendRefreshRequested = false;
        await this.revalidateFrontend(url, secret);
      }
    }).finally(() => {
      this.frontendRefresh = undefined;
      if (this.frontendRefreshRequested) this.scheduleFrontendRefresh();
    });
  }

  /** Refresh website snapshots after public content outside the catalog changes. */
  notifyFrontendContentChanged(): void {
    this.scheduleFrontendRefresh();
  }

  private async revalidateFrontend(url: string, secret: string): Promise<void> {
    for (let attempt = 0; attempt < 2 && !this.stopping; attempt++) {
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: { Authorization: `Bearer ${secret}` },
          signal: AbortSignal.any([AbortSignal.timeout(5_000), this.shutdown.signal]),
        });
        await response.body?.cancel();
        if (response.ok) return;
        if (response.status < 500 && response.status !== 408 && response.status !== 429) break;
      } catch {
        // Retry interrupted or unavailable revalidation without delaying the save.
      }
    }
    if (!this.stopping) this.logger.warn('Catalog changed, but frontend revalidation did not complete');
  }

  private disconnect(client: Client): void {
    if (this.stopping || this.listener !== client) return;
    this.listener = undefined;
    this.cache.clear();
    void client.end().catch(() => undefined);
    this.scheduleReconnect();
  }

  private scheduleReconnect(): void {
    if (this.stopping || this.reconnectTimer) return;
    const delayMs = this.reconnectDelayMs;
    this.reconnectDelayMs = Math.min(this.reconnectDelayMs * 2, 30_000);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = undefined;
      if (this.connecting) {
        this.scheduleReconnect();
        return;
      }
      void this.connectListener();
    }, delayMs);
    this.reconnectTimer.unref();
  }
}
