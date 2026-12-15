import { firstValueFrom, Subject, take, toArray } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { deviceVoice } from './device-voice';

type Installed = { readonly lang: string; readonly localService: boolean; readonly name: string };

type Said = { readonly sentence: string; readonly voice: string };

type Device = {
  readonly said: Said[];
  readonly cancels: number[];
  readonly installed: Subject<readonly Installed[]>;
  readonly voice: ReturnType<typeof deviceVoice<Said, Installed>>;
};

const LOCAL_FRENCH: Installed = { lang: 'fr-FR', localService: true, name: 'Amélie' };
const ONLINE_FRENCH: Installed = { lang: 'fr-FR', localService: false, name: 'Google français' };
const LOCAL_ENGLISH: Installed = { lang: 'en-GB', localService: true, name: 'Daniel' };
const UNNAMED: Installed = { lang: '', localService: true, name: 'Unnamed' };
const ANDROID_FRENCH: Installed = { lang: 'fr_FR', localService: true, name: 'French France' };

const deviceWith = (voices: readonly Installed[], locale = 'fr', refused = false): Device => {
  const said: Said[] = [];
  const cancels: number[] = [];
  const installed = new Subject<readonly Installed[]>();
  const current = new Map([['voices', voices]]);
  const listeners = new Map<string, Set<() => void>>();
  installed.subscribe((now) => {
    current.set('voices', now);
    [...(listeners.get('voiceschanged') ?? [])].map((listener) => listener());
  });
  const voice = deviceVoice<Said, Installed>(
    {
      getVoices: () => current.get('voices') ?? [],
      speak: (utterance): void => {
        said.push(utterance);
      },
      cancel: (): void => {
        cancels.push(said.length);
      },
      addEventListener: (type, listener): void => {
        listeners.set(type, new Set([...(listeners.get(type) ?? []), listener]));
      },
      removeEventListener: (type, listener): void => {
        listeners.get(type)?.delete(listener);
      }
    },
    (sentence, { name }) => {
      if (refused) {
        throw new TypeError('not a voice of the browser');
      }
      return { sentence, voice: name };
    },
    locale
  );
  return { said, cancels, installed, voice };
};

const voicedOn = (voices: readonly Installed[], locale?: string): Promise<boolean> =>
  firstValueFrom(deviceWith(voices, locale).voice.voiced());

const saidBy = (voices: readonly Installed[]): readonly Said[] => {
  const device = deviceWith(voices);
  device.voice.speak('Tournez à droite.').subscribe();
  return device.said;
};

const toldWhile = (voices: readonly Installed[], ...changes: (readonly Installed[])[]): Promise<readonly boolean[]> => {
  const device = deviceWith(voices);
  const told = firstValueFrom(device.voice.voiced().pipe(take(2), toArray()));
  changes.map((change) => device.installed.next(change));
  return told;
};

const silent = deviceVoice<Said, Installed>(undefined, (sentence) => ({ sentence, voice: '' }), 'fr');

describe('the voice of the device', () => {
  it('speaks with a voice installed on the device in the language of the page', async () => {
    expect(await voicedOn([LOCAL_FRENCH])).toBe(true);
  });

  it('never speaks with an online voice', async () => {
    expect(await voicedOn([ONLINE_FRENCH])).toBe(false);
  });

  it('needs a voice of the language of the page', async () => {
    expect(await voicedOn([LOCAL_ENGLISH])).toBe(false);
  });

  it('reads a language tag written with an underscore', async () => {
    expect(await voicedOn([ANDROID_FRENCH])).toBe(true);
  });

  it('passes over a voice whose language is not a language tag', () => {
    expect(saidBy([UNNAMED, LOCAL_FRENCH])).toStrictEqual([{ sentence: 'Tournez à droite.', voice: 'Amélie' }]);
  });

  it('reads the language of a page whose locale has a region', async () => {
    expect(await voicedOn([LOCAL_ENGLISH], 'en-US')).toBe(true);
  });
});

describe('the voices of the device', () => {
  it('tells when a voice is installed late', async () => {
    expect(await toldWhile([], [LOCAL_FRENCH])).toStrictEqual([false, true]);
  });

  it('tells nothing new when other voices arrive', async () => {
    expect(await toldWhile([LOCAL_FRENCH], [LOCAL_FRENCH, LOCAL_ENGLISH], [])).toStrictEqual([true, false]);
  });

  it('reads the sentence with the voice of the device', () => {
    expect(saidBy([ONLINE_FRENCH, LOCAL_ENGLISH, LOCAL_FRENCH])).toStrictEqual([
      { sentence: 'Tournez à droite.', voice: 'Amélie' }
    ]);
  });

  it('reads nothing without a voice of the device', () => {
    expect(saidBy([ONLINE_FRENCH])).toStrictEqual([]);
  });

  it('goes on when the browser refuses the sentence', () => {
    expect(deviceWith([LOCAL_FRENCH], 'fr', true).voice.speak('Tournez à droite.').subscribe().closed).toBe(false);
  });

  it('stops reading once the sentence is no longer wanted', () => {
    const device = deviceWith([LOCAL_FRENCH]);
    device.voice.speak('Tournez à droite.').subscribe().unsubscribe();
    expect(device.cancels).toStrictEqual([1]);
  });
});

describe('a browser without voices', () => {
  it('stays silent', async () => {
    expect(await firstValueFrom(silent.voiced())).toBe(false);
  });

  it('keeps the guidance going', () => {
    expect(silent.speak('Tournez à droite.').subscribe().closed).toBe(false);
  });
});
