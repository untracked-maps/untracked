---
status: proposed
date: 2026-12-21
decision-makers:
  - oertio
---

# Badges derived from the contributions counted, each with the category and the address of its place

## Context and Problem Statement

Decision 0063 keeps each contribution counted on the device, with its kind, its place, its day and its points, and derives the points and the levels from them. Step 73 of the rebuild plan (#453, #46) adds nine badges, the « Mes contributions » screen and its « Nouveau » dot; the rules are the scenarios of the ability. Six badges count reviews of a category of place, in a city or in an arrondissement; the place a contribution names is an identifier only, and the fake places, like the real ones later, may change or disappear.

What does the device keep to count the badges and to tell what is new, and where do the badges live?

## Decision Drivers

- Abilities never import each other; only entry points compose (decisions 0006 and 0010).
- The shape of data comes from a standard (decision 0012).
- Adapters check every external data when they read it (decision 0013).
- Nothing may leave the device; « Qui voit quoi » says what stays on it (decision 0018).
- What the first view does not use loads on demand.

## Considered Options

- Each contribution counted keeps the category of its place and the postal code and locality of its address, and the device keeps how many contributions were counted when the screen was last opened
- The badges read the category and the address from the places when the screen opens
- A list of the badges earned, kept apart from the contributions

## Decision Outcome

Chosen option: « Each contribution counted keeps the category of its place and the postal code and locality of its address, and the device keeps how many contributions were counted when the screen was last opened », because the badges then derive from the same single source as the points, whatever becomes of the place.

### Badges in the ability that earns points

The badges, the screen and the dot belong to the ability of decision 0063: they read its counted contributions and nothing else. Its use case for the screen turns the changes of the contributions and the openings of the screen into what the screen shows; the route hands the screen to the « Mes lieux » sheet of the my-places feature as a snippet, since features never import each other.

### What is kept in addition

The address keeps the names of the schema.org postal address the places already use. The adapter reads them back as optional, so that the contributions counted before step 73 still count for the points. The number of contributions counted at the last opening of the screen is enough to tell a badge earned since then, because a badge is never lost.

### Loading

The screen, its use case and the adapter load with the first opening of « Mes lieux »; the colour adapter and the rest of the ability load then too, if no place was opened before.

### Consequences

- Good, because a badge never changes when a place is corrected or disappears, as points never go down.
- Good, because nothing leaves the device and « Qui voit quoi » says what each contribution keeps.
- Neutral, because a contribution counted before step 73 has no category nor address, so it moves only the badges of corrections, reports and opening hours.
- Bad, because each contribution counted keeps a few more words of the place.

### Confirmation

The scenarios of the ability prove the rules of the badges and of the dot. The unit tests of the domain and of the adapter prove what is counted, kept and refused; the stories of the gain, of the line, of the screen and of « Mes lieux » prove what the visitor sees.

## Pros and Cons of the Options

### The badges read the category and the address from the places when the screen opens

- Good, because nothing new is kept.
- Bad, because the screen would load every place to count, and a badge would change when a place does.

### A list of the badges earned, kept apart from the contributions

- Good, because the dot would read one list.
- Bad, because two sources could disagree, and the progress of each badge would still need the category and the address of each place.

## More Information

- [The ability that earns points](../../src/features/places/abilities/earn-points/earn-points.ability.md)
- Decision 0063 keeps the contributions counted that this decision completes.
- [schema.org PostalAddress](https://schema.org/PostalAddress)

### History

- 2026-12-21, oertio: first writing.
