---
status: proposed
date: 2026-12-03
decision-makers:
  - oertio
  - marc-gavanier
---

# RxJS in a chunk of its own, named by the build

## Context and Problem Statement

The build names one chunk, MapLibre's, and leaves the others to the bundler ([0035](0035-maplibre-in-a-chunk-of-its-own.md)). The code at start-up and the code loaded on demand each have a weight cap, close to the measure ([0025](0025-weight-caps-close-to-the-measure-and-the-blocking-time-as-a-warning.md)).

Step 32 loads the examples typed in the search field on demand ([0022](0022-what-the-first-view-does-not-need-loaded-on-demand.md)). That module uses operators of RxJS that the code at start-up uses too. The bundler then split those operators into several small shared chunks, each with its own imports and exports, compressed apart: the code at start-up grew by 0.55 kB, though no line of it changed.

How does a module loaded on demand share RxJS with the start-up code without making it heavier?

## Considered Options

- The build names a chunk for RxJS
- The module loaded on demand avoids RxJS
- The examples load at start-up

## Decision Outcome

Chosen option: « The build names a chunk for RxJS », because it measured the lightest: 148.61 kB at start-up with the whole of step 32, against 150.55 kB without it.

### The chunk of RxJS

The build puts every module of RxJS in one chunk of its own, as it does MapLibre's. The other chunks stay the bundler's choice.

### Consequences

- Good, because a module loaded on demand can use any operator of RxJS without splitting the chunks of the start-up code.
- Bad, because the chunk holds the operators that only the code loaded on demand uses, which then load at start-up.
- Neutral, because the cap of the code at start-up measures the chunk of RxJS, as it measured RxJS before.

### Confirmation

size-limit measures the code at start-up; its cap, 148.65 kB, fails if the chunks split again.

## Pros and Cons of the Options

### The module loaded on demand avoids RxJS

An ability is a function of RxJS streams ([0009](0009-abilities-are-rxjs-stream-functions-without-a-store.md)): the examples would break that rule.

### The examples load at start-up

The start-up code would carry an animation that plays once, after the welcome, and never with reduced motion.

## More Information

### Where to find the detail

- [The configuration of the build](../../vite.config.ts)
- [The weight caps](../../.size-limit.ts)

### References

- Issue #271, and the rebuild plan, #46

### History

- 2026-12-03, oertio: first writing.
