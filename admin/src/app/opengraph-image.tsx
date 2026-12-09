import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const logoDataUrl = `data:image/png;base64,${readFileSync(
  join(process.cwd(), 'public/brand/shiva-logo.png')
).toString('base64')}`;

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 32,
          backgroundColor: '#fafaf9',
          backgroundImage: 'radial-gradient(circle at 25% 15%, #fdf3d7 0%, #fafaf9 55%)'
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoDataUrl} width={360} height={152} alt='' />
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12
          }}
        >
          <div style={{ fontSize: 56, fontWeight: 700, color: '#18181b' }}>
            Shiva Enterprise
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
