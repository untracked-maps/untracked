---
status: proposed
date: 2026-12-27
decision-makers:
  - oertio
---

# The app's own address told from a link by a copy kept on the device

## Context and Problem Statement

The map writes its view in the address, so that a reload or a copied address shows the same map. An installed app has no address bar, and a phone may open it again on the last address it wrote. The product owner wants the installed app to open on the visitor (#722), but never to override a link received ([0045](0045-the-position-never-asked-at-opening-its-permission-read-without-a-prompt.md)). An address that holds a view alone looks the same in both cases. A phone may also reload an app it left in the background, which is not a new opening.

How does the app tell, when it starts, its own last address from a link received, and a reload from a new opening?

## Decision Drivers

- A link received is never overridden.
- Nothing leaves the device ([0017](0017-data-stays-on-the-device-without-a-server.md)), and no more is kept than what serves.
- The answer is there before the map draws.

## Considered Options

- A copy of the last address written, kept on the device, and the time of the last departure, kept for the session
- A mark in the address itself
- A mark in the state of the history entry
- The kind of navigation the browser tells

## Decision Outcome

Chosen option: « A copy of the last address written, kept on the device, and the time of the last departure, kept for the session », because both are read at once, need nothing from the address, and because an address without a copy stays a link.

The address is the app's own when it equals the copy and holds a view alone. An address that also names a place, a spot, a trip or a list stays a link, whoever wrote it. The time of the departure is written each time the app is hidden or the map is left; it lives as long as the session of the browser, so its absence means a new opening.

Only the installed app keeps the two: in a browser, nothing is written and every address is a link.

### Consequences

- Good, because the address stays clean: copied, it carries no mark.
- Good, because an app the phone reloads in the background is told from an app opened again.
- Bad, because the last view, which may be where the visitor was, is kept on the device; the page that says who sees what tells it.
- Bad, because a link received that holds exactly the last view written is taken for the app's own.
- Bad, because how long a session lasts in an app installed on an iPhone is not documented, and was not observed: it is to be looked at on a phone.

### Confirmation

The scenarios of the two abilities cover an address of the app, a link, a short and a long absence. The behaviour was also tried in Chromium, with the property by which an iPhone tells an installed app.

## Pros and Cons of the Options

### A mark in the address itself

- Good, because nothing is kept elsewhere.
- Bad, because a copied address would carry the mark, and the link would be taken for the app's own on another device.

### A mark in the state of the history entry

- Good, because it follows the entry through a reload.
- Bad, because an app opened again starts a new history, where the mark is lost.

### The kind of navigation the browser tells

- Good, because the browser already knows it.
- Bad, because it tells a reload from a navigation, not a link from an address of the app.

## More Information

- [The ability that keeps the view in the address](../../src/features/map/abilities/keep-view-in-url/keep-view-in-url.ability.md)
- [The ability that locates the visitor](../../src/features/map/abilities/locate-me/locate-me.ability.md)
- [The session storage in the HTML standard](https://html.spec.whatwg.org/multipage/webstorage.html#the-sessionstorage-attribute)

### History

- 2026-12-27, oertio: first writing.
