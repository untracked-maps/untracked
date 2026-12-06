import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { fakeHeading } from './fake-heading';

describe('the fake heading', () => {
  it('faces north-east, at 60 degrees', async () => {
    expect(await firstValueFrom(fakeHeading())).toBe(60);
  });
});
