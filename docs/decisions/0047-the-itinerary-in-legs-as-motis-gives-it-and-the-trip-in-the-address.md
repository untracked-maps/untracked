---
status: proposed
date: 2026-12-07
decision-makers:
  - oertio
  - marc-gavanier
---

# The itinerary in legs, as MOTIS gives it, and the trip in the address

## Context and Problem Statement

A visitor asks for directions to a place, and gets a route for each of four modes: on foot, by bike, by transit and by car (#348, step 53 of the rebuild plan, #46). The directions service stays fake for the whole of lot I, but the shape of a route decides how the real service will be plugged in, and the steps to come add other routes, steps, stops, prices and lines to it. The trip asked must also survive a reload and a shared link, as the view of the map does (decision 0015).

In what shape does the domain receive a route, where does the trip live in the address, and what answers until a real service does?

## Decision Drivers

- The shape of data comes from a standard, or from the most used open format when there is none (decision 0012).
- One shape for the four modes: a transit route is walks and rides one after the other.
- The address of the page never holds the visitor's position: a shared link must not give away where the sender stands (#348).
- The sealed app computes no data of its own: the fake service draws nothing that looks like a real street.
- A library loads at the first gesture that needs it.

## Considered Options

- A route in legs, as the itineraries of MOTIS and OpenTripPlanner give them, the trip in the fragment beside the view, a fake engine loaded at the first route
- A route as a GeoJSON line with a duration, the trip in the query string
- The trip kept on the device only

## Decision Outcome

Chosen option: « A route in legs, as the itineraries of MOTIS and OpenTripPlanner give them, the trip in the fragment beside the view, a fake engine loaded at the first route », because MOTIS, which Transitous serves openly, and OpenTripPlanner, the other open planner, both answer a route as a departure, an arrival, a distance and legs, each with its mode and its line. No international standard describes a computed route; their shared shape is the most used open one.

The domain keeps the shape of that itinerary, a list of legs each with its mode and its line, in its own words, as decision 0013 wants: `departure`, `arrival`, `distance` in metres, and `legs`, each with a `mode` (`walk`, `bike`, `transit` or `car`) and a `path` of at least two points. The adapter of a real service will translate MOTIS's `startTime`, `endTime`, `legGeometry`, its distances per leg and its modes in capitals. The steps to come add the other parts of the same itinerary, in the same way.

The trip is written after the view, in the fragment: `#map=…&from=position&to=48.86%2C2.36%2CBoulangerie+Lune`. Each end is the word `position`, or a latitude, a longitude and a name, checked when they are read. The ability that keeps the view stays the one writer of the fragment, as decision 0015 wants: the ability that finds a route reads and checks its own keys, and gives the view's ability the part to write after the view, so that the two never overwrite each other.

A fake engine answers behind the same port until a real service does: it draws a staircase between the two ends, at a fixed speed for each mode, and loads at the first route asked, in its own chunk.

### Consequences

- Good, because the real adapter will translate MOTIS's answer field by field, and the domain will not change shape.
- Good, because a reload or a shared link reopens the same trip, and a shared link never gives away where the sender stands.
- Bad, because the fragment grows with the trip, and its commas and spaces are escaped.
- Neutral, because the staircase never follows a street: it shows the shape of a route, not a real one.

### Confirmation

The scenarios of the ability that finds a route prove that the address holds the word `position` and no coordinates, and that a trip read from the address reopens. The unit tests of the fragment check every end read; those of the engine, its answer for each mode.

## Pros and Cons of the Options

### A route as a GeoJSON line with a duration

- Good, because the map draws it as it is.
- Bad, because transit would need a second shape, for its walks and its rides.

### The trip in the query string

- Good, because a server could read it.
- Bad, because the app is static and keeps the view in the fragment (decision 0015): two places for one address.

### The trip kept on the device only

- Good, because nothing goes in the address.
- Bad, because a reload or a shared link loses the directions.

## More Information

- [The ability that finds a route](../../src/features/directions/abilities/find-route/find-route.ability.md)
- [MOTIS's plan endpoint](https://github.com/motis-project/motis/blob/master/openapi.yaml)
- [OpenTripPlanner's itineraries](https://docs.opentripplanner.org/en/latest/apis/GraphQL-Tutorial/)
