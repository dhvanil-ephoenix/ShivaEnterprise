import type { ResolvedOgPhoto } from './og-assets';

export const OG_IMAGE_SIZE = { width: 1200, height: 630 } as const;

export const STATIC_OG_PAGE_KEYS = [
  'home',
  'about',
  'brands',
  'products',
  'blogs',
  'contact',
  'privacy',
  'terms',
  'gu-home',
  'gu-about',
  'gu-contact',
] as const;

export type StaticOgPageKey = (typeof STATIC_OG_PAGE_KEYS)[number];

function clampText(value: string, maxLength: number): string {
  const clean = value.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  return clean.slice(0, maxLength - 1).replace(/\s+\S*$/, '').trimEnd() + '…';
}

function titleSizeForLength(length: number, base = 54): number {
  if (length <= 18) return base;
  if (length <= 28) return Math.round(base * 0.87);
  if (length <= 42) return Math.round(base * 0.74);
  return Math.round(base * 0.64);
}

function LogoPlaque({
  logoDataUri,
  tone = 'dark',
}: {
  logoDataUri: string;
  tone?: 'dark' | 'light';
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        padding: '10px 18px 10px 14px',
        borderRadius: '15px',
        background: '#ffffff',
        border: tone === 'dark'
          ? '1.5px solid rgba(245, 207, 115, 0.65)'
          : '1.5px solid #dfd3b5',
      }}
    >
      <img src={logoDataUri} width={144} height={61} alt="Shiva Enterprise" />
    </div>
  );
}

function OgOrbitalWatermark({
  opacity = 0.2,
  right = 370,
  bottom = -85,
  stroke = '#d5ae58',
}: {
  opacity?: number;
  right?: number;
  bottom?: number;
  stroke?: string;
}) {
  return (
    <svg
      width="360"
      height="360"
      viewBox="0 0 360 360"
      fill="none"
      style={{
        position: 'absolute',
        right: `${right}px`,
        bottom: `${bottom}px`,
        opacity,
      }}
    >
      <circle cx="180" cy="180" r="142" stroke={stroke} strokeWidth="1.5" strokeDasharray="4 6" />
      <circle cx="180" cy="180" r="108" stroke={stroke} strokeWidth="1.2" opacity="0.7" />
      <ellipse cx="180" cy="180" rx="164" ry="52" transform="rotate(-18 180 180)" stroke={stroke} strokeWidth="1.6" />
      <ellipse cx="180" cy="180" rx="58" ry="142" stroke={stroke} strokeWidth="1.2" opacity="0.6" />
      <circle cx="322" cy="134" r="5" fill={stroke} />
      <circle cx="38" cy="226" r="5" fill={stroke} />
    </svg>
  );
}

export interface PageOgPhotos {
  tractor: string;
  excavator: string;
  harvester: string;
  loader: string;
  roadFleet: string;
  tractorField: string;
  riceField: string;
  roadRoller: string;
}

