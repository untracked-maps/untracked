import { BehaviorSubject, NEVER, Observable, of, Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { speakGuidance, type Voice } from './speak-guidance';

type Heard = { readonly voices: readonly Voice[]; readonly read: readonly string[]; readonly cut: readonly string[] };

type Scene = {
  readonly voiced?: Observable<boolean>;
  readonly kept?: boolean;
  readonly instructions?: Observable<string>;
  readonly toggles?: Observable<boolean>;
  readonly done?: Observable<void>;
};

const listened = ({ voiced = of(true), kept = true, instructions = NEVER, toggles = NEVER, done }: Scene): Heard => {
  const voices: Voice[] = [];
  const read: string[] = [];
  const cut: string[] = [];
  const speak = (sentence: string): Observable<never> =>
    new Observable<never>(() => {
      read.push(sentence);
      return (): void => {
        cut.push(sentence);
      };
    });
  const subscription = speakGuidance({ voiced: () => voiced, keptVoice: () => of(kept), speak })({
    instructions,
    toggles
  }).subscribe((voice) => {
    voices.push(voice);
  });
  done?.subscribe(() => subscription.unsubscribe());
  return { voices, read, cut };
};

describe('the voice of the guidance', () => {
  it('is on when the device has a voice and the visitor kept it on', () => {
    expect(listened({}).voices).toStrictEqual(['on']);
  });

  it('is off when the visitor muted it last time', () => {
    expect(listened({ kept: false }).voices).toStrictEqual(['off']);
  });

  it('is none without a voice of the language on the device', () => {
    expect(listened({ voiced: of(false) }).voices).toStrictEqual(['none']);
  });

  it('follows each choice of the visitor', () => {
    expect(listened({ toggles: of(false, true) }).voices).toStrictEqual(['on', 'off', 'on']);
  });

  it('tells the same voice once', () => {
    expect(listened({ toggles: of(true) }).voices).toStrictEqual(['on']);
  });

  it('reads each instruction', () => {
    expect(listened({ instructions: of('In 350 metres, turn left.', 'Turn right.') }).read).toStrictEqual([
      'In 350 metres, turn left.',
      'Turn right.'
    ]);
  });

  it('cuts an instruction once the next one comes', () => {
    expect(listened({ instructions: of('In 350 metres, turn left.', 'Turn right.') }).cut).toStrictEqual([
      'In 350 metres, turn left.'
    ]);
  });

  it('reads nothing while muted', () => {
    expect(listened({ kept: false, instructions: of('Turn right.') }).read).toStrictEqual([]);
  });

  it('stops reading when the guidance ends', () => {
    const done = new Subject<void>();
    const heard = listened({ instructions: new BehaviorSubject('Turn right.'), done });
    done.next();
    expect(heard.cut).toStrictEqual(['Turn right.']);
  });

  it('stops asking the device for voices when the guidance ends', () => {
    const done = new Subject<void>();
    const voiced = new BehaviorSubject(true);
    listened({ voiced, done });
    done.next();
    expect(voiced.observed).toBe(false);
  });
});
