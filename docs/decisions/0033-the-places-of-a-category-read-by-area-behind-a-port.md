---
status: proposed
date: 2026-11-29
decision-makers:
  - oertio
  - marc-gavanier
---

# The places of a category read by area behind a port

## Context and Problem Statement

The list of a category shows a limited number of places of the visible map. Today the app reads every place from one file and searched around the centre of the map. Places will be served as tiles behind a port close to OGC API Features, tracked by #158. The list must not wait for those tiles, nor be rewritten when they come.

How does the list ask for its places?

## Decision Drivers

- The app reads its data from outside, behind ports ([0002](0002-a-static-client-app-reading-map-data-from-outside-behind-ports.md)).
- The shape comes from a standard ([0012](0012-the-shape-of-external-data-comes-from-a-standard.md)).
- Adapters translate the external format into the domain ([0013](0013-adapters-translate-external-formats-into-a-domain-of-value-objects.md)).

## Considered Options

- A port asked for an area, a category and a limit, as OGC API Features asks
- The list filters every place it reads by the visible area
- The list waits for the tiles of places

## Decision Outcome

Chosen option: « A port asked for an area, a category and a limit, as OGC API Features asks », because it is the query the tiles will answer, and today's places file can answer it.

### The query

The list asks the port for its category, the bounding box of the visible map, in the order of the `bbox` member of GeoJSON, and a limit. The port answers the places of that category inside the box, edges included, the nearest to its centre first, up to the limit. The domain orders what it receives again, the nearest to the centre of the map first.

### Today's adapter

An adapter answers the query from the places file the app already reads, after the cities covered are applied ([0031](0031-the-cities-covered-given-to-the-app-as-a-list-of-boxes.md)). The tiles of #158 replace that adapter only.

### Consequences

- Good, because the list does not change when the tiles come.
- Good, because the list never reads more places than it shows, once the tiles serve it.
- Bad, because today's adapter still reads the whole places file.
- Neutral, because the port asks for a category, a concept of the search, and the tiles must translate it into kinds of places.

### Confirmation

The unit tests of the adapter play the box, its edges and the limit; the unit tests of the domain play the query it sends and the order of what it receives.

## Pros and Cons of the Options

### The list filters every place it reads by the visible area

Simple today, but the list would read every place, and would change when the tiles come.

### The list waits for the tiles of places

It would block the list and the steps that follow it for an issue with no date.

## More Information

### Where to find the detail

- [The domain of the search by category](../../src/features/search/abilities/search-by-type/domain/)
- [The scenarios of the search by category](../../src/features/search/abilities/search-by-type/search-by-type.ability.md)

### References

- [OGC API Features, part 1](https://docs.ogc.org/is/17-069r4/17-069r4.html)
- [RFC 7946, GeoJSON, bounding box](https://www.rfc-editor.org/rfc/rfc7946#section-5)
- Issues #107 and #158, and the rebuild plan, #46

### History

- 2026-11-29, oertio: first writing.
