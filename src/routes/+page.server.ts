import { FAKE_ZONE } from '#configuration/fake-zone';
import type { Located } from '#features/map/abilities/locate-me/domain/locate-me';
import { fakePosition } from '#features/map/abilities/locate-me/implementation/in-memory/fake-position';
import type { Zone } from '#features/places/abilities/show-opening-hours/domain/hours-place';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = (): { readonly position: Located; readonly zone: Zone } => ({
  position: fakePosition(),
  zone: { region: FAKE_ZONE.region, timeZone: FAKE_ZONE.timeZone }
});
