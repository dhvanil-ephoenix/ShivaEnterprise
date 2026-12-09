'use server';

import { refresh } from 'next/cache';
import { cookies } from 'next/headers';
import { getServerGraphqlClient } from '@/lib/graphql-client';
import { sessionCookieName } from '@/lib/graphql-upstream.mjs';
import {
  CREATE_ORGANIZATION_MUTATION,
  RENAME_ORGANIZATION_MUTATION,
  SWITCH_ORGANIZATION_MUTATION
} from './service';
import type { Organization } from './types';

const dashboardModules = new Set([
  'overview',
  'categories',
  'product',
  'brands',
  'blog',
  'testimonials'
]);

async function updateOrganizationSession(
  document: string,
  input: Record<string, string>,
  route: string
) {
  const client = await getServerGraphqlClient();
  const { headers } = await client.rawRequest(document, { input });
  const cookie = headers.getSetCookie().find((value) => value.startsWith(`${sessionCookieName}=`));
  if (!cookie) throw new Error('The backend did not return an updated session.');
  const [pair, ...attributes] = cookie.split(';');
  const value = decodeURIComponent(pair.slice(sessionCookieName.length + 1));
  if (!value) throw new Error('The updated session was empty.');
  const flags = attributes.map((attribute) => attribute.trim().toLowerCase());
  const age = flags.find((flag) => flag.startsWith('max-age='));
  const maxAge = age && Number(age.slice('max-age='.length));

  // Setting the cookie through a Server Action also refreshes Next's client Router Cache.
  (await cookies()).set(sessionCookieName, value, {
    httpOnly: true,
    path: '/',
    secure: flags.includes('secure'),
    sameSite: flags.includes('samesite=none')
      ? 'none'
      : flags.includes('samesite=strict')
        ? 'strict'
        : 'lax',
    ...(typeof maxAge === 'number' && Number.isFinite(maxAge) && { maxAge })
  });

  const section = route.split('/')[2];
  return `/dashboard/${dashboardModules.has(section) ? section : 'overview'}`;
}

export async function createOrganization(name: string, route: string) {
  return updateOrganizationSession(CREATE_ORGANIZATION_MUTATION, { name }, route);
}

export async function switchOrganization(organizationId: string, route: string) {
  return updateOrganizationSession(SWITCH_ORGANIZATION_MUTATION, { organizationId }, route);
}

export async function renameOrganization(name: string) {
  const client = await getServerGraphqlClient();
  const data = await client.request<{ renameOrganization: Organization }>(
    RENAME_ORGANIZATION_MUTATION,
    { input: { name } }
  );
  refresh();
  return data.renameOrganization;
}
