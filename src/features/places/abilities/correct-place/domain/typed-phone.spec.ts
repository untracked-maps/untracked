import { describe, expect, it } from 'vitest';
import { checkedPhone } from './typed-phone';

describe('a typed phone number', () => {
  it.each([
    { typed: '01.45.51.00.00', kept: { status: 'checked', value: '+33 1 45 51 00 00' } },
    { typed: '+44 20 7946 0958', kept: { status: 'checked', value: '+44 20 7946 0958' } },
    { typed: '01 45', kept: { status: 'refused', why: 'phone' } },
    { typed: 'lilas', kept: { status: 'refused', why: 'phone' } },
    { typed: ' ', kept: { status: 'refused', why: 'empty' } }
  ])('$typed is kept as $kept', ({ typed, kept }) => {
    expect(checkedPhone(typed)).toEqual(kept);
  });
});
