import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { products, categories } from '../../shared/catalog';

describe('PUREFLOW seeded catalog and product photography', () => {
  it('contains at least 50 products with unique IDs and SKUs across all requested categories', () => {
    assert.ok(products.length >= 50);
    assert.equal(categories.length, 12);
    assert.equal(new Set(products.map(p => p.id)).size, products.length);
    assert.equal(new Set(products.map(p => p.sku)).size, products.length);
    assert.ok(categories.includes('UF Purifiers'));
    assert.ok(categories.includes('Commercial Purifiers'));
  });
  it('assigns a distinct optimized image asset to every catalog SKU', () => {
    const hashes = new Set<string>();
    for (const product of products) {
      const file = resolve(__dirname, '../../mobile/assets/products', `${product.id}.webp`);
      assert.ok(existsSync(file), `missing image for ${product.id} (${product.name})`);
      const bytes = readFileSync(file);
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', `invalid WebP asset for ${product.id}`);
      hashes.add(createHash('sha256').update(bytes).digest('hex'));
    }
    assert.equal(hashes.size, products.length, 'each SKU needs its own image file');
  });
});
