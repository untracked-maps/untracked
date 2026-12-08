---
status: proposed
date: 2026-12-08
decision-makers:
  - oertio
---

# A stop asked of the service, and kept in the address

## Context and Problem Statement

A visitor adds a stop on the way: the route goes from the start to the stop, then from the stop to the destination (#358, step 56b of the rebuild plan, #46, as the former app did). Decision 0047 gave the route the shape of a MOTIS itinerary and asked the steps to come to extend that shape in the same way. The stop must also survive a reload and a shared link, as the rest of the trip does.

Who chains the two legs, how does a route say where it stops, and how does the address hold the stop?

## Decision Drivers

- The shape of data comes from a standard, or from the most used open format when there is none (decisions 0012 and 0047).
- The domain never rewrites what the service computes: adapters translate (decision 0013).
- The address is a public contract: a key once written must keep its meaning (decision 0015).
- The fake service answers until lot J brings a real one.

## Considered Options

- The stop in the query of the port, as MOTIS and OpenTripPlanner take a `via`, chained by the fake engine
- The domain asks the port twice and joins the two routes

## Decision Outcome

Chosen option: « The stop in the query of the port, as MOTIS and OpenTripPlanner take a `via`, chained by the fake engine », because the planners compute a route through a stop themselves, and a domain that joins two routes would decide in the service's place how long to wait and which way to go.

The query of the port, renamed `PlanQuery`, takes the time, whether to arrive by it and an optional `via`, as the query of MOTIS's plan does. A route through a stop carries a `stop`: where it is, how many legs come before it, and when the route goes on. A real adapter will read it from the boundary between the legs of the itinerary answered. The route says it itself rather than leave the domain to find it among the legs, because a route by transit has many boundaries between legs, and only the service knows which one is the stop. The fake engine joins two of its own routes: the second leaves when the first arrives, and a route that must arrive at a time plans its last leg first.

The address writes the stop under its own key, between the two ends: `from=position&via=48.84434%2C2.37301%2CGare+de+Lyon&to=…`, in the shape of the ends. A stop it cannot read is left out, and the route goes straight.

### Consequences

- Good, because a real service will compute the route through the stop as it knows how, with its own waits and transfers.
- Good, because a link with a stop reopens the same trip.
- Bad, because, as far as is known today, MOTIS and OpenTripPlanner may take only a transit stop as `via`, not any point: the adapter of lot J must check it, and may have to chain two routes itself for a stop elsewhere.
- Neutral, because the key `via` now belongs to the trip in the address, and keeps this meaning.

### Confirmation

The scenarios of the ability that finds a route prove that a route with a stop goes through it, has no other route, keeps the stop on a swap, a change of mode and a reload, and loses it on a new trip or when it is removed. The unit tests of the domain prove that the port is asked for the stop; those of the fake engine, how the two legs are chained.

## Pros and Cons of the Options

### The domain asks the port twice and joins the two routes

- Good, because the port keeps two ends only.
- Bad, because the domain decides the wait at the stop and the order of the legs, which belong to the service.
- Bad, because a real service that takes a `via` would be asked twice for what it answers at once.
