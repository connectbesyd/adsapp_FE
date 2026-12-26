/** Chart colours: blue first, pink second (colour-blind safe together on light and dark cards). */
export const SERIES_1 = '#3862FD';
export const SERIES_2 = '#E5197A';

/**
 * Axis numbers in one unit for the whole axis, picked from its biggest value:
 * in full under 10,000, then K, L (lakh) and Cr (crore).
 */
export function axisFormat(max: number): (v: number) => string {
  const [size, unit] = max >= 1e7 ? [1e7, ' Cr'] : max >= 1e5 ? [1e5, ' L'] : max >= 1e4 ? [1e3, 'K'] : [1, ''];
  return (v) => (v === 0 ? '0' : `${(v / size).toLocaleString('en-IN', { maximumFractionDigits: 2 })}${unit}`);
}
