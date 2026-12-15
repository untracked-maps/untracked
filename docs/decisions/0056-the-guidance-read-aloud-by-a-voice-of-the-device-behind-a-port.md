---
status: proposed
date: 2026-12-15
decision-makers:
  - oertio
  - marc-gavanier
---

# The guidance read aloud by a voice of the device, behind a port

## Context and Problem Statement

A visitor who follows a guided route wants its instructions read aloud, and to mute them (#414). Browsers read text aloud through the Web Speech API's speech synthesis. Some of its voices are not on the device: they send the text they read to their provider's servers, while the page talks only to the services it declares (decision 0018). The guidance is loaded on demand, and Safari on iPhone lets a page speak only after a gesture of the visitor.

How does the guidance read its instructions aloud, and with which voices?

## Decision Drivers

- The browser talks only to declared services (decision 0018): no text of the visitor's trip leaves the device.
- An ability is a function of its ports and input streams (decision 0009): what is read, when, and the visitor's choice are rules the scenarios prove without a browser.
- What the first view does not use loads on demand.

## Considered Options

- A port that speaks a sentence and tells whether the device has a voice, given by an adapter that keeps only the voices the browser marks as local
- Any voice of the browser, the online ones included
- An external speech service

## Decision Outcome

Chosen option: « A port that speaks a sentence and tells whether the device has a voice, given by an adapter that keeps only the voices the browser marks as local », because it keeps the text on the device and leaves the rules of the voice testable without a browser.

The ability that speaks the guidance receives the instructions as sentences already written in the language of the page, and the visitor's choices to mute or turn on the voice; it answers whether the voice is on, off or absent. Its ports tell whether the device has a voice of the language, speak a sentence until it is no longer wanted, and give the choice kept on the device. The adapter keeps only the voices whose `localService` is true and whose language, read by `Intl.Locale`, is that of the page. The ability and its adapter load with the guidance.

### Consequences

- Good, because no instruction leaves the device, and the "Who sees what" page can say so.
- Good, because a new instruction cuts the one being read by the mere end of its subscription.
- Bad, because a device whose only voices of the language are online ones has no voice, such as Chrome on Linux.
- Neutral, because `localService` is the browser's own statement: the app cannot check it.

### Confirmation

The scenarios of the ability that speaks the guidance prove what is read and when; the unit tests of its adapter prove that an online voice is never used.

## Pros and Cons of the Options

### Any voice of the browser, the online ones included

- Good, because Chrome on a computer would always speak, with its best voices.
- Bad, because the text of the trip would go to Google or Microsoft without the visitor knowing it.

### An external speech service

- Good, because the voice would be the same everywhere.
- Bad, because a new service would see each instruction, against decision 0018, and the guidance would need the network.

## More Information

- [The ability that speaks the guidance](../../src/features/directions/abilities/speak-guidance/speak-guidance.ability.md)
- [The Web Speech API's speech synthesis](https://webaudio.github.io/web-speech-api/#tts-section)
- [Decision 0018](0018-the-browser-talks-only-to-declared-services.md)
