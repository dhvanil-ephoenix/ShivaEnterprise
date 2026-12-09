export const gujaratiPages: Record<string, { title: string; description: string; imageUrl: string; imageAlt: string }> = {
  '/': {
    title: 'શિવા એન્ટરપ્રાઇઝ | ખેતી અને બાંધકામનાં મશીનો',
    description: 'ટ્રેક્ટર, એક્સકેવેટર અને અન્ય મશીનોનાં મોડલ જુઓ અને ક્વોટેશન માટે પૂછપરછ કરો.',
    imageUrl: '/og/page/gu-home',
    imageAlt: 'શિવા એન્ટરપ્રાઇઝ — ૧૫+ વર્ષનો અનુભવ | ખેતી અને બાંધકામનાં મશીનો',
  },
  '/about': {
    title: 'અમારી કંપની અને મશીનરી સેવાઓ વિશે | શિવા એન્ટરપ્રાઇઝ',
    description: 'શિવા એન્ટરપ્રાઇઝ અને ખેતી તથા બાંધકામનાં સાધનો માટેની અમારી સેવાઓ વિશે જાણો.',
    imageUrl: '/og/page/gu-about',
    imageAlt: 'શિવા એન્ટરપ્રાઇઝ વિશે — ૧૫+ વર્ષનો મશીનરી વિશ્વાસ',
  },
  '/contact': {
    title: 'મશીનરીના ભાવ અને ઉપલબ્ધતા માટે સંપર્ક | શિવા એન્ટરપ્રાઇઝ',
    description: 'મોડલ, ઉપલબ્ધતા કે ભાવ વિશે પૂછપરછ કરવા શિવા એન્ટરપ્રાઇઝની ટીમનો સંપર્ક કરો.',
    imageUrl: '/og/page/gu-contact',
    imageAlt: 'શિવા એન્ટરપ્રાઇઝ સંપર્ક — મશીનરી ભાવ અને પૂછપરછ',
  },
};

export function gujaratiPath(path: string) {
  return path === '/' ? '/gu' : '/gu' + path;
}
