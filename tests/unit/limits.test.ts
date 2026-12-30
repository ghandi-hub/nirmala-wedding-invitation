import { it, expect } from 'vitest';
import { createLimiter } from '../../src/lib/server/security/limits';

it('bounds unique clients, enforces quotas and reclaims expired buckets', () => {
  const allow = createLimiter(2,1000,2);
  expect(allow('a',0)).toBe(true);
  expect(allow('a',2)).toBe(true);
  expect(allow('a',3)).toBe(false);
  expect(allow('b',4)).toBe(true);
  expect(allow('c',5)).toBe(false);
  expect(allow('c',1000)).toBe(true);
  expect(allow('b',1001)).toBe(true);
});
