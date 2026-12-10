import { describe, expect, it } from 'vitest';
import { buildQueryString, buildUrl, interpolatePath } from '../src/url';

describe('interpolatePath', () => {
  it('replaces and encodes path params', () => {
    expect(
      interpolatePath('/accounts/:id/movements/:movementId', { id: 'a b', movementId: 7 }),
    ).toBe('/accounts/a%20b/movements/7');
  });

  it('throws when a path param is missing', () => {
    expect(() => interpolatePath('/accounts/:id')).toThrow(
      'Missing value for path parameter ":id" in "/accounts/:id"',
    );
  });
});

describe('buildQueryString', () => {
  it('skips null and undefined values', () => {
    expect(buildQueryString({ page: 1, active: true, q: null, sort: undefined })).toBe(
      '?page=1&active=true',
    );
  });

  it('returns an empty string when there is nothing to send', () => {
    expect(buildQueryString({})).toBe('');
  });
});

describe('buildUrl', () => {
  it.each([
    ['https://api.test/v1', '/accounts'],
    ['https://api.test/v1/', 'accounts'],
    ['https://api.test/v1//', '//accounts'],
  ])('joins %s and %s with a single slash', (base, path) => {
    expect(buildUrl(base, path)).toBe('https://api.test/v1/accounts');
  });

  it('combines path params and query', () => {
    expect(
      buildUrl('https://api.test', '/accounts/:id', { id: 'ACC-1' }, { expand: 'owner' }),
    ).toBe('https://api.test/accounts/ACC-1?expand=owner');
  });
});
