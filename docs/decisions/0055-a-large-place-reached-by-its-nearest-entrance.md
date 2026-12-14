---
status: proposed
date: 2026-12-14
decision-makers:
  - oertio
---

# A large place reached by its nearest entrance

## Context and Problem Statement

A route to a large place, such as a park, ends at the single point of the place: its middle, often behind a fence. The former app aimed at the entrance nearest to where the visitor comes from (#391, step 61 of the rebuild plan, #46).

Where do the entrances of a place come from, which one does a trip aim at, and how does the page address keep it?

## Decision Drivers

- The shape of data comes from a standard: OpenStreetMap maps an entrance as a point of its own, tagged `entrance=*`, apart from the point or the outline of its place (decision 0012).
- The data of the places is fake and read through adapters that check it (decisions 0002 and 0013); no real place may get an entrance it does not have.
- The address of the page holds the trip and opens it again (decision 0047).
- The domain imports no library for geometry (decision 0006).

## Considered Options

- The entrances come with the place, as points; the domain aims at the nearest to the other end of the leg
- The place gives one point to aim at, chosen when the data is made
- Every entrance is asked of the service, which keeps the quickest

## Decision Outcome

Chosen option: « The entrances come with the place, as points; the domain aims at the nearest to the other end of the leg », because it keeps the shape of OpenStreetMap, where an entrance is a point, and needs nothing of the service.

The details of a place may hold its entrances, a list of coordinates that the adapter of the sheet checks. A trip opened from the sheet of the place carries them on its end. The domain aims each end at its entrance nearest, as the crow flies, to the end it comes from or goes to: the destination after the stop or the start, a stop after the start, a start before the stop or the destination. It names the entrance by its side of the place, north, south, east or west. The address holds the entrance chosen in place of the point of the place, with its side; the address opened again keeps that entrance, without the others. The [scenarios of the ability](../../src/features/directions/abilities/find-route/find-route.ability.md) state what the visitor gets.

Only the fake parks get entrances, four, one on each side, a few dozen metres from their point; a real place of the fake city gets none.

### Consequences

- Good, because the data keeps the shape of OpenStreetMap, and lot J reads real entrances without a change of the domain.
- Good, because the address shared or opened again ends where the trip ended.
- Bad, because the entrance nearest as the crow flies is not always the quickest: a river or a fence between them counts for nothing.
- Bad, because a place found by the search, or a trip opened from the address, carries no entrance: only a trip opened from the sheet of the place aims at one.
- Neutral, because a side is the only name of an entrance; an entrance named in the data is left to lot J.

### Confirmation

The scenarios of the ability that finds a route prove the entrance chosen, its side and the address. The unit tests of the fake places prove that only the parks get entrances, and those of the adapter of the sheet that the entrances read are coordinates.

## Pros and Cons of the Options

### The place gives one point to aim at, chosen when the data is made

- Good, because the domain keeps one point per end.
- Bad, because one point cannot be the nearest from every side.

### Every entrance is asked of the service, which keeps the quickest

- Good, because the quickest entrance counts the streets and the fences.
- Bad, because it multiplies the requests of each mode by the number of entrances.
