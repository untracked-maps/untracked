import { describe, expect, it } from 'vitest';
import { unlockedVoice } from './voice-unlocked';

describe('the voice let speak', () => {
  it('reads a silence at the touch of the visitor', () => {
    const said: string[] = [];
    unlockedVoice(
      {
        speak: (utterance: string): void => {
          said.push(utterance);
        }
      },
      () => ''
    );
    expect(said).toStrictEqual(['']);
  });

  it('does not fail on a browser without voices', () => {
    expect(unlockedVoice(undefined, () => '')).toBeUndefined();
  });
});
