import {
  combineLatest,
  distinctUntilChanged,
  EMPTY,
  ignoreElements,
  map,
  merge,
  type Observable,
  shareReplay,
  switchMap,
  take
} from 'rxjs';

type Voice = 'none' | 'on' | 'off';

type SpeakGuidancePorts = {
  readonly voiced: () => Observable<boolean>;
  readonly keptVoice: () => Observable<boolean>;
  readonly speak: (sentence: string) => Observable<never>;
};

type SpeakGuidanceInputs = {
  readonly instructions: Observable<string>;
  readonly toggles: Observable<boolean>;
};

const voiceOf = ([voiced, on]: readonly [boolean, boolean]): Voice => {
  if (!voiced) {
    return 'none';
  }
  return on ? 'on' : 'off';
};

const speakGuidance =
  ({ voiced, keptVoice, speak }: SpeakGuidancePorts) =>
  ({ instructions, toggles }: SpeakGuidanceInputs): Observable<Voice> => {
    const voice$ = combineLatest([voiced(), merge(keptVoice().pipe(take(1)), toggles)]).pipe(
      map(voiceOf),
      distinctUntilChanged(),
      shareReplay({ bufferSize: 1, refCount: true })
    );
    const reading$ = voice$.pipe(switchMap((voice) => (voice === 'on' ? instructions.pipe(switchMap(speak)) : EMPTY)));
    return merge(voice$, reading$.pipe(ignoreElements()));
  };

export { type SpeakGuidanceInputs, type SpeakGuidancePorts, speakGuidance, type Voice };
