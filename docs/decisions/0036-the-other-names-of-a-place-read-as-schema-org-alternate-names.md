---
status: proposed
date: 2026-12-01
decision-makers:
  - oertio
  - marc-gavanier
---

# The other names of a place read as schema.org alternate names

## Context and Problem Statement

A visitor finds a place by a name other than the one it shows: another name, a former name, a short or official name, a local name, its brand, its name in any language, or « Gare de » before the name of a station. OpenStreetMap spreads these names over many tags, one per kind and one per language. The places file the app reads carries each place's name, but none of its other names.

Where does the app read the other names of a place, and in which shape?

## Decision Drivers

- The app reads its data from outside, behind ports, and never produces them ([0002](0002-a-static-client-app-reading-map-data-from-outside-behind-ports.md)).
- The shape comes from a standard ([0012](0012-the-shape-of-external-data-comes-from-a-standard.md)).
- Adapters translate the external format into the domain, and check what they read ([0013](0013-adapters-translate-external-formats-into-a-domain-of-value-objects.md)).
- The places file is downloaded at start-up: each byte counts.

## Considered Options

- The places file lists the other names of each place as schema.org's `alternateName`
- The app reads the name tags of OpenStreetMap from the details of the places
- The app builds « Gare de » names and reads the tags of every language itself

## Decision Outcome

Chosen option: « The places file lists the other names of each place as schema.org's `alternateName` », because schema.org already shapes each place of that file, and the search needs only a list of names, not where each name comes from.

### The shape

A place may carry `alternateName`, a list of texts, beside its `name`. The adapter keeps the texts of that list and leaves out anything else. The search finds a place by a word of any of its names, and still shows its name.

### What fills it

The data project writes into that list the names OpenStreetMap gives under `alt_name`, `old_name`, `short_name`, `official_name`, `loc_name`, `brand` and every `name:<language>`, and « Gare de » before the name of a railway station that does not start with it. The app holds no rule on these tags.

### Consequences

- Good, because a new kind of name or a new language reaches the search without a change of the app.
- Good, because the search does not wait for the details of the places.
- Bad, because the places file grows with every name of every language, and its cap with it.
- Neutral, because the app can no longer tell a former name from a name in another language, which no rule of the search needs.

### Confirmation

The unit tests of the adapter read the list and leave out what is not text; the scenarios of the search find a place by another name and show its own.

## Pros and Cons of the Options

### The app reads the name tags of OpenStreetMap from the details of the places

The details are loaded when a place opens, not when the visitor types, and the app would hold the list of OpenStreetMap's name tags.

### The app builds « Gare de » names and reads the tags of every language itself

It would transform data in the app, which belongs to the data project.

## More Information

### Where to find the detail

- [The adapter of the places file for the search](../../src/features/search/implementation/prerendered/prerendered-places.ts)
- [The scenarios of the search of places](../../src/features/search/abilities/search-places/search-places.ability.md)

### References

- [schema.org, alternateName](https://schema.org/alternateName)
- [OpenStreetMap, Key:name](https://wiki.openstreetmap.org/wiki/Key:name)
- Issue #255, and the rebuild plan, #46

### History

- 2026-12-01, oertio: first writing.
