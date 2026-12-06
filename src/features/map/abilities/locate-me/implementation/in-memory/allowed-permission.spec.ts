import { firstValueFrom } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { allowedPermission } from './allowed-permission';

describe('the permission of the fake position', () => {
  it('is always allowed', async () => {
    expect(await firstValueFrom(allowedPermission())).toBe('granted');
  });
});