export function renderPageOgTemplate(
  key: StaticOgPageKey,
  logoDataUri: string,
  photos: PageOgPhotos,
) {
  // HOME & GU-HOME: Dark Obsidian Signature Hero + 3-Photo Triad Showcase
  if (key === 'home' || key === 'gu-home') {
    const isGu = key === 'gu-home';
    return (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          position: 'relative',
          background: 'linear-gradient(128deg, #0d100c 0%, #141912 52%, #181c14 100%)',
          padding: '40px 48px',
          fontFamily: 'Plus Jakarta Sans',
          color: '#fafaf7',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: '14px',
            left: '14px',
            right: '14px',
            bottom: '14px',
            borderRadius: '22px',
            border: '1px solid rgba(245, 207, 115, 0.24)',
            display: 'flex',
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: '14px',
            left: '60px',
            width: '196px',
            height: '3px',
            background: 'linear-gradient(90deg, #f8c625 0%, #f5cf73 65%, transparent 100%)',
            display: 'flex',
          }}
        />
        <OgOrbitalWatermark right={420} bottom={-75} opacity={0.18} />

        {/* Left Column */}
        <div
          style={{
            width: '588px',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            paddingRight: '28px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <LogoPlaque logoDataUri={logoDataUri} tone="dark" />
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '9px 16px',
                borderRadius: '999px',
                background: 'rgba(248, 198, 37, 0.14)',
                border: '1px solid rgba(245, 207, 115, 0.48)',
                color: '#f5cf73',
                fontSize: '12px',
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
              }}
            >
              15+ Years Experience
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                color: '#f5cf73',
                fontSize: '13px',
                fontWeight: 700,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                marginBottom: '14px',
              }}
            >
              <div style={{ width: '24px', height: '2px', background: '#f8c625', marginRight: '10px', display: 'flex' }} />
              {isGu ? 'Gujarat Edition · Agricultural & Construction' : 'Gujarat, India · Global Exporter'}
            </div>

            <div
              style={{
                fontFamily: 'Outfit',
                fontSize: '58px',
                fontWeight: 700,
                lineHeight: 1.04,
                letterSpacing: '-0.035em',
                display: 'flex',
                flexDirection: 'column',
                marginBottom: '14px',
              }}
            >
              <span style={{ color: '#fafaf7' }}>
                {isGu ? 'Trusted Machinery' : 'Reliable Machinery'}
              </span>
              <span style={{ color: '#f5cf73' }}>
                {isGu ? 'Across Gujarat & India' : 'for Global Markets'}
              </span>
            </div>

            <div style={{ fontSize: '18px', lineHeight: 1.48, color: '#cfd2c8', display: 'flex' }}>
              {isGu
                ? 'Authorized tractors, excavators, loaders & harvesters with genuine spare parts and Gujarati inquiry support.'
                : 'Genuine tractors, hydraulic excavators, wheel loaders & combine harvesters — inspected and exported worldwide.'}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '11px' }}>
            {[
              { val: '15+ Yrs', lbl: 'Experience' },
              { val: '20+', lbl: 'Countries' },
              { val: '500+', lbl: 'Machines' },
              { val: '100%', lbl: 'Genuine Spares' },
            ].map((item) => (
              <div
                key={item.lbl}
                style={{
                  flex: 1,
                  padding: '12px 13px',
                  borderRadius: '14px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(245, 207, 115, 0.24)',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <span style={{ fontFamily: 'Outfit', fontSize: '24px', fontWeight: 700, color: '#f5cf73' }}>
                  {item.val}
                </span>
                <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#c7cabf' }}>{item.lbl}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Triad Showcase */}
        <div
          style={{
            flex: 1,
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          <div
            style={{
              height: '294px',
              borderRadius: '18px',
              overflow: 'hidden',
              border: '1px solid rgba(245, 207, 115, 0.32)',
              position: 'relative',
              display: 'flex',
            }}
          >
            <img src={photos.tractor} alt="Tractors" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '17px' }} />
            <div
              style={{
                position: 'absolute',
                left: '14px',
                bottom: '12px',
                padding: '6px 12px',
                borderRadius: '999px',
                background: 'rgba(15, 18, 14, 0.88)',
                border: '1px solid rgba(245, 207, 115, 0.42)',
                color: '#f5cf73',
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                display: 'flex',
              }}
            >
              Tractors &amp; Farm
            </div>
          </div>

          <div style={{ flex: 1, display: 'flex', gap: '14px' }}>
            <div
              style={{
                flex: 1,
                borderRadius: '18px',
                overflow: 'hidden',
                border: '1px solid rgba(245, 207, 115, 0.32)',
                position: 'relative',
                display: 'flex',
              }}
            >
              <img src={photos.excavator} alt="Excavators" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '17px' }} />
              <div
                style={{
                  position: 'absolute',
                  left: '12px',
                  bottom: '12px',
                  padding: '5px 11px',
                  borderRadius: '999px',
                  background: 'rgba(15, 18, 14, 0.88)',
                  border: '1px solid rgba(245, 207, 115, 0.42)',
                  color: '#f5cf73',
                  fontSize: '10.5px',
                  fontWeight: 700,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  display: 'flex',
                }}
              >
                Excavators
              </div>
            </div>

            <div
              style={{
                flex: 1,
                borderRadius: '18px',
                overflow: 'hidden',
                border: '1px solid rgba(245, 207, 115, 0.32)',
                position: 'relative',
                display: 'flex',
              }}
            >
              <img src={photos.harvester} alt="Harvesters" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '17px' }} />
              <div
                style={{
                  position: 'absolute',
                  left: '12px',
                  bottom: '12px',
                  padding: '5px 11px',
                  borderRadius: '999px',
                  background: 'rgba(15, 18, 14, 0.88)',
                  border: '1px solid rgba(245, 207, 115, 0.42)',
                  color: '#f5cf73',
                  fontSize: '10.5px',
                  fontWeight: 700,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  display: 'flex',
                }}
              >
                Harvesters
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ABOUT & GU-ABOUT: Warm Ivory & Gold Split Editorial
  if (key === 'about' || key === 'gu-about') {
    const isGu = key === 'gu-about';
    return (
      <div style={{ width: '1200px', height: '630px', display: 'flex', background: '#fafaf7', fontFamily: 'Plus Jakarta Sans' }}>
        <div
          style={{
            width: '638px',
            height: '100%',
            padding: '40px 44px 40px 52px',
            background: 'linear-gradient(158deg, #ffffff 0%, #fafaf7 55%, #f4efe3 100%)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '4px',
              background: 'linear-gradient(90deg, #f8c625 0%, #d5ae58 75%, transparent 100%)',
              display: 'flex',
            }}
          />
          <OgOrbitalWatermark right={-90} bottom={-85} opacity={0.22} stroke="#b28a38" />

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <LogoPlaque logoDataUri={logoDataUri} tone="light" />
            <div
              style={{
                padding: '9px 15px',
                borderRadius: '999px',
                background: '#f5f1e8',
                border: '1px solid #d5ae58',
                color: '#6b5218',
                fontSize: '12px',
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                display: 'flex',
              }}
            >
              15+ Years Experience
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div
              style={{
                fontSize: '12.5px',
                fontWeight: 700,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: '#806521',
                marginBottom: '12px',
                display: 'flex',
              }}
            >
              {isGu ? 'About Us · Gujarat Regional Edition' : 'About Shiva Enterprise'}
            </div>
            <div
              style={{
                fontFamily: 'Outfit',
                fontSize: '52px',
                fontWeight: 700,
                lineHeight: 1.05,
                letterSpacing: '-0.03em',
                display: 'flex',
                flexDirection: 'column',
                marginBottom: '14px',
              }}
            >
              <span style={{ color: '#171b15' }}>15+ Years of</span>
              <span style={{ color: '#806521' }}>Machinery Trust</span>
            </div>
            <div style={{ fontSize: '17.5px', lineHeight: 1.5, color: '#4f554d', display: 'flex' }}>
              {isGu
                ? 'Serving Gujarat farmers & contractors from Ahmedabad and Savarkundla with genuine tractors and heavy equipment.'
                : 'Gujarat’s trusted dealership & global exporter of agricultural tractors, implements, and heavy construction equipment.'}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', paddingTop: '14px', borderTop: '1px solid #e4ddca' }}>
            {[
              { val: '15+ Years', lbl: 'Industry Heritage' },
              { val: '2 Offices', lbl: 'Ahmedabad & Savarkundla' },
              { val: '100%', lbl: 'OEM Validation' },
            ].map((chip) => (
              <div
                key={chip.lbl}
                style={{
                  flex: 1,
                  padding: '10px 12px',
                  borderRadius: '12px',
                  background: '#ffffff',
                  border: '1px solid #e4ddca',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <span style={{ fontFamily: 'Outfit', fontSize: '19px', fontWeight: 700, color: '#806521' }}>
                  {chip.val}
                </span>
                <span style={{ fontSize: '11px', fontWeight: 600, color: '#4f554d' }}>{chip.lbl}</span>
              </div>
            ))}
          </div>
        </div>

        <div
          style={{
            width: '562px',
            height: '100%',
            background: '#0f120e',
            padding: '26px',
            borderLeft: '3px solid #d5ae58',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          <div
            style={{
              height: '295px',
              borderRadius: '18px',
              overflow: 'hidden',
              border: '1px solid rgba(245, 207, 115, 0.34)',
              position: 'relative',
              display: 'flex',
            }}
          >
            <img src={photos.tractor} alt="Dealership" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '17px' }} />
            <div
              style={{
                position: 'absolute',
                left: '16px',
                bottom: '14px',
                padding: '6px 12px',
                borderRadius: '999px',
                background: 'rgba(15, 18, 14, 0.88)',
                border: '1px solid rgba(245, 207, 115, 0.42)',
                color: '#f5cf73',
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                display: 'flex',
              }}
            >
              Authorized Dealership
            </div>
          </div>

          <div
            style={{
              flex: 1,
              borderRadius: '18px',
              overflow: 'hidden',
              border: '1px solid rgba(245, 207, 115, 0.34)',
              position: 'relative',
              display: 'flex',
            }}
          >
            <img src={photos.roadFleet} alt="Infrastructure Fleet" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '17px' }} />
            <div
              style={{
                position: 'absolute',
                left: '16px',
                bottom: '14px',
                padding: '6px 12px',
                borderRadius: '999px',
                background: 'rgba(15, 18, 14, 0.88)',
                border: '1px solid rgba(245, 207, 115, 0.42)',
                color: '#f5cf73',
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                display: 'flex',
              }}
            >
              Domestic &amp; Global Export
            </div>
          </div>
        </div>
      </div>
    );
  }

  // BRANDS DIRECTORY: Obsidian & Brass Grid + Loader Hero
  if (key === 'brands') {
    const featuredBrands = ['Kubota', 'CAT', 'CASE', 'Deutz-Fahr', 'Mahindra', 'Kobelco', 'Volvo', 'New Holland', '+10 More'];
    return (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          position: 'relative',
          background: 'linear-gradient(140deg, #0c0f0b 0%, #151912 60%, #1c1f16 100%)',
          padding: '38px 46px',
          fontFamily: 'Plus Jakarta Sans',
          color: '#fafaf7',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: '14px',
            left: '14px',
            right: '14px',
            bottom: '14px',
            borderRadius: '22px',
            border: '1px solid rgba(245, 207, 115, 0.24)',
            display: 'flex',
          }}
        />
        <div
          style={{
            width: '610px',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            paddingRight: '32px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <LogoPlaque logoDataUri={logoDataUri} tone="dark" />
            <div
              style={{
                padding: '9px 15px',
                borderRadius: '999px',
                background: 'rgba(248, 198, 37, 0.14)',
                border: '1px solid rgba(245, 207, 115, 0.48)',
                color: '#f5cf73',
                fontSize: '12px',
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                display: 'flex',
              }}
            >
              15+ Years Experience
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div
              style={{
                color: '#f5cf73',
                fontSize: '12.5px',
                fontWeight: 700,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                marginBottom: '12px',
                display: 'flex',
              }}
            >
              The Brand Directory · Authorized Network
            </div>
            <div
              style={{
                fontFamily: 'Outfit',
                fontSize: '54px',
                fontWeight: 700,
                lineHeight: 1.05,
                letterSpacing: '-0.03em',
                display: 'flex',
                flexDirection: 'column',
                marginBottom: '14px',
              }}
            >
              <span style={{ color: '#fafaf7' }}>18+ Global</span>
              <span style={{ color: '#f5cf73' }}>Machinery Brands</span>
            </div>
            <div style={{ fontSize: '17.5px', lineHeight: 1.48, color: '#c8ccc1', marginBottom: '18px', display: 'flex' }}>
              Partnering with world-leading agricultural &amp; construction manufacturers for genuine machines and OEM spare parts.
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '9px' }}>
              {featuredBrands.map((b, i) => (
                <div
                  key={b}
                  style={{
                    padding: '9px 15px',
                    borderRadius: '10px',
                    background: i < 3 ? 'rgba(245, 207, 115, 0.16)' : 'rgba(255, 255, 255, 0.06)',
                    border: i < 3 ? '1px solid rgba(245, 207, 115, 0.5)' : '1px solid rgba(245, 207, 115, 0.24)',
                    color: i < 3 ? '#f5cf73' : '#fafaf7',
                    fontFamily: 'Outfit',
                    fontSize: '14.5px',
                    fontWeight: 600,
                    display: 'flex',
                  }}
                >
                  {b}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div
          style={{
            flex: 1,
            height: '100%',
            borderRadius: '20px',
            overflow: 'hidden',
            border: '1.5px solid rgba(245, 207, 115, 0.36)',
            position: 'relative',
            display: 'flex',
          }}
        >
          <img src={photos.loader} alt="Brands Showcase" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '18px' }} />
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              padding: '20px 22px',
              background: 'linear-gradient(180deg, transparent 0%, rgba(12, 15, 11, 0.92) 100%)',
              borderBottomLeftRadius: '18px',
              borderBottomRightRadius: '18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ fontFamily: 'Outfit', fontSize: '20px', fontWeight: 700, color: '#fafaf7' }}>
              Genuine Factory Warranty
            </span>
            <span
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                background: 'rgba(248, 198, 37, 0.18)',
                border: '1px solid rgba(245, 207, 115, 0.45)',
                color: '#f5cf73',
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.09em',
                textTransform: 'uppercase',
              }}
            >
              Sales &amp; Spares
            </span>
          </div>
        </div>
      </div>
    );
  }

  // PRODUCTS CATALOG: Panoramic Header + 4-Column Machinery Fleet Strip
  if (key === 'products') {
    const tiles = [
      { sub: 'Agriculture', title: 'Tractors', src: photos.tractor },
      { sub: 'Earthmoving', title: 'Excavators', src: photos.excavator },
      { sub: 'Material Handling', title: 'Wheel Loaders', src: photos.loader },
      { sub: 'Harvesting', title: 'Combines', src: photos.harvester },
    ];
    return (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          position: 'relative',
          background: 'linear-gradient(180deg, #10140f 0%, #161b14 100%)',
          padding: '38px 46px 36px 46px',
          fontFamily: 'Plus Jakarta Sans',
          color: '#fafaf7',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: '14px',
            left: '14px',
            right: '14px',
            bottom: '14px',
            borderRadius: '22px',
            border: '1px solid rgba(245, 207, 115, 0.24)',
            display: 'flex',
          }}
        />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <LogoPlaque logoDataUri={logoDataUri} tone="dark" />
          <div style={{ display: 'flex', gap: '10px' }}>
            <div
              style={{
                padding: '9px 16px',
                borderRadius: '999px',
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(245, 207, 115, 0.32)',
                color: '#e2c47c',
                fontSize: '12px',
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                display: 'flex',
              }}
            >
              All Models &amp; Specs
            </div>
            <div
              style={{
                padding: '9px 16px',
                borderRadius: '999px',
                background: 'rgba(248, 198, 37, 0.16)',
                border: '1px solid rgba(245, 207, 115, 0.5)',
                color: '#f5cf73',
                fontSize: '12px',
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                display: 'flex',
              }}
            >
              15+ Years Experience
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '24px' }}>
          <div
            style={{
              fontFamily: 'Outfit',
              fontSize: '54px',
              fontWeight: 700,
              lineHeight: 1.04,
              letterSpacing: '-0.03em',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <span style={{ color: '#fafaf7' }}>Complete</span>
            <span style={{ color: '#f5cf73' }}>Machinery Catalog</span>
          </div>
          <div style={{ fontSize: '17.5px', lineHeight: 1.45, color: '#cfd2c8', width: '440px', display: 'flex' }}>
            Compare horsepower, technical specifications &amp; request instant quotes across 9 machinery categories.
          </div>
        </div>

        <div style={{ display: 'flex', gap: '14px', height: '266px' }}>
          {tiles.map((tile) => (
            <div
              key={tile.title}
              style={{
                flex: 1,
                borderRadius: '16px',
                overflow: 'hidden',
                border: '1px solid rgba(245, 207, 115, 0.32)',
                position: 'relative',
                display: 'flex',
              }}
            >
              <img src={tile.src} alt={tile.title} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '15px' }} />
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  padding: '28px 14px 12px 14px',
                  background: 'linear-gradient(180deg, transparent 0%, rgba(12, 15, 11, 0.92) 100%)',
                  borderBottomLeftRadius: '15px',
                  borderBottomRightRadius: '15px',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#f5cf73', letterSpacing: '0.09em', textTransform: 'uppercase' }}>
                  {tile.sub}
                </span>
                <span style={{ fontFamily: 'Outfit', fontSize: '17px', fontWeight: 700, color: '#fafaf7' }}>
                  {tile.title}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // BLOGS INDEX: Warm Editorial Magazine Paper
  if (key === 'blogs') {
    return (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          background: 'linear-gradient(135deg, #ffffff 0%, #fafaf7 50%, #f1ead8 100%)',
          padding: '40px 48px',
          fontFamily: 'Plus Jakarta Sans',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '5px',
            background: 'linear-gradient(90deg, #f8c625 0%, #806521 60%, #171b15 100%)',
            display: 'flex',
          }}
        />
        <div
          style={{
            width: '615px',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            paddingRight: '30px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <LogoPlaque logoDataUri={logoDataUri} tone="light" />
            <div
              style={{
                padding: '9px 15px',
                borderRadius: '999px',
                background: '#171b15',
                color: '#f5cf73',
                fontSize: '11.5px',
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                display: 'flex',
              }}
            >
              15+ Years Field Expertise
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div
              style={{
                fontSize: '12px',
                fontWeight: 700,
                letterSpacing: '0.15em',
                textTransform: 'uppercase',
                color: '#806521',
                marginBottom: '12px',
                display: 'flex',
              }}
            >
              Shiva Enterprise · Editorial Edition
            </div>
            <div
              style={{
                fontFamily: 'Outfit',
                fontSize: '56px',
                fontWeight: 700,
                lineHeight: 1.04,
                letterSpacing: '-0.03em',
                display: 'flex',
                flexDirection: 'column',
                marginBottom: '14px',
              }}
            >
              <span style={{ color: '#171b15' }}>Machinery</span>
              <span style={{ color: '#806521' }}>Journal &amp; Guides</span>
            </div>
            <div style={{ fontSize: '18px', lineHeight: 1.48, color: '#4f554d', display: 'flex' }}>
              Practical field guides, equipment comparisons, buying checklists &amp; manufacturer news across farming and construction.
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', paddingTop: '14px', borderTop: '1px solid #dfd7c4' }}>
            {['Buying Guides', 'Tractor Matching', 'Excavator Reach', 'Industry News'].map((tag) => (
              <span
                key={tag}
                style={{
                  padding: '8px 13px',
                  borderRadius: '999px',
                  background: '#ffffff',
                  border: '1px solid #ddd3ba',
                  color: '#171b15',
                  fontSize: '12.5px',
                  fontWeight: 600,
                }}
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div style={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div
            style={{
              height: '295px',
              borderRadius: '18px',
              overflow: 'hidden',
              border: '1px solid #d5ae58',
              position: 'relative',
              display: 'flex',
            }}
          >
            <img src={photos.riceField} alt="Field Operations" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '17px' }} />
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                padding: '22px 16px 12px 16px',
                background: 'linear-gradient(180deg, transparent 0%, rgba(15, 18, 14, 0.86) 100%)',
                borderBottomLeftRadius: '17px',
                borderBottomRightRadius: '17px',
                color: '#f5cf73',
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                display: 'flex',
              }}
            >
              Field Operations &amp; Guides
            </div>
          </div>

          <div style={{ flex: 1, display: 'flex', gap: '14px' }}>
            <div
              style={{
                flex: 1,
                borderRadius: '18px',
                overflow: 'hidden',
                border: '1px solid #d5ae58',
                position: 'relative',
                display: 'flex',
              }}
            >
              <img src={photos.roadRoller} alt="Construction" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '17px' }} />
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  padding: '20px 14px 12px 14px',
                  background: 'linear-gradient(180deg, transparent 0%, rgba(15, 18, 14, 0.86) 100%)',
                  borderBottomLeftRadius: '17px',
                  borderBottomRightRadius: '17px',
                  color: '#f5cf73',
                  fontSize: '11px',
                  fontWeight: 700,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  display: 'flex',
                }}
              >
                Construction
              </div>
            </div>
            <div
              style={{
                flex: 1,
                borderRadius: '18px',
                overflow: 'hidden',
                border: '1px solid #d5ae58',
                position: 'relative',
                display: 'flex',
              }}
            >
              <img src={photos.harvester} alt="Harvesting" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '17px' }} />
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  padding: '20px 14px 12px 14px',
                  background: 'linear-gradient(180deg, transparent 0%, rgba(15, 18, 14, 0.86) 100%)',
                  borderBottomLeftRadius: '17px',
                  borderBottomRightRadius: '17px',
                  color: '#f5cf73',
                  fontSize: '11px',
                  fontWeight: 700,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  display: 'flex',
                }}
              >
                Harvesting
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // CONTACT & GU-CONTACT: Deep Charcoal & Gold Direct Inquiry Card
  if (key === 'contact' || key === 'gu-contact') {
    const isGu = key === 'gu-contact';
    return (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          position: 'relative',
          background: 'linear-gradient(135deg, #0d100c 0%, #151a13 60%, #1c2017 100%)',
          padding: '40px 48px',
          fontFamily: 'Plus Jakarta Sans',
          color: '#fafaf7',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: '14px',
            left: '14px',
            right: '14px',
            bottom: '14px',
            borderRadius: '22px',
            border: '1px solid rgba(245, 207, 115, 0.24)',
            display: 'flex',
          }}
        />
        <div
          style={{
            width: '630px',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            paddingRight: '30px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <LogoPlaque logoDataUri={logoDataUri} tone="dark" />
            <div
              style={{
                padding: '9px 15px',
                borderRadius: '999px',
                background: 'rgba(248, 198, 37, 0.16)',
                border: '1px solid rgba(245, 207, 115, 0.48)',
                color: '#f5cf73',
                fontSize: '12px',
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                display: 'flex',
              }}
            >
              15+ Years Experience
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div
              style={{
                color: '#f5cf73',
                fontSize: '12.5px',
                fontWeight: 700,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                marginBottom: '12px',
                display: 'flex',
              }}
            >
              {isGu ? 'Gujarat Enquiries & Direct Support' : 'Machinery Enquiries & Export Support'}
            </div>
            <div
              style={{
                fontFamily: 'Outfit',
                fontSize: '54px',
                fontWeight: 700,
                lineHeight: 1.05,
                letterSpacing: '-0.03em',
                display: 'flex',
                flexDirection: 'column',
                marginBottom: '14px',
              }}
            >
              <span style={{ color: '#fafaf7' }}>Let’s Discuss Your</span>
              <span style={{ color: '#f5cf73' }}>Machinery Needs</span>
            </div>
            <div style={{ fontSize: '18px', lineHeight: 1.48, color: '#cfd2c8', display: 'flex' }}>
              {isGu
                ? 'Call or message on WhatsApp for pricing, stock availability, farm subsidy guidance & export quotations.'
                : 'Direct quotations, live stock availability, export shipping & technical advisory from our Gujarat team.'}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px' }}>
            <div
              style={{
                flex: 1,
                padding: '14px 16px',
                borderRadius: '14px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(245, 207, 115, 0.25)',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#f5cf73', marginBottom: '4px' }}>
                Direct Helpline &amp; WhatsApp
              </span>
              <span style={{ fontFamily: 'Outfit', fontSize: '19px', fontWeight: 700, color: '#fafaf7' }}>
                +91 9624 6666 68
              </span>
              <span style={{ fontSize: '12.5px', color: '#c0c4b8' }}>Mon–Sat · 9:00 AM – 7:00 PM IST</span>
            </div>
            <div
              style={{
                flex: 1,
                padding: '14px 16px',
                borderRadius: '14px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(245, 207, 115, 0.25)',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#f5cf73', marginBottom: '4px' }}>
                Gujarat Offices
              </span>
              <span style={{ fontFamily: 'Outfit', fontSize: '18px', fontWeight: 700, color: '#fafaf7' }}>
                Ahmedabad &amp; Savarkundla
              </span>
              <span style={{ fontSize: '12.5px', color: '#c0c4b8' }}>Corporate &amp; Head Office</span>
            </div>
          </div>
        </div>

        <div
          style={{
            flex: 1,
            height: '100%',
            borderRadius: '20px',
            overflow: 'hidden',
            border: '1.5px solid rgba(245, 207, 115, 0.36)',
            position: 'relative',
            display: 'flex',
          }}
        >
          <img src={photos.tractorField} alt="Contact Shiva Enterprise" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '18px' }} />
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              padding: '26px 22px 20px 22px',
              background: 'linear-gradient(180deg, transparent 0%, rgba(13, 16, 12, 0.92) 100%)',
              borderBottomLeftRadius: '18px',
              borderBottomRightRadius: '18px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
            }}
          >
            <span
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                background: '#f8c625',
                color: '#171b15',
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                marginBottom: '8px',
              }}
            >
              15+ Years Trusted Export
            </span>
            <span style={{ fontFamily: 'Outfit', fontSize: '24px', fontWeight: 700, color: '#fafaf7' }}>
              Instant Quotation &amp; Support
            </span>
          </div>
        </div>
      </div>
    );
  }

  // PRIVACY POLICY: Minimalist Warm Ivory Governance Card
  if (key === 'privacy') {
    return (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          position: 'relative',
          background: 'linear-gradient(155deg, #ffffff 0%, #fafaf7 55%, #f2ece0 100%)',
          padding: '48px 60px',
          fontFamily: 'Plus Jakarta Sans',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: '16px',
            left: '16px',
            right: '16px',
            bottom: '16px',
            borderRadius: '22px',
            border: '1px solid #dfd3b5',
            display: 'flex',
          }}
        />
        <OgOrbitalWatermark right={50} bottom={-55} opacity={0.22} stroke="#b28a38" />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <LogoPlaque logoDataUri={logoDataUri} tone="light" />
          <div
            style={{
              padding: '10px 18px',
              borderRadius: '999px',
              background: '#171b15',
              color: '#f5cf73',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.09em',
              textTransform: 'uppercase',
              display: 'flex',
            }}
          >
            15+ Years Experience · Gujarat, India
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', width: '860px' }}>
          <div
            style={{
              fontSize: '13px',
              fontWeight: 700,
              letterSpacing: '0.15em',
              textTransform: 'uppercase',
              color: '#806521',
              marginBottom: '14px',
              display: 'flex',
            }}
          >
            Information &amp; Transparency
          </div>
          <div
            style={{
              fontFamily: 'Outfit',
              fontSize: '64px',
              fontWeight: 700,
              lineHeight: 1.05,
              letterSpacing: '-0.035em',
              display: 'flex',
              marginBottom: '16px',
            }}
          >
            <span style={{ color: '#171b15', marginRight: '16px' }}>Privacy</span>
            <span style={{ color: '#806521' }}>Policy</span>
          </div>
          <div style={{ fontSize: '21px', lineHeight: 1.5, color: '#4f554d', display: 'flex' }}>
            Clear standards on how Shiva Enterprise collects, handles, and protects inquiry details shared through our website and direct contact channels.
          </div>
        </div>

        <div style={{ display: 'flex', gap: '16px', paddingTop: '20px', borderTop: '1px solid #e4ddca' }}>
          {[
            { n: '01', lbl: 'Inquiry Data Protection' },
            { n: '02', lbl: 'Transparent Communication' },
            { n: '15+ Yrs', lbl: 'Trusted Machinery Dealer' },
          ].map((item) => (
            <div
              key={item.lbl}
              style={{
                padding: '12px 20px',
                borderRadius: '12px',
                background: '#ffffff',
                border: '1px solid #e4ddca',
                fontSize: '15px',
                fontWeight: 600,
                color: '#171b15',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <span style={{ color: '#806521', fontWeight: 700, marginRight: '8px' }}>{item.n}</span>
              <span>{item.lbl}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // TERMS & CONDITIONS: Minimalist Obsidian & Brass Charter Card
  return (
    <div
      style={{
        width: '1200px',
        height: '630px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative',
        background: 'linear-gradient(135deg, #0d100c 0%, #151a13 60%, #1a1f16 100%)',
        padding: '48px 60px',
        fontFamily: 'Plus Jakarta Sans',
        color: '#fafaf7',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: '16px',
          left: '16px',
          right: '16px',
          bottom: '16px',
          borderRadius: '22px',
          border: '1px solid rgba(245, 207, 115, 0.28)',
          display: 'flex',
        }}
      />
      <OgOrbitalWatermark right={50} bottom={-55} opacity={0.2} />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <LogoPlaque logoDataUri={logoDataUri} tone="dark" />
        <div
          style={{
            padding: '10px 18px',
            borderRadius: '999px',
            background: 'rgba(248, 198, 37, 0.16)',
            border: '1px solid rgba(245, 207, 115, 0.48)',
            color: '#f5cf73',
            fontSize: '12px',
            fontWeight: 700,
            letterSpacing: '0.09em',
            textTransform: 'uppercase',
            display: 'flex',
          }}
        >
          15+ Years Experience · Gujarat, India
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', width: '860px' }}>
        <div
          style={{
            fontSize: '13px',
            fontWeight: 700,
            letterSpacing: '0.15em',
            textTransform: 'uppercase',
            color: '#f5cf73',
            marginBottom: '14px',
            display: 'flex',
          }}
        >
          Using This Website
        </div>
        <div
          style={{
            fontFamily: 'Outfit',
            fontSize: '64px',
            fontWeight: 700,
            lineHeight: 1.05,
            letterSpacing: '-0.035em',
            display: 'flex',
            marginBottom: '16px',
          }}
        >
          <span style={{ color: '#fafaf7', marginRight: '16px' }}>Terms &amp;</span>
          <span style={{ color: '#f5cf73' }}>Conditions</span>
        </div>
        <div style={{ fontSize: '21px', lineHeight: 1.5, color: '#cfd2c8', display: 'flex' }}>
          Official website usage, product listing accuracy, written quotations, and delivery terms for Shiva Enterprise Pvt. Ltd.
        </div>
      </div>

      <div style={{ display: 'flex', gap: '16px', paddingTop: '20px', borderTop: '1px solid rgba(245, 207, 115, 0.22)' }}>
        {[
          { n: '01', lbl: 'Written Quotation Terms' },
          { n: '02', lbl: 'Verified Availability' },
          { n: '15+ Yrs', lbl: 'Fair & Ethical Deals' },
        ].map((item) => (
          <div
            key={item.lbl}
            style={{
              padding: '12px 20px',
              borderRadius: '12px',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(245, 207, 115, 0.24)',
              fontSize: '15px',
              fontWeight: 600,
              color: '#fafaf7',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <span style={{ color: '#f5cf73', fontWeight: 700, marginRight: '8px' }}>{item.n}</span>
            <span>{item.lbl}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export interface ProductOgTemplateProps {
  title: string;
  brandName?: string | null;
  categoryName?: string | null;
  horsepower?: string | null;
  variant?: string | null;
  seriesName?: string | null;
  summary: string;
  photo: ResolvedOgPhoto;
  logoDataUri: string;
}

export function renderProductOgTemplate({
  title,
  brandName,
  categoryName,
  horsepower,
  variant,
  seriesName,
  summary,
  photo,
  logoDataUri,
}: ProductOgTemplateProps) {
  const displayTitle = clampText(title, 54);
  const titleFontSize = titleSizeForLength(displayTitle.length, 54);
  const eyebrow = [brandName, categoryName].filter(Boolean).join(' · ') || 'Machinery Model';
  const hpLabel = horsepower
    ? (/\bhp\b/i.test(horsepower) ? horsepower.trim() : `${horsepower.trim()} HP`)
    : null;

  const chips = [
    hpLabel ? { label: 'Engine Power', value: hpLabel } : null,
    variant ? { label: 'Configuration', value: clampText(variant, 18) } : null,
    seriesName ? { label: 'Series', value: clampText(seriesName, 18) } : null,
  ].filter((item): item is { label: string; value: string } => item !== null);

  if (chips.length < 3) {
    chips.push({ label: 'Experience', value: '15+ Years' });
  }
  if (chips.length < 3) {
    chips.push({ label: 'Quality', value: '100% Genuine' });
  }

  return (
    <div
      style={{
        width: '1200px',
        height: '630px',
        display: 'flex',
        position: 'relative',
        background: 'linear-gradient(132deg, #0d100c 0%, #141912 55%, #1a1f16 100%)',
        padding: '38px 46px',
        fontFamily: 'Plus Jakarta Sans',
        color: '#fafaf7',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: '14px',
          left: '14px',
          right: '14px',
          bottom: '14px',
          borderRadius: '22px',
          border: '1px solid rgba(245, 207, 115, 0.24)',
          display: 'flex',
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: '14px',
          left: '60px',
          width: '190px',
          height: '3px',
          background: 'linear-gradient(90deg, #f8c625 0%, #f5cf73 70%, transparent 100%)',
          display: 'flex',
        }}
      />
      <OgOrbitalWatermark right={420} bottom={-85} opacity={0.18} />

      <div
        style={{
          width: '612px',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          paddingRight: '32px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          <LogoPlaque logoDataUri={logoDataUri} tone="dark" />
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '9px 16px',
              borderRadius: '999px',
              background: 'rgba(248, 198, 37, 0.14)',
              border: '1px solid rgba(245, 207, 115, 0.48)',
              color: '#f5cf73',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
            }}
          >
            15+ Years Experience
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              marginBottom: '12px',
              color: '#f5cf73',
              fontSize: '13px',
              fontWeight: 700,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
            }}
          >
            <div style={{ width: '22px', height: '2px', background: '#f8c625', marginRight: '10px', display: 'flex' }} />
            {clampText(eyebrow, 42)}
          </div>

          <div
            style={{
              fontFamily: 'Outfit',
              fontSize: `${titleFontSize}px`,
              fontWeight: 700,
              lineHeight: 1.06,
              letterSpacing: '-0.03em',
              color: '#fafaf7',
              marginBottom: '14px',
              display: 'flex',
            }}
          >
            {displayTitle}
          </div>

          <div style={{ fontSize: '18px', lineHeight: 1.48, color: '#cfd2c8', display: 'flex' }}>
            {clampText(summary, 118)}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', width: '100%' }}>
          {chips.slice(0, 3).map((chip) => (
            <div
              key={chip.label}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                padding: '12px 15px',
                borderRadius: '14px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(245, 207, 115, 0.25)',
              }}
            >
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#c7cabf',
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  marginBottom: '4px',
                }}
              >
                {chip.label}
              </span>
              <span style={{ fontFamily: 'Outfit', fontSize: '21px', fontWeight: 700, color: '#f5cf73' }}>
                {chip.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          width: '496px',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: '20px',
          overflow: 'hidden',
          border: '1.5px solid rgba(245, 207, 115, 0.36)',
          background: photo.isFallback
            ? '#171b15'
            : 'linear-gradient(155deg, #ffffff 0%, #f5f1e8 100%)',
          position: 'relative',
        }}
      >
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: photo.isFallback ? '0px' : '24px 24px 72px 24px',
            overflow: 'hidden',
            borderRadius: '18px',
          }}
        >
          <img
            src={photo.dataUri}
            alt={displayTitle}
            style={{
              width: '100%',
              height: '100%',
              objectFit: photo.isFallback ? 'cover' : 'contain',
              borderRadius: photo.isFallback ? '18px' : '0px',
            }}
          />
        </div>

        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            padding: '16px 20px',
            background: 'linear-gradient(180deg, rgba(13, 16, 12, 0.72) 0%, rgba(13, 16, 12, 0.94) 100%)',
            borderTop: '1px solid rgba(245, 207, 115, 0.25)',
            borderBottomLeftRadius: '18px',
            borderBottomRightRadius: '18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span style={{ fontFamily: 'Outfit', fontSize: '16px', fontWeight: 600, color: '#fafaf7' }}>
            Specs · Images · Direct Quote
          </span>
          <span
            style={{
              padding: '5px 12px',
              borderRadius: '999px',
              background: '#f8c625',
              color: '#171b15',
              fontSize: '11px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
            }}
          >
            Gujarat Export
          </span>
        </div>
      </div>
    </div>
  );
}

export interface CatalogOgTemplateProps {
  title: string;
  accent: string;
  eyebrow: string;
  description: string;
  modelCountLabel: string;
  photo: ResolvedOgPhoto;
  logoDataUri: string;
}

export function renderCatalogOgTemplate({
  title,
  accent,
  eyebrow,
  description,
  modelCountLabel,
  photo,
  logoDataUri,
}: CatalogOgTemplateProps) {
  const displayTitle = clampText(title, 34);
  const displayAccent = clampText(accent, 34);
  const titleSize = titleSizeForLength(Math.max(displayTitle.length, displayAccent.length), 52);

  return (
    <div style={{ width: '1200px', height: '630px', display: 'flex', background: '#fafaf7', fontFamily: 'Plus Jakarta Sans', position: 'relative' }}>
      <div
        style={{
          width: '638px',
          height: '100%',
          padding: '40px 44px 40px 52px',
          background: 'linear-gradient(158deg, #ffffff 0%, #fafaf7 55%, #f4efe3 100%)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '4px',
            background: 'linear-gradient(90deg, #f8c625 0%, #d5ae58 75%, transparent 100%)',
            display: 'flex',
          }}
        />
        <OgOrbitalWatermark right={-85} bottom={-85} opacity={0.2} stroke="#b28a38" />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <LogoPlaque logoDataUri={logoDataUri} tone="light" />
          <div
            style={{
              padding: '9px 15px',
              borderRadius: '999px',
              background: '#f5f1e8',
              border: '1px solid #d5ae58',
              color: '#6b5218',
              fontSize: '12px',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              display: 'flex',
            }}
          >
            15+ Years Experience
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              fontSize: '12.5px',
              fontWeight: 700,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: '#806521',
              marginBottom: '12px',
              display: 'flex',
            }}
          >
            {clampText(eyebrow, 42)}
          </div>

          <div
            style={{
              fontFamily: 'Outfit',
              fontSize: `${titleSize}px`,
              fontWeight: 700,
              lineHeight: 1.05,
              letterSpacing: '-0.03em',
              color: '#171b15',
              display: 'flex',
              flexDirection: 'column',
              marginBottom: '14px',
            }}
          >
            <span>{displayTitle}</span>
            <span style={{ color: '#806521' }}>{displayAccent}</span>
          </div>

          <div style={{ fontSize: '18px', lineHeight: 1.48, color: '#4f554d', display: 'flex' }}>
            {clampText(description, 118)}
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', paddingTop: '14px', borderTop: '1px solid #e4ddca' }}>
          <div
            style={{
              flex: 1,
              padding: '10px 14px',
              borderRadius: '12px',
              background: '#ffffff',
              border: '1px solid #e4ddca',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <span style={{ fontFamily: 'Outfit', fontSize: '20px', fontWeight: 700, color: '#806521' }}>
              {modelCountLabel}
            </span>
            <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#4f554d' }}>Catalog Selection</span>
          </div>
          <div
            style={{
              flex: 1,
              padding: '10px 14px',
              borderRadius: '12px',
              background: '#ffffff',
              border: '1px solid #e4ddca',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <span style={{ fontFamily: 'Outfit', fontSize: '20px', fontWeight: 700, color: '#806521' }}>
              15+ Years
            </span>
            <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#4f554d' }}>Authorized Dealer</span>
          </div>
          <div
            style={{
              flex: 1,
              padding: '10px 14px',
              borderRadius: '12px',
              background: '#ffffff',
              border: '1px solid #e4ddca',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <span style={{ fontFamily: 'Outfit', fontSize: '20px', fontWeight: 700, color: '#806521' }}>
              100%
            </span>
            <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#4f554d' }}>Genuine Spares</span>
          </div>
        </div>
      </div>

      <div
        style={{
          width: '562px',
          height: '100%',
          background: '#0f120e',
          padding: '28px',
          borderLeft: '3px solid #d5ae58',
          display: 'flex',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            borderRadius: '20px',
            overflow: 'hidden',
            border: '1px solid rgba(245, 207, 115, 0.36)',
            background: photo.isFallback ? '#171b15' : '#ffffff',
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <img
            src={photo.dataUri}
            alt={displayTitle}
            style={{
              width: '100%',
              height: '100%',
              objectFit: photo.isFallback ? 'cover' : 'contain',
              padding: photo.isFallback ? '0px' : '20px 20px 76px 20px',
              borderRadius: photo.isFallback ? '18px' : '0px',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              padding: '18px 22px',
              background: 'linear-gradient(180deg, rgba(15, 18, 14, 0.72) 0%, rgba(15, 18, 14, 0.94) 100%)',
              borderBottomLeftRadius: '18px',
              borderBottomRightRadius: '18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ fontFamily: 'Outfit', fontSize: '18px', fontWeight: 700, color: '#fafaf7' }}>
              Shiva Enterprise · Gujarat
            </span>
            <span
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                background: 'rgba(248, 198, 37, 0.16)',
                border: '1px solid rgba(245, 207, 115, 0.45)',
                color: '#f5cf73',
                fontSize: '11px',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
              }}
            >
              Get Quote
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export interface BlogOgTemplateProps {
  title: string;
  summary: string;
  categoryLabel: string;
  readMinutes: number;
  publisher?: string | null;
  photo: ResolvedOgPhoto;
  logoDataUri: string;
}

export function renderBlogOgTemplate({
  title,
  summary,
  categoryLabel,
  readMinutes,
  publisher,
  photo,
  logoDataUri,
}: BlogOgTemplateProps) {
  const displayTitle = clampText(title, 68);
  const titleFontSize = titleSizeForLength(displayTitle.length, 48);

  return (
    <div
      style={{
        width: '1200px',
        height: '630px',
        display: 'flex',
        background: 'linear-gradient(142deg, #ffffff 0%, #fafaf7 55%, #f1ead8 100%)',
        padding: '40px 48px',
        fontFamily: 'Plus Jakarta Sans',
        position: 'relative',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '5px',
          background: 'linear-gradient(90deg, #f8c625 0%, #806521 60%, #171b15 100%)',
          display: 'flex',
        }}
      />

      <div
        style={{
          width: '610px',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          paddingRight: '34px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <LogoPlaque logoDataUri={logoDataUri} tone="light" />
          <div
            style={{
              padding: '9px 15px',
              borderRadius: '999px',
              background: '#171b15',
              color: '#f5cf73',
              fontSize: '11.5px',
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              display: 'flex',
            }}
          >
            15+ Years Field Expertise
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              fontSize: '12.5px',
              fontWeight: 700,
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: '#806521',
              marginBottom: '12px',
              display: 'flex',
            }}
          >
            {clampText(categoryLabel, 44)}
          </div>

          <div
            style={{
              fontFamily: 'Outfit',
              fontSize: `${titleFontSize}px`,
              fontWeight: 700,
              lineHeight: 1.09,
              letterSpacing: '-0.03em',
              color: '#171b15',
              marginBottom: '14px',
              display: 'flex',
            }}
          >
            {displayTitle}
          </div>

          <div style={{ fontSize: '17.5px', lineHeight: 1.48, color: '#4f554d', display: 'flex' }}>
            {clampText(summary, 128)}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', paddingTop: '14px', borderTop: '1px solid #dfd7c4' }}>
          <div
            style={{
              padding: '8px 14px',
              borderRadius: '999px',
              background: '#ffffff',
              border: '1px solid #ddd3ba',
              fontSize: '13px',
              fontWeight: 700,
              color: '#806521',
              display: 'flex',
            }}
          >
            Machinery Journal
          </div>
          <div
            style={{
              padding: '8px 14px',
              borderRadius: '999px',
              background: '#ffffff',
              border: '1px solid #ddd3ba',
              fontSize: '13px',
              fontWeight: 600,
              color: '#171b15',
              display: 'flex',
            }}
          >
            {readMinutes} min read
          </div>
          {publisher ? (
            <div
              style={{
                padding: '8px 14px',
                borderRadius: '999px',
                background: '#ffffff',
                border: '1px solid #ddd3ba',
                fontSize: '13px',
                fontWeight: 600,
                color: '#4f554d',
                display: 'flex',
              }}
            >
              {clampText(publisher, 24)}
            </div>
          ) : null}
        </div>
      </div>

      <div
        style={{
          width: '494px',
          height: '100%',
          borderRadius: '20px',
          overflow: 'hidden',
          border: '1.5px solid #d5ae58',
          background: '#171b15',
          position: 'relative',
          display: 'flex',
        }}
      >
        <img src={photo.dataUri} alt={displayTitle} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '18px' }} />
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            padding: '18px 22px',
            background: 'linear-gradient(180deg, transparent 0%, rgba(15, 18, 14, 0.9) 100%)',
            borderBottomLeftRadius: '18px',
            borderBottomRightRadius: '18px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span style={{ fontFamily: 'Outfit', fontSize: '16px', fontWeight: 700, color: '#fafaf7' }}>
            Shiva Enterprise · Gujarat
          </span>
          <span
            style={{
              padding: '5px 11px',
              borderRadius: '999px',
              background: '#f8c625',
              color: '#171b15',
              fontSize: '11px',
              fontWeight: 700,
              textTransform: 'uppercase',
            }}
          >
            Read Guide
          </span>
        </div>
      </div>
    </div>
  );
}
