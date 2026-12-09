const primaryPhone = '+91 9624 6666 68';
const secondaryPhone = '+91 9825 4226 68';
const landline = '+91 2845 222668';
const phoneNumber = (value: string) => value.replace(/[^\d+]/g, '');
const whatsappNumber = phoneNumber(primaryPhone).replace(/^\+/, '');
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
const officeHours = {
  days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  opens: '09:00',
  closes: '19:00',
} as const;

function displayOfficeTime(value: string) {
  const [hourText, minute = '00'] = value.split(':');
  const hour = Number(hourText);
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${minute} ${hour < 12 ? 'AM' : 'PM'}`;
}

const contact = {
  primaryPhone,
  primaryPhoneRaw: phoneNumber(primaryPhone),
  secondaryPhone,
  secondaryPhoneRaw: phoneNumber(secondaryPhone),
  landline,
  landlineRaw: phoneNumber(landline),
  whatsappNumber,
  whatsappLink: `https://wa.me/${whatsappNumber}`,
  email: 'shiva222668@gmail.com',
};

const branding = {
  themeColor: '#ffffff',
  backgroundColor: '#ffffff',
  manifestPath: '/manifest.webmanifest',
  manifestIcons: [
    { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' as const },
    { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' as const },
    { src: '/icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' as const },
  ],
  manifestCategories: ['business', 'industrial'] as const,
};

export const siteConfig = {
  name: 'Shiva Enterprise',
  legalName: 'Shiva Enterprise Pvt. Ltd.',
  tagline: 'Exporter of Construction & Agricultural Machinery',
  logoUrl: '/logo/shiva-enterprise-logo.png',
  logoDarkUrl: '/logo/shiva-enterprise-logo-darkmode.png',
  branding,
  get siteUrl() {
    const url = siteUrl && URL.canParse(siteUrl) ? new URL(siteUrl) : null;
    if (!url || !/^https?:$/.test(url.protocol)) {
      throw new Error('Configure NEXT_PUBLIC_SITE_URL with the public website origin');
    }
    return url.origin;
  },
  officeHours: {
    ...officeHours,
    opensDisplay: displayOfficeTime(officeHours.opens),
    closesDisplay: displayOfficeTime(officeHours.closes),
  },

  // Contact Information (Single Source of Truth)
  contact,

  // Office Locations (Single Source of Truth)
  offices: {
    region: 'Gujarat',
    country: 'IN',
    countryName: 'India',
    corporate: {
      name: 'Titanium Heights',
      city: 'Ahmedabad',
      streetAddress: 'B-705, Titanium Heights, Opp. Vodafone House, Corporate Road, Prahladnagar',
      postalCode: '380015',
      latitude: 23.0135,
      longitude: 72.5075,
      mapQuery: 'Titanium Heights Corporate Road Prahladnagar Ahmedabad',
    },
    head: {
      city: 'Savarkundla',
      streetAddress: '114, Indu Plaza, Manibhai Chowk',
      postalCode: '364515',
      mapQuery: 'Indu Plaza Manibhai Chowk Savarkundla Gujarat',
    },
  },

  // Social Links
  social: {
    facebook: 'https://facebook.com/shivaenterprise',
    twitter: 'https://x.com/shivaenterprise',
    instagram: 'https://instagram.com/shivaenterprise',
  },

  supportedLocales: ['en', 'gu', 'es'] as const,
  defaultLocale: 'en' as const,
};

export type Locale = (typeof siteConfig.supportedLocales)[number];

export function officeAddress(id: 'corporate' | 'head') {
  const { streetAddress, city, postalCode } = siteConfig.offices[id];
  return `${streetAddress}, ${city}, ${siteConfig.offices.region}, ${siteConfig.offices.countryName} - ${postalCode}`;
}
