type Speaking<Utterance> = { readonly speak: (utterance: Utterance) => void };

const unlockedVoice = <Utterance>(synthesis: Speaking<Utterance> | undefined, silence: () => Utterance): void =>
  synthesis?.speak(silence());

export { unlockedVoice };
