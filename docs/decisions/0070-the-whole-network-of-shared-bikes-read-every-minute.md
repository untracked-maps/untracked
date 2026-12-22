---
status: proposed
date: 2026-12-22
decision-makers:
  - oertio
---

# The whole network of shared bikes read every minute

## Context and Problem Statement

Step 51 of the rebuild plan (#477, #46) shows on the cycling map how many bikes can be taken at each station. The directions already use the stations of a simulated network, in the shape of GBFS, invented around each trip (decision 0049).

The former app asked an open data service for the stations of the area looked at, 350 milliseconds after each move of the map. The network of Paris has about 1,500 stations; the fields used weigh 84 kB compressed, received in about a second. Ten readings over nine minutes show that the counts change every one to two minutes.

How much of the network does the browser ask for, how often, and how do the map and the directions tell the same counts?

## Decision Drivers

- The shape of data comes from a standard (decision 0012), read behind a port (decision 0013).
- The browser tells the services as little as possible (decision 0018).
- Counts out of date are never shown.
- A trip never sends to a station the map does not have, and features never import each other (decision 0006).

## Considered Options

- The whole network, read every minute while the stations are looked at
- The stations of the area looked at, read after each move
- The whole network, read once

## Decision Outcome

Chosen option: « The whole network, read every minute while the stations are looked at », because the service learns nothing of where the visitor is, and because the same rule covers a move, a return to the app and an outage.

### The port

The ability reads a network, its name, its site and its stations, in the terms of GBFS. A count the source does not give is absent, never zero. A reading that fails, or takes more than ten seconds, is an outage. The adapter also tells the area of the network, so that nothing is read for a view elsewhere.

### One simulated network

The simulated network is a library that both features read through their own adapters. The map and the directions are to be connected to a real service together: until then, one of them alone would contradict the other.

### The layers on the map

The stations are a symbol layer kept above all the others, and MapLibre settles the overlaps.

### Consequences

- Good, because the service sees neither the area looked at nor the way ridden during the guidance.
- Good, because the stations are already there when the visitor moves the map.
- Bad, because an hour of guidance by bike costs about five megabytes once the source is real.
- Bad, because the counts of a trip are those of the moment it is computed, while the map renews its own.
- Neutral, because the stations of each trip change: they now come from the shared network.

### Confirmation

The scenarios of the ability prove when the network is read and what an outage does; the unit tests prove the counts, the texts and the layer; dependency-cruiser proves that the features stay apart.

## Pros and Cons of the Options

### The stations of the area looked at, read after each move

- Good, because each reading weighs a few kilobytes.
- Bad, because the service would follow the visitor street by street during the guidance.
- Bad, because the stations would appear after each move, and the return to the app would need a rule of its own.

### The whole network, read once

- Good, because it costs the least.
- Bad, because the counts would be false within minutes.

## More Information

- [The ability that shows the bike stations](../../src/features/map/abilities/show-bike-stations/show-bike-stations.ability.md)
- [The specification of GBFS](https://gbfs.org/documentation/reference/)

### History

- 2026-12-22, oertio: first writing.
