---
status: proposed
date: 2026-12-20
decision-makers:
  - oertio
---

# Points derived from the contributions counted on the device

## Context and Problem Statement

The visitor earns points by reviewing a place, reporting it, correcting it or giving its opening hours, twice as many on the spot, at most 20 contributions counted a day; the points lead to four levels, each unlocking a colour of the position dot (#450, step 72 of the rebuild plan, #46; the rules are the scenarios of the ability). The rewards are cosmetic, with no ranking, and stay simulated until the end of the plan: nothing may leave the device. Step 73 will add badges and the « Mes contributions » screen, which count contributions by kind and by place.

What does the device keep to count points, and how do the abilities that receive the contributions reach it?

## Decision Drivers

- Abilities never import each other; only entry points compose (decisions 0006 and 0010).
- An ability's use case is a function of streams, without a store (decision 0009).
- Adapters check every external data when they read it (decision 0013).
- The browser talks only to declared services (decision 0018).
- What the first view does not use loads on demand.
- A review, a correction or a report may be removed or expire, while points never go down.

## Considered Options

- Each counted contribution kept as its kind, its place, its day and its points, the total and the level derived from them
- Only a running total of points and a count for the day
- Points recomputed from the reviews, corrections and reports kept on the device

## Decision Outcome

Chosen option: « Each counted contribution kept as its kind, its place, its day and its points, the total and the level derived from them », because it holds what the daily limit and the badges of step 73 need, keeps the points earned whatever becomes of the contribution, and leaves a single source for the total.

A new ability of the places feature, `earn-points`, turns a stream of contributions and the position last shown into gains, and turns the visitor's choices into the colour of the position dot, refusing a colour locked at their points. The route builds each contribution from what the review, report and correction abilities send, since an ability does not import another. Two adapters keep them in `localStorage`, one for the contributions and one for the colour, and check each value they read. The colour reaches the map through a custom property of the root element, so that the locate-me and guidance overlays follow it without knowing the ability. The colour adapter loads with the first position shown, so that the dot takes its colour at once; the rest of the ability loads with the first place opened, since no gain comes before.

### Consequences

- Good, because nothing leaves the device and the « Who sees what » page says what stays on it.
- Good, because the badges of step 73 count what is already kept.
- Neutral, because the position is compared to the place when the contribution is made and never kept.
- Bad, because the list of counted contributions only grows, by at most 20 entries a day.

### Confirmation

The scenarios of the ability prove its rules. The unit tests of the domain and the adapter prove what is counted, kept and refused; the stories of the gain and of the level window prove what the visitor sees.

## Pros and Cons of the Options

### Only a running total of points and a count for the day

- Good, because the device keeps two numbers.
- Bad, because the badges of step 73 could not count by kind or by place.

### Points recomputed from the reviews, corrections and reports kept on the device

- Good, because nothing new is kept.
- Bad, because corrections expire after 7 days and reports after 30, so points would go down, and the daily limit could not be told.

## More Information

- [The ability that earns points](../../src/features/places/abilities/earn-points/earn-points.ability.md)
- Decision 0061 keeps the reports this ability counts.
