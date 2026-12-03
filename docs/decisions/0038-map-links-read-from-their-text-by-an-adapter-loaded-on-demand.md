---
status: proposed
date: 2026-12-03
decision-makers:
  - oertio
  - marc-gavanier
---

# Map links read from their text by an adapter loaded on demand

## Context and Problem Statement

A visitor pastes a Google Maps or Apple Plans link in the search. The app is sealed: it calls no new service, and the browser talks only to declared services ([0018](0018-the-browser-talks-only-to-declared-services.md)). The shape of external data is translated by adapters into the domain's value objects ([0013](0013-adapters-translate-external-formats-into-a-domain-of-value-objects.md)), and what the first view does not need loads on demand ([0022](0022-what-the-first-view-does-not-need-loaded-on-demand.md)).

Google and Apple publish no standard for their links, and the short links they hand out hold no position: only their service can expand them.

How does the app read a map link without asking Google or Apple, and without weighing on the first view?

## Considered Options

- An adapter that reads the link's address with the standard URL parser, loaded on demand
- A library that parses map links
- Asking the services to expand short links

## Decision Outcome

Chosen option: « An adapter that reads the link's address with the standard URL parser, loaded on demand », because it needs no service and no dependency, and keeps the first view light.

### The adapter

The adapter finds a Google Maps or Apple Plans address in the text, parses it with the browser's URL parser, and translates what it holds into a value object of the domain: a point with or without a name, a view with its zoom, a name, or a short link. Anything else is no map link. The domain then decides which place, if any, the link points to.

### On demand

The start-up code tells whether a text may hold a map link and draws its line in the search. The adapter, the matching with the places and the texts of the search line load the first time a text may hold one.

### Consequences

- Good, because nothing leaves the browser: the Content Security Policy and the « Who sees what » page stay as they are.
- Good, because a format Google or Apple adds changes one adapter, not the domain.
- Bad, because a short link, the commonest way to share from the Google Maps app, cannot be read: the visitor is told to paste the full link.
- Bad, because the formats are observed, not specified: a change by Google or Apple can stop a link from being read, without any warning.
- Neutral, because the weight caps of the start-up code and of the code on demand were raised, with the product owner's agreement.

### Confirmation

The scenarios of the ability play the formats read and refused; the unit tests of the adapter cover each part of an address, and mutation testing kills every mutant.

## Pros and Cons of the Options

### A library that parses map links

No maintained library covers both services; one would bring a dependency for a few patterns, against the rule that the shape of data comes from a standard ([0012](0012-the-shape-of-external-data-comes-from-a-standard.md)).

### Asking the services to expand short links

The browser would follow a redirect of Google or Apple, tell them what the visitor opens, and need a new service in the Content Security Policy: the sealed app forbids it.

## More Information

### Where to find the detail

- [The ability and its scenarios](../../src/features/search/abilities/read-map-link/read-map-link.ability.md)
- [The weight caps](../../.size-limit.ts)

### References

- Issue #278, and the rebuild plan, #46

### History

- 2026-12-03, oertio: first writing.
