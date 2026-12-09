// Convert only explicit single measurements. Ranges, compound units and model codes retain their catalog text.
const units: Record<string, [number, string]> = {
  mm: [1, 'mm'], cm: [10, 'mm'], m: [1000, 'mm'],
  kg: [1, 'kg'], tonne: [1000, 'kg'], tonnes: [1000, 'kg'],
  l: [1, 'L'], ml: [0.001, 'L'],
  hp: [1, 'HP'], kw: [1.34102209, 'HP'],
};

export function comparableValue(source: string): string {
  const value = source.trim();
  const match = /^(\d+(?:\.\d+)?)\s*(mm|cm|m|kg|tonnes?|ml|l|hp|kw)$/i.exec(value);
  if (!match) return value;
  const [factor, unit] = units[match[2].toLowerCase()];
  return Number((Number(match[1]) * factor).toFixed(4)) + ' ' + unit;
}
