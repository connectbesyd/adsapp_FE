import { describe, expect, it } from 'vitest';
import { parseItemsCsv } from './csv';

describe('parseItemsCsv', () => {
  it('reads rows, rupees to paise, quoted commas and stock words', () => {
    const { rows, error } = parseItemsCsv(
      'name,price,offer_price,category,description,in_stock\n"Kurti, cotton",699,499,Kurtis,"Size S, M",yes\nSaree,"₹4,599",,Sarees,,no\n',
    );
    expect(error).toBeNull();
    expect(rows).toEqual([
      { name: 'Kurti, cotton', price: 69900, offerPrice: 49900, category: 'Kurtis', description: 'Size S, M', inStock: true },
      { name: 'Saree', price: 459900, offerPrice: null, category: 'Sarees', description: null, inStock: false },
    ]);
  });

  it('needs name and price columns', () => {
    expect(parseItemsCsv('title,cost\nA,1').error).toMatch(/first row must have/);
  });

  it('leaves bad prices for the server to reject (NaN, not a guess)', () => {
    expect(parseItemsCsv('name,price\nA,abc').rows[0]!.price).toBeNaN();
  });
});
