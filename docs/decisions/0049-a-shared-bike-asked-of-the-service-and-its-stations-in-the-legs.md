---
status: proposed
date: 2026-12-10
decision-makers:
  - oertio
---

# A shared bike asked of the service, and its stations in the legs

## Context and Problem Statement

A visitor chooses a Vélib' on the bike tab: the route walks to a station, rides a shared bike to another station, and walks to the destination; each station shows how many bikes, of them electric, and free docks it had when the route was computed (#364, step 57b of the rebuild plan, #46, as the former app did). Decision 0047 gave the route the shape of a MOTIS itinerary, and decision 0048 put the stop in the query of the port.

Who picks the stations, and where does a route say which they are and what they hold?

## Decision Drivers

- The shape of data comes from a standard, or from the most used open format when there is none (decisions 0012 and 0047).
- The domain never rewrites what the service computes: adapters translate (decision 0013).
- A number the service does not give is never made up.
- The fake service answers until lot J brings a real one; no new external service is called.

## Considered Options

- The rental in the query of the port, as MOTIS takes a rental mode, and the stations in the legs of the route
- The domain asks a second port for the stations and builds the three legs itself

## Decision Outcome

Chosen option: « The rental in the query of the port, as MOTIS takes a rental mode, and the stations in the legs of the route », because MOTIS plans a route with a shared bike itself, from the stations that GBFS feeds give it, and a domain that picked the stations would decide in the service's place where to walk.

The query of the port, `PlanQuery`, takes an optional `rental`, as MOTIS's plan takes the `RENTAL` mode for bicycles. The leg ridden on a shared bike carries its `rental`: the name of the system and its site, as MOTIS's `Rental` gives them, and the two stations, each with its name and three counts. The vehicles and the docks available take the words of GBFS's `station_status`, `num_vehicles_available` and `num_docks_available`. GBFS counts the electric bikes only by type of vehicle, in `vehicle_types_available`, whose types say their `propulsion_type`: the domain keeps their sum, `electricAvailable`, which an adapter computes from these types. A count the service does not give stays out of the leg rather than be made up. The fake engine places stations around each end of the trip and picks them, as a real service would. When no shared bike is of use, the service answers with a route that rides no rental; when its shared bikes do not answer, its answer fails: the domain tells these two answers apart without a second port.

### Consequences

- Good, because a real adapter of lot J reads the legs of MOTIS and the counts of its rental stations into the same shape.
- Good, because the domain keeps one port, and the screen only shows what the route carries.
- Bad, because MOTIS gives the counts of a station by another call, `/api/v1/rentals`: the adapter of lot J must join them to the legs.
- Bad, because a plan of MOTIS does not tell when its GBFS feeds fail: the adapter of lot J must check them to fail its answer.
- Neutral, because the counts are those of the time the route was computed.

### Confirmation

The scenarios of the ability that finds a route prove that a Vélib' is asked of the service, that its route has no other route, and that the visitor's own bike takes its place when the service finds none of use, fails, or the trip has a stop. The unit tests of the fake engine prove which stations it takes and that they stay the same for the same trip; those of the presenters, the three lines, their counts and the time of each part.

## Pros and Cons of the Options

### The domain asks a second port for the stations and builds the three legs itself

- Good, because the stations could be shown on the map apart from a route.
- Bad, because the domain decides where to walk and which station to take, which belongs to the service.
- Bad, because a real service that plans a rental route would be bypassed.
