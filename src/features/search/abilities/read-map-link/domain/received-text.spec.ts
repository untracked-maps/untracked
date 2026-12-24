import { NEVER, of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import type { SharedLink } from './linked-place';
import { readMapLink } from './read-map-link';

const PIN: SharedLink = { kind: 'pin', at: { latitude: 48.854_04, longitude: 2.332_63 } };

const SHORT = 'https://maps.app.goo.gl/AbCdEf123';

const receiving = (text: string, link?: SharedLink): unknown => {
  const seen: unknown[] = [];
  readMapLink({ loadLinkFinder: () => of(() => link) })({
    query: NEVER,
    entered: NEVER,
    received: of(text)
  }).received.subscribe((outcome) => {
    seen.push(outcome);
  });
  return seen;
};

describe('a text shared to the app', () => {
  it('opens what its link points to', () => {
    expect(receiving('Flore https://maps.apple.com/?ll=1,2', PIN)).toEqual([{ kind: 'opened', link: PIN }]);
  });

  it('is searched without a link', () => {
    expect(receiving('café de flore')).toEqual([{ kind: 'searched', text: 'café de flore' }]);
  });

  it.each([`Flore ${SHORT}`, `${SHORT} Flore`])('is searched for its words with a short link: %s', (text) => {
    expect(receiving(text, { kind: 'short' })).toEqual([{ kind: 'searched', text: 'Flore' }]);
  });

  it('is searched for its words with two links', () => {
    expect(receiving(`${SHORT} Flore HTTP://a.example/b`, { kind: 'short' })).toEqual([{ kind: 'searched', text: 'Flore' }]);
  });

  it('is a short link when it has no other word', () => {
    expect(receiving(SHORT, { kind: 'short' })).toEqual([{ kind: 'short' }]);
  });

  it.each(['maps.app.goo.gl/AbCdEf123', ' GOO.GL/maps/AbCdEf123', 'maps.apple/p/AbCdEf123 '])(
    'is a short link when it is written without its scheme: "%s"',
    (text) => {
      expect(receiving(text, { kind: 'short' })).toEqual([{ kind: 'short' }]);
    }
  );

  it('is searched for the name its link holds', () => {
    expect(receiving('Regardez https://maps.apple.com/?q=Flore', { kind: 'name', name: 'Flore' })).toEqual([
      { kind: 'searched', text: 'Flore' }
    ]);
  });
});
