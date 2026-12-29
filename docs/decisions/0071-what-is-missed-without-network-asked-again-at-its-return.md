---
status: proposed
date: 2026-12-29
decision-makers:
  - oertio
---

# What is missed without network asked again at its return

## Context and Problem Statement

Step 52 of the rebuild plan (#479, #46) tells the visitor that the search and the directions resume as soon as the network is back. What the first view does not use loads on demand: a search or a trip asked for the first time without network asks for a file that does not come. Until now that failure ended the feature until the page was reloaded, and the tiles missed by the map stayed blank.

How does the app take up again what was asked, once the network is back, without an offline mode?

## Decision Drivers

- What the visitor typed or opened is never lost.
- The app tells nothing that it does not do.
- An offline mode is left for later, and never imposed.
- A file that a new version removed still fails at once, since the offer of that version relies on it (decision 0068).

## Considered Options

- Each file and each tile asked again at the return of the network
- The page reloaded at the return of the network
- Every file kept beforehand by a service worker

## Decision Outcome

Chosen option: « Each file and each tile asked again at the return of the network », because the features then only see an answer that took longer, and need no rule of their own to resume. Giving up a trip that the visitor no longer waits for is a rule of the directions.

The architecture holds six points:

- **One function waits for the network**: every module loaded on demand and every file the app fetches goes through it. It asks at once, whatever the browser says of the network, since a file may be in its cache. A failure is final when the browser was online from the request to the failure; after a return, which the browser may tell before the network answers, a few more tries come first.
- **A style sheet that did not load leaves the page, and the memory of the bundler**: kept, it would pass for loaded, and the component would come back without its style. Vite forgets by itself a style sheet that failed, and asks for it again the next time.
- **The map remembers the tiles it missed**: the library of the map asks a drawn tile in error again only when it is given by name, and a photo only with its whole source.
- **What must be told without network is part of the start**: the two messages about the connection load with the page.
- **One component shows what a screen loads on demand**: it belongs to the design library, says what did not load, and asks for it again when the visitor wants it. No screen awaits a module in its template by itself, since Svelte hands a failure that nobody catches to the page, which an error then replaces.
- **One event tells the page what was missed for good**: the function that waits for the network sends it for a module that a rule, a text or a drawing of the map loads by itself. The stream that asked is then often closed, so the page offers to reload the app, until the visitor does. What tells its own failure or asks again by itself, such as a component of a screen, a tile, a data file or the check for a new version, asks without the event.

The network is the one the browser tells. A browser that is wrong about it changes nothing: failures stay final, as before.

### Consequences

- Good, because a module added later needs nothing more than to be loaded through that function, and through that component in a screen.
- Good, because the search typed, the trip still waited for and the missing streets come by themselves.
- Bad, because a file asked for without network shows as still loading, for as long as the network is missing.
- Good, because a missed file never replaces the map by an error, and alint refuses a screen that awaits a module by itself.
- Bad, because nothing yet refuses a module loaded without that function.
- Bad, because reloading the app closes the sheet that was open, and loses a text being typed: only the visitor decides it.
- Bad, because the offer to reload stays although what was missed may come at a later try.
- Bad, because a window covers that offer until the visitor closes it.
- Bad, because a part of a screen and a rule missed together are told twice, one in its place and one over the map.
- Neutral, because opening the app without network still shows the error page of the browser (decision 0066).

### Confirmation

The unit tests of the library cover the failures before, during and after the loss of the network. A component test proves that the map asks again for the tiles it missed. The stories of the component that loads on demand cover what it shows, and a journey misses the files of About, then loads them again. Asking again for a module that failed was tried in Chromium, Firefox and WebKit on a computer, not on an iPhone.

## Pros and Cons of the Options

### The page reloaded at the return of the network

- Good, because it covers every kind of failure with one gesture.
- Bad, because a text being typed would be lost, and a guidance would be interrupted: each case would need its exception.

### Every file kept beforehand by a service worker

- Good, because no file would ever be missing.
- Bad, because it downloads files that most visitors never use, and brings the offline mode that the plan leaves for later.

## More Information

- [The ability that tells the connection](../../src/features/notices/abilities/tell-connection/tell-connection.ability.md)
- [The ability that offers to reload](../../src/features/notices/abilities/offer-reload/offer-reload.ability.md)
- [Navigator.onLine in the HTML standard](https://html.spec.whatwg.org/multipage/system-state.html#dom-navigator-online)
- [Load error handling in Vite](https://vite.dev/guide/build#load-error-handling)

### History

- 2026-12-23, oertio: first writing.
- 2026-12-24, oertio: the memory of the bundler corrected at build.
- 2026-12-28, oertio: the correction at build removed, as Vite now forgets a missed style sheet.
- 2026-12-28, oertio: what did not load told in its place, with a button to try again (#767).
- 2026-12-29, oertio: what a stream missed told over the map, with a button to reload the app (#773).
