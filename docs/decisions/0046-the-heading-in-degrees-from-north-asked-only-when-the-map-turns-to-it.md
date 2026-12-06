---
status: proposed
date: 2026-12-06
decision-makers:
  - oertio
  - marc-gavanier
---

# The heading in degrees from north, asked only when the map turns to it

## Context and Problem Statement

A visitor who follows their position wants the map turned to where they face, and a fan on their dot that shows it (#340). The heading comes from the device's compass. On iPhone, Safari reads the compass only once the visitor allowed it, and asks only at a gesture of theirs; the former app asked at the second press of the locate button, when the map turns. The heading stays fake until the end of lot G of the rebuild plan (#46), but the choice decides its shape and how the real service will be plugged in.

In what shape does the domain receive the heading, and when may it be asked?

## Decision Drivers

- No prompt the visitor did not ask for, as for the position (decision 0045).
- The shape of data comes from a standard (decision 0012).
- The heading may be unknown: no compass, no permission, or a desktop computer.

## Considered Options

- A heading in degrees clockwise from true north, or unknown, through a port the domain reads only when the visitor turns the map
- The heading read from the start, through the same port
- The device's raw orientation (the angles alpha, beta and gamma) in the domain

## Decision Outcome

Chosen option: « A heading in degrees clockwise from true north, or unknown, through a port the domain reads only when the visitor turns the map », because it is the unit of `GeolocationCoordinates.heading` in the Geolocation API and of a map's bearing, and because reading it only at that press is where Safari lets the real adapter ask.

The port answers a stream of headings, `undefined` while the heading is unknown. The use case that locates the visitor subscribes to it only when they press the button to turn the map, and leaves it when they put north back up or the map stops following them. Until the real heading comes, its adapter is fake and fixed at 60 degrees. The fan on the dot reads the same adapter; the real one will read the compass without a prompt there, and show nothing until it is allowed.

### Consequences

- Good, because nothing is asked before the visitor's gesture, and the map keeps its orientation while the heading is unknown.
- Good, because the domain never converts angles: the adapter does, from the Device Orientation events.
- Bad, because on iPhone the fan appears only once the visitor turned the map once.
- Neutral, because the priority of the compass over the walking direction and the smoothing of the heading wait for #341.

### Confirmation

The scenarios and unit tests of the ability that locates the visitor prove that the heading is read only once the visitor turns the map, and that an unknown heading leaves the map's orientation as it is.

## Pros and Cons of the Options

### The heading read from the start

- Good, because the fan shows at once on every device.
- Bad, because on iPhone the real adapter could not ask without a gesture, and would stay unknown.

### The device's raw orientation in the domain

- Good, because nothing is lost from the device.
- Bad, because the domain would convert angles that the browser's standard already turns into a compass heading, and would depend on how the phone is held.

## More Information

- [The ability that locates the visitor](../../src/features/map/abilities/locate-me/locate-me.ability.md)
- [The Geolocation API's heading](https://www.w3.org/TR/geolocation/#heading-attribute)
- [The Device Orientation events](https://www.w3.org/TR/orientation-event/)
