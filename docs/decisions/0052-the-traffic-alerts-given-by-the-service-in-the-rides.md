---
status: proposed
date: 2026-12-14
decision-makers:
  - oertio
---

# The traffic alerts given by the service, in the rides

## Context and Problem Statement

A visitor comparing the transit proposals sees which line is disrupted or interrupted, and reads in the detail of a proposal the cause and the end of each message, as the former app did (#382, step 60 of the rebuild plan, #46). The former app asked a service of traffic news of its own and matched the news to the lines by their names. Decision 0047 gave the route the shape of a MOTIS itinerary, and decision 0049 left to the service what it computes. MOTIS gives the alerts of each leg of an itinerary, and of its stops, in the shape of GTFS-Realtime Service Alerts: a cause, an effect, the periods when the alert is active and the stops it names.

Who gives the traffic alerts of a transit route, in what shape, and who decides which ones the visitor reads?

## Decision Drivers

- The domain never rewrites what the service computes: adapters translate (decisions 0013 and 0049).
- The shape of data comes from a standard (decision 0012).
- The fake service answers until lot J brings a real one; no new external service is called.
- No message may pass for a true one: until lot J, every alert is fictitious, and the page says the routes are simulated.
- What the first view does not use loads on demand.

## Considered Options

- The alerts on the ride, in the shape of GTFS-Realtime Service Alerts, as the service gives them
- A port of its own for the traffic news, matched to the lines by the app, as the former app did
- No traffic alert until lot J

## Decision Outcome

Chosen option: « The alerts on the ride, in the shape of GTFS-Realtime Service Alerts, as the service gives them », because the service that computes the route knows which trips and stops an alert touches, and one call gives both.

A ride carries its alerts: for each, the cause and the effect named as GTFS-Realtime names them, the start and the end of its active period when they are known, and the name of the stop it touches, if any. The adapter of MOTIS translates the alerts of a leg and of its stops; the fake service gives a few fictitious alerts on two lines, dated from the day of the trip.

The domain, not the adapter, decides which alerts of a ride the visitor reads and in which order, as GTFS-Realtime asks of a consumer, so that the same rules apply whatever the network; the [scenarios of the ability](../../src/features/directions/abilities/find-route/find-route.ability.md) state them. A stop not served is an alert of no service that names the stop, as GTFS-Realtime gives it, rather than a stop cancelled in the trip, which belongs to the real-time trips of lot J.

The texts are the app's own: the cause and the effect make the message, and the alert's text from the carrier is not read. Until lot J, no text of a carrier exists to be read.

### Consequences

- Good, because one port gives the route and its alerts, and any network that publishes GTFS-Realtime alerts is told without a change of the domain.
- Good, because no message of the fake service imitates a carrier's: the app writes every word.
- Bad, because the visitor does not read the carrier's own explanation; lot J decides whether to show the header text MOTIS gives.

### Confirmation

The scenarios of the ability that finds a route prove which alerts a ride tells, in which order, and which one a proposal carries. The unit tests of the fake service prove the alerts it gives.

## Pros and Cons of the Options

### A port of its own for the traffic news, matched to the lines by the app, as the former app did

- Good, because the news of a network can come from a service apart from the route planner.
- Bad, because the app matches news to rides by the names of lines and stops, a computation that belongs to the service.
- Bad, because a second call, and later a second external service, for each route.

### No traffic alert until lot J

- Good, because nothing fictitious looks like a true disruption.
- Bad, because the screens of lot J would be designed without the alerts they must hold.

## More Information

- [The ability that finds a route](../../src/features/directions/abilities/find-route/find-route.ability.md)
- [MOTIS's plan endpoint](https://github.com/motis-project/motis/blob/master/openapi.yaml)
- [GTFS-Realtime Service Alerts](https://gtfs.org/documentation/realtime/feed-entities/service-alerts/)
