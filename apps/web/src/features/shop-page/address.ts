import type { PublicShop } from '@adsapp/shared';
import { distance } from '@/lib/format';

export interface AddressText {
  /** "1.9 km away", or the place while the customer's location isn't known. */
  title: string;
  /** What is left of "Pallipad, Alappuzha" beside the title. */
  subtitle: string | null;
  /** "Near the temple". */
  landmark: string | null;
  /** The full address, a line each. */
  lines: string[];
}

/** Each part once: a town with its district's name isn't said twice ("Ernakulam, Ernakulam"). */
function join(parts: (string | null | undefined)[]): string {
  return [...new Set(parts.map((p) => p?.trim()).filter(Boolean))].join(', ');
}

/** Owners often write the word themselves: "Opposite the bus stand", "near KSRTC". */
const HAS_ITS_WORD = /^(near|next to|opp|opposite|behind|beside|above|below|in front|inside|at)\b/i;

/** What the address card says. */
export function addressText(
  shop: Pick<PublicShop, 'addressLine' | 'landmark' | 'place' | 'pincode'>,
  distanceM: number | null,
): AddressText {
  const { place } = shop;
  const landmark = shop.landmark?.trim();
  const area = join([place?.name, place?.district]);
  const [town, ...rest] = area ? area.split(', ') : [];
  return {
    title: distanceM !== null ? `${distance(distanceM)} away` : (town ?? 'Address'),
    subtitle: (distanceM !== null ? area : rest.join(', ')) || null,
    landmark: landmark ? (HAS_ITS_WORD.test(landmark) ? landmark : `Near ${landmark}`) : null,
    lines: [
      shop.addressLine?.trim(),
      join([place?.name, place?.district, place?.pincode ?? shop.pincode]),
    ].filter((line): line is string => !!line),
  };
}
