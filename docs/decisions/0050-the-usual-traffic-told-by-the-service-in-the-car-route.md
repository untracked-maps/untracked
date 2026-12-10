---
status: proposed
date: 2026-12-10
decision-makers:
  - oertio
---

# The usual traffic told by the service, in the car route

## Context and Problem Statement

A visitor going by car gets a time that counts the traffic they will usually meet at the hour they leave, and reads how it was estimated (#371, step 58 of the rebuild plan, #46, as the former app did). Decision 0047 gave the route the shape of a MOTIS itinerary, decision 0048 put the stop in the query of the port, and decision 0049 left to the service what it computes. MOTIS computes a car route on free-flowing roads and says nothing of traffic.

Who knows the usual traffic, and where does a route say how its time was estimated?

## Decision Drivers

- The domain never rewrites what the service computes: adapters translate (decisions 0013 and 0049).
- A figure the service does not give is never made up.
- The fake service answers until lot J brings a real one; no new external service is called.
- What the first view does not use loads on demand.
- The shape of data comes from a standard, or from the most used open format when there is none (decision 0012).

## Considered Options

- The traffic in the car route, as the service tells it, and the time already counting it
- The domain slows the time of the service from a profile of its own

## Decision Outcome

Chosen option: « The traffic in the car route, as the service tells it, and the time already counting it », because the traffic belongs to the computation of the time: a service that knows it routes differently when a road is busy, and a domain that slowed a time afterwards would not know which roads the route takes.

A car route carries an optional `traffic`, beside its times: either the usual traffic, with a level among four (`light`, `moderate`, `heavy`, `severe`) and the hour it belongs to, or a statement that it was estimated on free-flowing roads. The departure and arrival of the route already count the traffic. What the visitor is told of each case is the scenarios of the ability that finds a route. The fake engine reads the level from a weekly profile of its own, in the time of Paris, loaded with it on demand; the domain computes no traffic of its own.

The four levels are a vocabulary of our own, as decision 0012 allows when no standard fits. DATEX II, the European standard of traffic data (CEN/TS 16157), is set aside: its traffic status describes the state of a road section measured at a moment, while the route carries the usual level of a whole trip at an hour, and its most severe status means traffic at a standstill, not a heavy usual traffic. MOTIS and OpenTripPlanner, the planners of decision 0047, have no traffic in their itineraries to take it from. An adapter of a source that speaks DATEX II translates its statuses into these levels.

### Consequences

- Good, because the domain shows what the route carries, and keeps one port.
- Good, because a real service that knows the traffic fills the same field.
- Bad, because MOTIS knows no traffic: the adapter of lot J needs another source for it, or carries no traffic and says nothing.
- Bad, because the levels are no standard's: each adapter must translate its source into them.
- Neutral, because the level is that of the hour the route was computed for, not of the moment it is driven.

### Confirmation

The scenarios of the ability that finds a route prove that a car route tells the traffic the service gives, or that it was estimated on free-flowing roads, or nothing. The unit tests of the fake engine prove its profile, its slower times, the hour it reads when the car must arrive by a time, and the one level of a trip with a stop.

## Pros and Cons of the Options

### The domain slows the time of the service from a profile of its own

- Good, because any service that answers free-flowing times would be slowed alike.
- Bad, because the domain computes a figure that belongs to the service, against decision 0049.
- Bad, because the profile would load with the domain, in the first view.

## More Information

- [The ability that finds a route](../../src/features/directions/abilities/find-route/find-route.ability.md)
- [MOTIS's plan endpoint](https://github.com/motis-project/motis/blob/master/openapi.yaml)
