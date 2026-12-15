import { catchError, distinctUntilChanged, fromEvent, map, NEVER, Observable, of, startWith } from 'rxjs';
import type { SpeakGuidancePorts } from '../../domain/speak-guidance';

type Voice = Pick<SpeechSynthesisVoice, 'lang' | 'localService'>;

type Synthesis<Utterance, Installed extends Voice> = {
  readonly getVoices: () => readonly Installed[];
  readonly speak: (utterance: Utterance) => void;
  readonly cancel: () => void;
  readonly addEventListener: (type: 'voiceschanged', listener: () => void) => void;
  readonly removeEventListener: (type: 'voiceschanged', listener: () => void) => void;
};

type Utter<Utterance, Installed extends Voice> = (sentence: string, voice: Installed) => Utterance;

const sameLanguage = (tag: string, locale: string): boolean => {
  try {
    return new Intl.Locale(tag.replace('_', '-')).language === new Intl.Locale(locale).language;
  } catch {
    return false;
  }
};

const deviceVoiceOf = <Installed extends Voice>(voices: readonly Installed[], locale: string): Installed | undefined =>
  voices.find(({ lang, localService }) => localService && sameLanguage(lang, locale));

type DeviceVoice = Pick<SpeakGuidancePorts, 'voiced' | 'speak'>;

const SILENT: DeviceVoice = { voiced: () => of(false), speak: () => NEVER };

const voiceOf = <Utterance, Installed extends Voice>(
  synthesis: Synthesis<Utterance, Installed>,
  utter: Utter<Utterance, Installed>,
  locale: string
): DeviceVoice => ({
  voiced: () =>
    fromEvent(synthesis, 'voiceschanged').pipe(
      startWith(undefined),
      map(() => deviceVoiceOf(synthesis.getVoices(), locale) !== undefined),
      distinctUntilChanged()
    ),
  speak: (sentence) =>
    new Observable<never>(() => {
      const voice = deviceVoiceOf(synthesis.getVoices(), locale);
      if (voice !== undefined) {
        synthesis.speak(utter(sentence, voice));
      }
      return () => synthesis.cancel();
    }).pipe(catchError(() => NEVER))
});

const deviceVoice = <Utterance, Installed extends Voice>(
  synthesis: Synthesis<Utterance, Installed> | undefined,
  utter: Utter<Utterance, Installed>,
  locale: string
): DeviceVoice => (synthesis === undefined ? SILENT : voiceOf(synthesis, utter, locale));

export { deviceVoice };
