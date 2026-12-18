---
status: proposed
date: 2026-12-18
decision-makers:
  - oertio
---

# An arrival kept on the device in the shape of schema.org

## Context and Problem Statement

When a guidance has led the visitor to a place, the app asks later how the place was, once per place (#435, step 68 of the rebuild plan, #46; the rules are the scenarios of the ability). The app must therefore remember an arrival across reloads, and the places it already asked about. The guidance belongs to the directions feature, the reviews to the places feature, and features never import each other (decision 0006). The end of a trip knew a name and coordinates, not which place it was: an address and a place looked alike.

What does the device keep, in what shape, and how does an arrival reach the places feature?

## Decision Drivers

- The shape of data comes from a standard (decision 0012).
- Only routes compose features (decision 0010).
- Nothing leaves the device, and the « Who sees what » page says what stays on it (decision 0018).
- What the first view does not use loads on demand.

## Considered Options

- The end of the trip carries the identifier of the place; the arrivals kept in `localStorage` as schema.org `ArriveAction`s
- The arrivals kept in IndexedDB, next to the reviews
- The place found again from the coordinates of the end of the trip

## Decision Outcome

Chosen option: « The end of the trip carries the identifier of the place; the arrivals kept in `localStorage` as schema.org `ArriveAction`s », because an arrival is a few words that `localStorage` reads at once, and schema.org's `ArriveAction` already names its place, `toLocation`, and its time, `endTime`.

The point at the end of a trip gets an optional `id`, set by the route when the trip leads to a place: from the sheet of a place in the area, or from a place chosen in the search of a field. An address, a street, a touched point and a place out of the area carry none. The directions feature tells when a guidance ends: the visitor confirmed the arrival, or the guidance stopped. A new ability of the places feature, `ask-how-it-was`, turns these ends, the returns to the app, whether nothing else is open, and the visitor's answers into the question to show. Its ports read and write the memory, tell whether a place is rated, and give the time. The device adapter keeps the arrivals and the identifiers of the places asked about under the `localStorage` key `untracked-arrivals`, and checks each one it reads. The route passes the review adapter as the port that tells whether a place is rated. The ability and its adapters load after the first view; the card loads when a question is shown.

### Consequences

- Good, because the trip says which place it leads to, which a later step can use as well.
- Good, because the memory holds no position: only the place, the time of the arrival and the places asked about. The « Who sees what » page says so.
- Bad, because the backup of Mes lieux does not carry the arrivals, as it does not carry the reviews.
- Bad, because the list of places asked about grows by one entry per place the visitor was guided to, and is never trimmed.

### Confirmation

The scenarios of the ability prove when the visitor is asked, once per place, never about a rated place, about the most recent arrival first, and never when something else is open. The unit tests of the device adapter prove what it keeps and refuses; those of the ends of a guidance prove when a guidance ends.

## Pros and Cons of the Options

### The arrivals kept in IndexedDB, next to the reviews

- Good, because the reviews and the arrivals would share one database.
- Bad, because IndexedDB answers asynchronously and needs a schema version for a few words.

### The place found again from the coordinates of the end of the trip

- Good, because the trip stays as it was.
- Bad, because a place and an address at the same coordinates look alike, and a large place is reached by an entrance away from its coordinates (decision 0055).

## More Information

- [The ability that asks how a place was](../../src/features/places/abilities/ask-how-it-was/ask-how-it-was.ability.md)
- [schema.org's ArriveAction](https://schema.org/ArriveAction)
