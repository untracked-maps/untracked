---
status: proposed
date: 2026-12-14
decision-makers:
  - oertio
---

# The entrance, the exit and the car given by the service, in the rides

## Context and Problem Statement

In the detail of a transit proposal, the former app told the best entrance of the first station, the car where to board, and the best exit at the end, the one nearest to what follows; for a short transfer it told the visitor to stay in the station (#382, step 60 of the rebuild plan, #46). It computed them from data of its own: the exits of the stations and the place of each exit along the platform. Decision 0047 gave the route the shape of a MOTIS itinerary, and decision 0049 left to the service what it computes. Which exit is nearest to the next step, and which car stops nearest to it, depends on the geometry of the station and of the trip: a computation of the route planner.

Who chooses the entrance, the exit and the car, in what shape do they reach the domain, and who decides when they are told?

## Decision Drivers

- The domain never rewrites what the service computes: adapters translate (decisions 0013 and 0049).
- The shape of data comes from a standard, else the app's own value object (decision 0012).
- The fake service answers until lot J brings a real one; no new external service is called.
- No advice may pass for a true one: until lot J, every entrance, exit and car is fictitious, and the page says the routes are simulated.
- A wrong advice is worse than none.

## Considered Options

- The entrance, the exit and the car on the ride, as the service chooses them
- A port of its own for the stations, and the app choosing the exit nearest to the next step, as the former app did
- No advice on the stations until lot J

## Decision Outcome

Chosen option: « The entrance, the exit and the car on the ride, as the service chooses them », because only the route planner knows the trip and the station together, and a ride can carry its advice the way it carries its alerts (decision 0052).

A ride may carry the entrance where to enter its first station and the exit where to leave its last one, each an app's own value object made of what a GTFS stop of the entrance or exit type tells the rider: its short code and, when known, its name; and the car where to board, as its rank from the front and the number of cars of the train. No standard describes the place where to board, so it is the app's own value object. The adapter gives each piece only when the service knows it: an unknown platform, car or exit gives no advice.

The domain, not the service, decides which of them the visitor reads around a transfer, so that the rule is the same whatever the service; the [scenarios of the ability](../../src/features/directions/abilities/find-route/find-route.ability.md) state it.

### Consequences

- Good, because one port gives the route, its alerts and its advice on the stations, and no app computes the geometry of a station.
- Good, because an unknown piece gives no advice rather than a wrong one.
- Bad, because, as far as this decision knows, no open service gives the car where to board: lot J may find none, and the advice would then disappear.
- Bad, because the exit and the walk after it must agree; the fake service starts the walk at the station, not at the exit.

### Confirmation

The scenarios of the ability that finds a route prove when a ride tells its entrance and its exit, and when it stays in the station. The unit tests of the fake service prove the advice it gives.

## Pros and Cons of the Options

### A port of its own for the stations, and the app choosing the exit nearest to the next step, as the former app did

- Good, because the data of the stations can come from a source apart from the route planner.
- Bad, because the app computes the geometry of a station and of a trip, which belongs to the service.
- Bad, because a second call, and later a second external service, for each route.

### No advice on the stations until lot J

- Good, because nothing fictitious looks like a true exit.
- Bad, because the screens of lot J would be designed without the advice they must hold.

## More Information

- [The ability that finds a route](../../src/features/directions/abilities/find-route/find-route.ability.md)
- [GTFS stops, of the entrance or exit type](https://gtfs.org/documentation/schedule/reference/#stopstxt)
- [Decision 0052, the traffic alerts in the rides](0052-the-traffic-alerts-given-by-the-service-in-the-rides.md)
