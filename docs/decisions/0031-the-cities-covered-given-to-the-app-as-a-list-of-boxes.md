---
status: proposed
date: 2026-11-28
decision-makers:
  - oertio
---

# The cities covered given to the app as a list of boxes

## Context and Problem Statement

The app reads its data from outside, behind ports ([0002](0002-a-static-client-app-reading-map-data-from-outside-behind-ports.md)), and today that data is fake and covers one city ([0003](0003-fake-data-generated-at-build-from-seeds.md)). A place can still lie beyond the cities the detailed data covers, and the app must know it, to say so on its sheet and to keep such a place out of the dots and the search. The former app decided it from its tiles of places: a place whose tile and the four next ones held no place at all was out of area, which also declared out of area an isolated place inside a covered region. This app reads a single places file, with no tiles.

Where does the app learn which areas are covered, and in what shape?

## Decision Drivers

- The real data project will cover more than one city, and will know which ones.
- The places file is read at start; it should not grow with a fact that belongs to the cities, not to each place.
- The shape comes from a standard ([0012](0012-the-shape-of-external-data-comes-from-a-standard.md)).
- No library for what a comparison of numbers does.

## Considered Options

- A list of boxes, one per city, given to the app with the data of the page
- A field on each place of the places file
- The rule of the former app, from empty tiles
- The outline of each city

## Decision Outcome

Chosen option: « A list of boxes, one per city, given to the app with the data of the page », because the cities covered are a fact of the data, which its source gives, and a box is all the sealed app needs to tell inside from outside.

### Coverage is data, given by the source

The list of covered areas comes with the other data of the page, from the same source as the places: today the box of the fake city, later the list the data project gives. No code of the app decides which cities are covered.

### A box in the order of a GeoJSON bounding box

Each area is a box, west, south, east and north, the order of the `bbox` member of GeoJSON. A place is covered when it lies inside one box, its edges included. The comparison lives in the domain of places, with no library.

### Coverage is applied where the places are read

The entry point applies the same rule to the places the map shows and to the places the search finds, since features do not import each other ([0010](0010-only-entry-points-compose.md)). The sheet takes the covered areas as a port of its use case. Coverage cuts no section of a sheet: a place out of area has no details, so nothing else shows, and a service that covers more than the detailed data shows beyond it without a change to this rule.

### Consequences

- Good, because the data project replaces one list, and no use case changes.
- Good, because the places file read at start does not grow.
- Bad, because a box covers more than a city: a place just outside the city, inside its box, counts as covered.
- Bad, because the rule is wired twice by the entry point, once for the map and once for the search.

### Confirmation

The unit tests of the domain of places and the scenarios of the sheet of a place play the rule, edges included.

## Pros and Cons of the Options

### A field on each place of the places file

Simple to read, but it repeats on every place a fact of the city, adds weight to a file read at start, and must be computed by whoever writes the file.

### The rule of the former app, from empty tiles

It needs tiles of places, which this app does not have, and it declared out of area an isolated place inside a covered region.

### The outline of each city

Closer to the truth than a box, but it needs a geometry library for a sealed app whose fake data lies in a box; the data project can give finer shapes later, behind the same port.

## More Information

### Where to find the detail

- [The scenarios of the sheet of a place](../../src/features/places/abilities/open-place/open-place.ability.md)
- [The domain of places](../../src/features/places/domain/)
- [The places beyond the fake city](../../src/libraries/fake-places/zones/paris/beyond.json)

### References

- [RFC 7946, GeoJSON, bounding box](https://www.rfc-editor.org/rfc/rfc7946#section-5)
- Issue #123 and the rebuild plan, #46

### History

- 2026-11-28, oertio: first writing.
