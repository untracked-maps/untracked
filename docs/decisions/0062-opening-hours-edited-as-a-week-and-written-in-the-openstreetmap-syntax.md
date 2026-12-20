---
status: proposed
date: 2026-12-19
decision-makers:
  - oertio
---

# Opening hours edited as a week and written in the OpenStreetMap syntax

## Context and Problem Statement

The visitor corrects or adds the opening hours of a place, day by day, as they see them on the spot (#447, step 71 of the rebuild plan, #46; the rules are the scenarios of the ability). The hours of a place are an OpenStreetMap `opening_hours` value, which the sheet reads with the `opening_hours` library. The editor needs a week the visitor can change, and the correction must give back a value the sheet reads.

How are the hours edited, and how is the new value written?

## Decision Drivers

- The shape of data comes from a standard; a standard is never rewritten (decision 0012).
- Adapters translate external formats into the domain's value objects (decision 0013).
- A correction is kept as the lines of a place (decision 0060).
- What the first view does not use loads on demand.

## Considered Options

- A week of days and ranges in the domain, read with the `opening_hours` library and written by the domain in the subset of the syntax the editor covers
- The `opening_hours` value edited as text
- A library that writes the syntax

## Decision Outcome

Chosen option: « A week of days and ranges in the domain, read with the `opening_hours` library and written by the domain in the subset of the syntax the editor covers », because the library reads a value and can only rewrite one it has read: it builds none from days and ranges. The domain writes only days, ranges and `24/7`, a subset of the syntax that the library then reads back.

The `correct-place` ability reads the week through the library's open intervals over a reference week, so that the library alone interprets the syntax. The correction keeps the written value as a line, beside the others. The editor and the reading load on demand.

### Consequences

- Good, because the sheet reads a corrected value as any other, with no new format.
- Good, because the scenarios prove each written value against the library that reads it.
- Bad, because a rule outside the subset is lost when new hours are sent; the scenarios of the ability say which.

### Confirmation

The scenarios of the ability prove the reading, the tools, the checks and the writing; the unit tests prove each case of the week; the stories prove the editor.

## Pros and Cons of the Options

### The `opening_hours` value edited as text

- Good, because every rule could be kept.
- Bad, because a visitor on the spot does not write the syntax.

### A library that writes the syntax

- Good, because nothing would be written by hand.
- Bad, because none was found: the `opening_hours` library, which the app already loads, builds no value.

## More Information

- [The ability that corrects a place](../../src/features/places/abilities/correct-place/correct-place.ability.md)
- [The `opening_hours` key of OpenStreetMap](https://wiki.openstreetmap.org/wiki/Key:opening_hours)
