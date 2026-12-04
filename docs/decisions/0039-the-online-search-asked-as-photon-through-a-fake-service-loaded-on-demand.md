---
status: proposed
date: 2026-12-03
decision-makers:
  - oertio
  - marc-gavanier
---

# The online search asked as Photon is, through a fake service loaded on demand

## Context and Problem Statement

The former app completed the places it knows with Photon, an online search over OpenStreetMap, asked at each pause of the typing. The app is sealed: it calls no new service, and the browser talks only to declared services ([0018](0018-the-browser-talks-only-to-declared-services.md)). The product owner wants the behaviour of the former app now, its failure shown in tests and screenshots only, and a real service plugged in later without changing the rules or the screen.

How does the search ask an online service that does not exist yet, so that the real one can replace it without touching the domain, and without weighing on the first view ([0022](0022-what-the-first-view-does-not-need-loaded-on-demand.md))?

## Considered Options

- A port of the domain, an adapter that speaks Photon's format, and a fake Photon in the browser, all loaded on demand
- A port of the domain answered by an in-memory double, with no adapter
- Nothing until a real service is chosen

## Decision Outcome

Chosen option: « A port of the domain, an adapter that speaks Photon's format, and a fake Photon in the browser, all loaded on demand », because the only change left for the real service is where the adapter sends its request.

### The domain

The use case of the search asks the port once the app has answered, unless a category or a zone is named, and shows the places of the app meanwhile. How the places found online join those of the app, when the search is given up and what a failure tells are business rules: they are written in the domain, loaded on demand with the adapter, and played by the scenarios of [the search](../../src/features/search/abilities/search-places/search-places.ability.md).

### The adapter

The adapter builds Photon's request, the text, the centre of the map, seven places and the language of the page, and reads its answer, a GeoJSON FeatureCollection whose properties carry OpenStreetMap's tags. It translates each feature into a value object of the domain: a place of a kind the app knows, a street or an address. Anything else is left out, and an answer that is no FeatureCollection is a failure ([0013](0013-adapters-translate-external-formats-into-a-domain-of-value-objects.md)).

### The fake service

The fake Photon answers the adapter's request in the browser, from the places of the app, nearest first: nothing leaves the browser. Its answers are doubles of what the app finds, so the visitor sees no difference; it never fails. To plug in the real service, the route passes a function that fetches Photon instead of the fake one, adds Photon's host to `connect-src`, and the « Who sees what » page says that each text typed is sent to it.

### Consequences

- Good, because the real service changes the route, the Content Security Policy and the « Who sees what » page, not the domain or the screen.
- Good, because nothing leaves the browser while the app is sealed.
- Bad, because, as in the former app, a real service will receive each text typed at each pause, even when the app already found it.
- Bad, because the adapter is written from Photon's documented format, not from its answers: a change of format needs the adapter changed.
- Neutral, because the weight caps of the start-up code and of the code on demand were raised, with the product owner's agreement.

### Confirmation

The scenarios of the search play the order, the doubles, the far places, the give-up and the failure; the unit tests of the adapter cover each part of a feature, and mutation testing kills every mutant.

## Pros and Cons of the Options

### A port of the domain answered by an in-memory double, with no adapter

Lighter, but the format of the real service would be read for the first time the day it is plugged in, with no test.

### Nothing until a real service is chosen

The behaviour validated by the product owner, and its failure, would wait for a service the sealed app forbids.

## More Information

### Where to find the detail

- [The ability and its scenarios](../../src/features/search/abilities/search-places/search-places.ability.md)
- [The weight caps](../../.size-limit.ts)

### References

- Issue #281, and the rebuild plan, #46

### History

- 2026-12-03, oertio: first writing.
