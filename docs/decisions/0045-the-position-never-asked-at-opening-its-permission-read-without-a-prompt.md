---
status: proposed
date: 2026-12-27
decision-makers:
  - oertio
  - marc-gavanier
---

# The position never asked at opening, its permission read without a prompt

## Context and Problem Statement

A visitor who opens the app wants to see what is around them (#337). The former app asked for their position as soon as it opened; its decision ADR-024 left open when the permission should be asked, and was not carried into these decisions. Browsers discourage a prompt that comes before any gesture, and Lighthouse's best-practices audit `geolocation-on-start` fails a page that asks for the position at load, where CI requires a score of 1. The position stays fake until the end of lot G of the rebuild plan (#46), but the choice decides how the real service will be plugged in.

When is the visitor asked for their position, and how does the app know, at opening, whether it may read it?

## Decision Drivers

- No prompt the visitor did not ask for, as browsers recommend.
- The best-practices score of 1 that CI requires, with a real position service as with the fake one.
- A visitor who already allowed the position sees what is around them at once.
- What a link received shows is never overridden, nor, in a browser, the view of a reloaded page.

## Considered Options

- Never ask at opening; read the permission's state without a prompt and centre only when it is already allowed
- Ask at opening, as the former app did
- Never centre at opening; locate only at the visitor's gesture

## Decision Outcome

Chosen option: « Never ask at opening; read the permission's state without a prompt and centre only when it is already allowed », because the visitor who allowed the position once sees it at once, and no visitor is ever prompted before a gesture of theirs, which keeps the audit and the browsers' advice.

The domain reads the permission's state through a port, whose browser adapter will be the Permissions API's `query({ name: 'geolocation' })`, which answers without a prompt, in the standard's `PermissionState`. Until the real position comes, its adapter is fake and always allowed, as the position is. The position is looked for at opening only when the state is `granted`; otherwise nothing is asked until the visitor's gesture on the locate button. What the map shows then is told by the scenarios of the ability, not by this decision.

### Consequences

- Good, because no prompt comes before a gesture, and the audit `geolocation-on-start` passes with the real service.
- Good, because a page reloaded in a browser, whose address holds its view, stays where it was.
- Neutral, because the installed app, which has no address bar, does not hold to the last view it wrote in its own address, and reads the permission again when the visitor returns to it: still without a prompt.
- Bad, because a visitor who never allowed the position is located only after a gesture of theirs.
- Neutral, because the Permissions API is not in every browser: where it is missing, the adapter will answer « not allowed », and the arrow still locates.

### Confirmation

The scenarios and unit tests of the ability that locates the visitor prove that the position is never looked for at opening without the permission. The best-practices audit of Lighthouse runs in CI.

## Pros and Cons of the Options

### Ask at opening, as the former app did

- Good, because every visitor who accepts opens on their position.
- Bad, because the prompt comes before any gesture: browsers discourage it, Lighthouse fails it, and a visitor who refuses in haste must change the browser's settings to be located again.

### Never centre at opening

- Good, because it is the simplest: the map always opens on Paris.
- Bad, because a visitor who allowed the position must touch the arrow at every opening to see what is around them.

## More Information

- [The ability that locates the visitor](../../src/features/map/abilities/locate-me/locate-me.ability.md)
- [Lighthouse's audit `geolocation-on-start`](https://developer.chrome.com/docs/lighthouse/best-practices/geolocation-on-start)
- [The Permissions API](https://www.w3.org/TR/permissions/)

### History

- 2026-12-06, oertio: first writing.
- 2026-12-27, oertio: the last view of the installed app set apart from a link received.
