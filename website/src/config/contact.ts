import { officeAddress, siteConfig } from './site.config';

export interface ContactOffice {
  id: 'corporate' | 'head';
  tagKey: string;
  name: string;
  address: string;
  query: string;
  city: string;
  phone: string;
  phoneRaw: string;
}

export interface ContactInterest {
  key: string;
  labelKey: string;
}

export const CONTACT_INTERESTS: readonly ContactInterest[] = [
  { key: 'Tractor', labelKey: 'contact.interests.tractor' },
  { key: 'Excavator', labelKey: 'contact.interests.excavator' },
  { key: 'Backhoe Loader', labelKey: 'contact.interests.backhoe_loader' },
  { key: 'Wheel Loader', labelKey: 'contact.interests.wheel_loader' },
  { key: 'Road Roller', labelKey: 'contact.interests.road_roller' },
  { key: 'Harvester', labelKey: 'contact.interests.harvester' },
  { key: 'Implements', labelKey: 'contact.interests.implements' },
  { key: 'Spare Parts', labelKey: 'contact.interests.spare_parts' },
  { key: 'Other', labelKey: 'contact.interests.other' },
] as const;

export const CONTACT_OFFICES: readonly ContactOffice[] = [
  {
    id: 'corporate',
    tagKey: 'common.corporateOffice',
    name: siteConfig.offices.corporate.name,
    address: officeAddress('corporate'),
    query: siteConfig.offices.corporate.mapQuery,
    city: siteConfig.offices.corporate.city.toLocaleUpperCase('en-IN'),
    phone: siteConfig.contact.primaryPhone,
    phoneRaw: siteConfig.contact.primaryPhoneRaw,
  },
  {
    id: 'head',
    tagKey: 'common.headOffice',
    name: siteConfig.offices.head.city,
    address: officeAddress('head'),
    query: siteConfig.offices.head.mapQuery,
    city: siteConfig.offices.head.city.toLocaleUpperCase('en-IN'),
    phone: siteConfig.contact.landline,
    phoneRaw: siteConfig.contact.landlineRaw,
  },
] as const;
