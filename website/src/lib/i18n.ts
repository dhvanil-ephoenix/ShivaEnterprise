import enMessages from '../messages/en.json';
import esMessages from '../messages/es.json';
import guMessages from '../messages/gu.json';
import type { Locale } from '../config/site.config';

export type TranslationParams = Record<string, string | number>;

const messages = { en: enMessages, gu: guMessages, es: esMessages };

function getMessage(locale: Locale, path: string): unknown {
  let value: unknown = messages[locale];

  for (const key of path.split('.')) {
    if (value === null || typeof value !== 'object' || !Object.hasOwn(value, key)) {
      return undefined;
    }
    value = (value as Record<string, unknown>)[key];
  }

  return value;
}

function interpolate(template: string, params?: TranslationParams): string {
  if (!params) return template;

  return template.replace(/\{\{?\s*([a-zA-Z0-9_-]+)\s*\}?\}/g, (match, key: string) =>
    Object.hasOwn(params, key) ? String(params[key]) : match,
  );
}

export function translate(
  locale: Locale,
  path: string,
  params?: TranslationParams,
  fallback?: string,
): string {
  const current = getMessage(locale, path);
  const english = locale === 'en' ? current : getMessage('en', path);
  const template = typeof current === 'string'
    ? current
    : typeof english === 'string' ? english : fallback ?? path;

  return interpolate(template, params);
}

export function translateRaw<T = unknown>(locale: Locale, path: string, fallback?: T): T {
  const current = getMessage(locale, path);
  const value = current === undefined && locale !== 'en' ? getMessage('en', path) : current;
  return (value === undefined ? fallback : value) as T;
}
