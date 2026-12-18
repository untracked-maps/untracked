import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { lastValueFrom, map, type Observable, of, timer } from 'rxjs';
import {
  type Account,
  type Ask,
  type Correcting,
  type Correction,
  changesOf,
  correctPlace,
  countOf,
  linesOf,
  type Place
} from './domain/correct-place';
import { correctedPlace } from './domain/corrected-place';
import type { Lines } from './domain/typed-lines';

type CorrectWorld = World & {
  checked?: string;
  place?: Place;
  changes?: Lines;
  account?: Account | undefined;
  conflict?: boolean;
  kept?: Correction;
  asked?: number;
  correcting?: Correcting;
  opened?: Place;
  reads?: readonly Read[];
  correctedName?: string;
};

type Read = { readonly kept: string; readonly read: string };

const NOW = new Date('2026-12-18T12:00:00Z');

const HOUR_IN_MILLISECONDS = 3_600_000;

const PLACE: Place = { id: 'cafe-des-lilas', name: 'Café des Lilas' };

const placeOf = (world: CorrectWorld): Place => world.place ?? PLACE;

const servedBy = (world: CorrectWorld, delay: number): Parameters<typeof correctPlace>[0] => ({
  sendCorrection: (_id: string, correction: Correction): Observable<'sent' | 'conflict'> => {
    world.asked = (world.asked ?? 0) + 1;
    if (world.conflict === true) {
      return of('conflict');
    }
    world.kept = correction;
    return timer(delay).pipe(map(() => 'sent' as const));
  },
  keptCorrection: (): Observable<Correction | undefined> => of(world.kept),
  account: (): Observable<Account | undefined> => of(world.account),
  now: (): Date => NOW
});

const sent = async (world: CorrectWorld, asks: readonly Ask[], delay = 0): Promise<void> => {
  world.correcting = await lastValueFrom(correctPlace(servedBy(world, delay))({ asked: of(...asks) }));
};

Given('a place whose phone is {string}', function aPlaceWhosePhoneIs(this: CorrectWorld, phone: string) {
  this.place = { ...PLACE, phone };
});

When('the visitor corrects the phone to {string}', function theVisitorCorrectsThePhone(this: CorrectWorld, phone: string) {
  this.changes = { ...this.changes, phone };
});

When('the visitor corrects the name to {string}', function theVisitorCorrectsTheName(this: CorrectWorld, name: string) {
  this.changes = { ...this.changes, name };
});

Then(/^the visitor sends (?<count>\d+) corrections?$/u, function theVisitorSends(this: CorrectWorld, count: string) {
  const place = placeOf(this);
  assert.equal(countOf(changesOf(linesOf(place), { ...linesOf(place), ...this.changes })), Number(count));
});

Given('the visitor is signed in to OpenStreetMap', function theVisitorIsSignedIn(this: CorrectWorld) {
  this.account = { displayName: 'Hérisson des Lilas' };
});

Given('the visitor is signed out of OpenStreetMap', function theVisitorIsSignedOut(this: CorrectWorld) {
  this.account = undefined;
});

Given('someone else changed the place meanwhile', function someoneElseChanged(this: CorrectWorld) {
  this.conflict = true;
});

const NEW_NAME: Ask = { id: PLACE.id, changes: { name: 'Café des Lilas et du Canal' } };

When('the visitor sends a new name for the place', async function theVisitorSendsNewName(this: CorrectWorld) {
  await sent(this, [NEW_NAME]);
});

When('the visitor sends a new name twice while it is sent', async function theVisitorSendsTwice(this: CorrectWorld) {
  await sent(this, [NEW_NAME, NEW_NAME], 10);
});

When('the visitor sends the phone {string}', async function theVisitorSendsThePhone(this: CorrectWorld, phone: string) {
  await sent(this, [{ id: PLACE.id, changes: { phone } }]);
  this.opened = correctedPlace(PLACE, this.kept, NOW);
});

Then('the correction is sent', function theCorrectionIsSent(this: CorrectWorld) {
  assert.equal(this.correcting?.status, 'sent');
});

Then('the correction is not sent, for want of an account', function theCorrectionIsNotSent(this: CorrectWorld) {
  assert.equal(this.correcting?.status, 'signed out');
});

Then('OpenStreetMap is asked once', function theServiceIsAskedOnce(this: CorrectWorld) {
  assert.equal(this.asked, 1);
});

Then('the visitor is told of the conflict', function theVisitorIsToldOfTheConflict(this: CorrectWorld) {
  assert.equal(this.correcting?.status, 'conflict');
});

Given(
  /^the visitor corrected the name to "(?<name>[^"]+)" (?<hours>\d+) hours ago$/u,
  function theVisitorCorrectedTheName(this: CorrectWorld, name: string, hours: string) {
    this.kept = {
      dateModified: new Date(NOW.getTime() - Number(hours) * HOUR_IN_MILLISECONDS).toISOString(),
      changes: { name }
    };
  }
);

Then(
  'the place is named {string} with the phone {string}',
  function thePlaceIsNamedWithThePhone(this: CorrectWorld, name: string, phone: string) {
    assert.deepEqual([this.opened?.name, this.opened?.phone], [name, phone]);
  }
);
