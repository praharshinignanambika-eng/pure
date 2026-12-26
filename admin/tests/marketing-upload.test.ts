import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMarketingImageType,
  isAuthorizedMarketingUpload,
  makeMarketingImagePath,
  MAX_MARKETING_IMAGE_BYTES,
} from '../app/services/marketing-upload';

test('marketing upload authorization requires a configured exact bearer secret', () => {
  assert.equal(isAuthorizedMarketingUpload('Bearer abc.DEF_123', 'abc.DEF_123'), true);
  assert.equal(isAuthorizedMarketingUpload('Bearer wrong', 'abc.DEF_123'), false);
  assert.equal(isAuthorizedMarketingUpload('Bearer abc.DEF_123', undefined), false);
  assert.equal(isAuthorizedMarketingUpload('abc.DEF_123', 'abc.DEF_123'), false);
});

test('marketing upload accepts only supported raster image types', () => {
  assert.equal(getMarketingImageType('image/jpeg'), 'image/jpeg');
  assert.equal(getMarketingImageType('image/png; charset=binary'), 'image/png');
  assert.equal(getMarketingImageType('image/webp'), 'image/webp');
  assert.equal(getMarketingImageType('image/svg+xml'), null);
});

test('marketing upload paths are deterministic per product, day and image content', () => {
  const image = Buffer.from('fixture image bytes');
  const first = makeMarketingImagePath('PF-01/01', '2026-12-26', image, 'image/jpeg');
  const same = makeMarketingImagePath('PF-01/01', '2026-12-26', image, 'image/jpeg');
  const differentDay = makeMarketingImagePath('PF-01/01', '2026-12-27', image, 'image/jpeg');
  assert.equal(first, same);
  assert.notEqual(first, differentDay);
  assert.match(first, /^daily\/2026-12-26\/pf-0101-[a-f0-9]{24}\.jpg$/);
  assert.throws(() => makeMarketingImagePath('bad', '20261226', image, 'image/jpeg'));
  assert.equal(MAX_MARKETING_IMAGE_BYTES, 4 * 1024 * 1024);
});
