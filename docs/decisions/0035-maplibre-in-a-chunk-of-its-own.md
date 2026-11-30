---
status: proposed
date: 2026-11-30
decision-makers:
  - oertio
  - marc-gavanier
---

# MapLibre in a chunk of its own, named by the build

## Context and Problem Statement

MapLibre has a weight cap of its own, and the rest of the code at start-up another ([0025](0025-weight-caps-close-to-the-measure-and-the-blocking-time-as-a-warning.md)). The caps find MapLibre in the build by a string only its code holds. Until now, the bundler decided which modules share a chunk ([0022](0022-what-the-first-view-does-not-need-loaded-on-demand.md)): MapLibre stood in a chunk of its own only because a module loaded on demand imported it as well as the map page.

When the pins of a category became layers of the map, no module loaded on demand imported MapLibre any more, and the bundler folded it into the chunk of the map page. Its cap no longer found it, and the cap of the rest of the code would have counted it.

How does MapLibre keep a chunk of its own, whatever imports it?

## Considered Options

- The build names a chunk for MapLibre
- The caps look for MapLibre in the chunks of the pages too
- A module loaded on demand keeps importing MapLibre

## Decision Outcome

Chosen option: « The build names a chunk for MapLibre », because its cap then measures it, and only it, whichever modules import it.

### The chunk of MapLibre

The build puts every module of MapLibre in one chunk of its own. The other chunks stay the bundler's choice ([0022](0022-what-the-first-view-does-not-need-loaded-on-demand.md)).

### Consequences

- Good, because the cap of MapLibre and the cap of the rest of the code each measure what their names say, however the app imports MapLibre.
- Bad, because the configuration of the build names a library, and must follow it if its files move.
- Neutral, because MapLibre still loads at start-up, as before.

### Confirmation

size-limit fails when no chunk holds MapLibre's string.

## Pros and Cons of the Options

### The caps look for MapLibre in the chunks of the pages too

The chunk of the map page would then hold both MapLibre and the app's code, and neither cap could measure one without the other.

### A module loaded on demand keeps importing MapLibre

It would hold an import for its side effect on the build alone, which nothing checks and the next change may remove.

## More Information

### Where to find the detail

- [The configuration of the build](../../vite.config.ts)
- [The weight caps](../../.size-limit.ts)

### References

- Issue #239, and the rebuild plan, #46

### History

- 2026-11-30, oertio: first writing.
