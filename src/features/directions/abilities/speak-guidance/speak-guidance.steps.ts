import assert from 'node:assert/strict';
import { Given, Then, When, type World } from '@cucumber/cucumber';
import { BehaviorSubject, Observable, of, ReplaySubject, Subject } from 'rxjs';
import { speakGuidance, type Voice } from './domain/speak-guidance';

type SpeakGuidanceWorld = World & {
  voiced?: BehaviorSubject<boolean>;
  mutedLastTime?: boolean;
  instructions?: ReplaySubject<string>;
  toggles?: Subject<boolean>;
  read?: string[];
  cut?: string[];
  voice?: Voice;
};

const voicedOf = (world: SpeakGuidanceWorld): BehaviorSubject<boolean> => {
  world.voiced ??= new BehaviorSubject(false);
  return world.voiced;
};

const spoken =
  (world: SpeakGuidanceWorld) =>
  (sentence: string): Observable<never> =>
    new Observable<never>(() => {
      world.read = [...(world.read ?? []), sentence];
      return () => {
        world.cut = [...(world.cut ?? []), sentence];
      };
    });

const started = (
  world: SpeakGuidanceWorld
): { readonly instructions: ReplaySubject<string>; readonly toggles: Subject<boolean> } => {
  if (world.instructions === undefined || world.toggles === undefined) {
    const instructions = new ReplaySubject<string>(1);
    const toggles = new Subject<boolean>();
    world.instructions = instructions;
    world.toggles = toggles;
    speakGuidance({
      voiced: () => voicedOf(world),
      keptVoice: () => (world.mutedLastTime === true ? of(false) : of(true)),
      speak: spoken(world)
    })({ instructions, toggles }).subscribe((voice) => {
      world.voice = voice;
    });
    return { instructions, toggles };
  }
  return { instructions: world.instructions, toggles: world.toggles };
};

const lastRead = (world: SpeakGuidanceWorld): string | undefined => world.read?.at(-1);

Given('the device has a voice of the language of the page', function theDeviceHasVoice(this: SpeakGuidanceWorld) {
  voicedOf(this).next(true);
});

Given('the device has no voice of the language of the page', function theDeviceHasNoVoice(this: SpeakGuidanceWorld) {
  voicedOf(this).next(false);
});

Given('the visitor muted the voice last time', function theVisitorMutedTheVoice(this: SpeakGuidanceWorld) {
  this.mutedLastTime = true;
});

When('the guidance gives the instruction {string}', function theGuidanceGives(this: SpeakGuidanceWorld, sentence: string) {
  started(this).instructions.next(sentence);
});

When('the visitor mutes the voice', function theVisitorMutes(this: SpeakGuidanceWorld) {
  started(this).toggles.next(false);
});

When('the visitor turns the voice on', function theVisitorTurnsTheVoiceOn(this: SpeakGuidanceWorld) {
  started(this).toggles.next(true);
});

When('a voice of the language of the page is installed', function voiceIsInstalled(this: SpeakGuidanceWorld) {
  voicedOf(this).next(true);
});

Then('the voice reads {string}', function theVoiceReads(this: SpeakGuidanceWorld, sentence: string) {
  assert.equal(lastRead(this), sentence);
});

Then('the voice stopped reading {string}', function theVoiceStopped(this: SpeakGuidanceWorld, sentence: string) {
  assert.deepEqual(this.cut, [sentence]);
});

Then('the voice read nothing but {string}', function theVoiceReadNothingBut(this: SpeakGuidanceWorld, sentence: string) {
  assert.deepEqual(this.read, [sentence]);
});

Then('the voice read nothing', function theVoiceReadNothing(this: SpeakGuidanceWorld) {
  assert.equal(this.read, undefined);
});

Then('the voice is on', function theVoiceIsOn(this: SpeakGuidanceWorld) {
  assert.equal(this.voice, 'on');
});

Then('there is no voice', function thereIsNoVoice(this: SpeakGuidanceWorld) {
  assert.equal(this.voice, 'none');
});
