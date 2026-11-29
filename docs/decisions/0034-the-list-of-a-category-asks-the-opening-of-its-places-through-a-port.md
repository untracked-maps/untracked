---
status: proposed
date: 2026-11-29
decision-makers:
  - oertio
  - marc-gavanier
---

# The list of a category asks the opening of its places through a port

## Context and Problem Statement

The list of a category keeps the places open at a moment the visitor chooses, and says whether each place is open or closed. The search owns the list; the places own the reading of opening hours, with the library that implements the standard, loaded on demand. Features never import each other ([0006](0006-features-and-abilities-on-a-hexagonal-core.md)), and only entry points compose ([0010](0010-only-entry-points-compose.md)).

How does the list know whether its places are open, without the search importing the places?

## Decision Drivers

- Features never import each other ([0006](0006-features-and-abilities-on-a-hexagonal-core.md)), and their imports are bounded by tools ([0007](0007-imports-bounded-by-dependency-cruiser.md)).
- Opening hours are read by one library, in one place, loaded on demand ([0022](0022-what-the-first-view-does-not-need-loaded-on-demand.md)).
- The shape of data comes from a standard ([0012](0012-the-shape-of-external-data-comes-from-a-standard.md)).

## Considered Options

- A port of the search, asked for places and a moment, that the entry point builds from the reading of the places
- The reading of opening hours moved into a library of the project, imported by both features
- The search reads opening hours with the library itself

## Decision Outcome

Chosen option: « A port of the search, asked for places and a moment, that the entry point builds from the reading of the places », because the library stays in one feature and is loaded once, and the search keeps its rules: what is kept, what is set apart, what is counted.

### The port

The search asks the port for the places it loaded and a moment: now, or a number of days ahead and an hour on the clocks of the city. The port answers, for each place, open, closed or unknown. A place whose hours cannot be read, or are not given, is unknown. The entry point builds the port from the use case of the places that reads opening hours, with the time zone of the city ([0031](0031-the-cities-covered-given-to-the-app-as-a-list-of-boxes.md)).

### The tags the filters read

The table filters read OpenStreetMap tags. The port of [0033](0033-the-places-of-a-category-read-by-area-behind-a-port.md) answers its places with their tags; today's adapter joins them from the file of the details of the places, read once, when a list first opens.

### What loads when

The row of filters and its menu load with the list, not at start-up. The library of opening hours keeps its own cap and its preload once the map is shown.

### Consequences

- Good, because the search never imports the places, and the places never know a list exists.
- Good, because the library is read in one place, whatever asks.
- Bad, because the entry point holds a small translation between the two features.
- Bad, because the first list opened also reads the details of every place.
- Neutral, because the line of each place in the list shows a state that the places write, through a slot the entry point fills.

### Confirmation

dependency-cruiser keeps the features apart. The unit tests of the search play the port with fakes; the unit tests of the places play the states it answers.

## Pros and Cons of the Options

### The reading of opening hours moved into a library of the project

Both features would import it, but a library holds no business rule, and the rules of opening hours, public holidays included, belong to the places.

### The search reads opening hours with the library itself

It would duplicate the reading and the loading of the library, and break the single place where opening hours are read.

## More Information

### Where to find the detail

- [The domain of the search by category](../../src/features/search/abilities/search-by-type/domain/)
- [The scenarios of the search by category](../../src/features/search/abilities/search-by-type/search-by-type.ability.md)
- [The opening hours of the places](../../src/features/places/abilities/show-opening-hours/domain/)

### References

- [OpenStreetMap, the `opening_hours` key](https://wiki.openstreetmap.org/wiki/Key:opening_hours)
- Issue #227, and the rebuild plan, #46

### History

- 2026-11-29, oertio: first writing.
