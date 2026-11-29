---
status: proposed
date: 2026-11-29
decision-makers:
  - oertio
  - marc-gavanier
---

# The map tells its moves and whether the visitor made them

## Context and Problem Statement

The list of a category follows the map once the visitor stops moving it, and the map is framed on that list when it opens ([0020](0020-maplibre-draws-the-map-and-the-domain-decides-what-it-shows.md)). A framing is a move of the map too: if every move reloaded the list, each framing would reload it, and the new list would frame the map again. The list must tell the visitor's moves from the app's, and only the map knows who started a move.

Where is a move told as the visitor's, and how does the list learn it?

## Decision Drivers

- Features do not import each other, and only entry points compose ([0010](0010-only-entry-points-compose.md)).
- An ability's use case is a function of streams ([0009](0009-abilities-are-rxjs-stream-functions-without-a-store.md)).
- The keyboard and the zoom buttons move the map as much as a gesture does (WCAG 2.2 AA).
- Other lists may follow the map later; the results of a search must not.

## Considered Options

- The map tells each move with its bounds and whether the visitor started it
- The entry point frames the map only when a list opens, and reloads it on every move
- The list watches the map's events itself

## Decision Outcome

Chosen option: « The map tells each move with its bounds and whether the visitor started it », because MapLibre already tells it: a move started by a gesture or a key carries the event that started it, and a framing carries none.

### The adapter of the map tells the visitor's part

At the end of each move, animation and inertia included, the map tells its view, its bounds and whether the visitor made the move. The zoom buttons of the app pass the same mark in the event data of their move, as MapLibre's own controls pass their click.

### The domain of the map tells when the visitor has stopped

A stream function of the map's domain gives the moves the map rests after for a short while, kept only when the last one is the visitor's. A move of the app within that while, such as the framing of a list just opened, drops the visitor's: the list it frames is already up to date.

### The entry point passes the stream on

The entry point gives that stream to the abilities that follow the map, without logic of its own. The list of a category searches again from the area of each stop, and marks the result as not framed, so that it never moves the map.

### Consequences

- Good, because the loop between the framing and the list cannot happen.
- Good, because any later list can follow the map with the same stream.
- Bad, because a move the app makes on behalf of the visitor must carry the mark, or the list does not follow it.
- Neutral, because a visitor who opens a list within the short while after a move gets the framed list, then the same places again.

### Confirmation

The unit tests of the map's domain play the stops; the component tests of the map check the mark of a gesture, of a framing and of the zoom buttons; the scenarios of the search by category play the list that follows the map without framing it.

## Pros and Cons of the Options

### The entry point frames the map only when a list opens, and reloads it on every move

MapLibre would still report the framing as a move, and the entry point would need logic to tell it apart, which the map already knows.

### The list watches the map's events itself

The list would depend on MapLibre, and each list would repeat the same watch.

## More Information

### Where to find the detail

- [The domain of the map](../../src/features/map/abilities/show-map/domain/)
- [The scenarios of the search by category](../../src/features/search/abilities/search-by-type/search-by-type.ability.md)

### References

- Issue #107 and the rebuild plan, #46

### History

- 2026-11-29, oertio: first writing.
