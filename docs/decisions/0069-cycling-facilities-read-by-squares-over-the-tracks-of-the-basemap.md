---
status: proposed
date: 2026-12-22
decision-makers:
  - oertio
---

# Cycling facilities read by squares over the tracks of the basemap

## Context and Problem Statement

Step 50 of the rebuild plan (#474, #46) gives the cycling map the colours, the thresholds and the legend of the former app, which tell apart tracks, lanes, contraflows and shared ways.

The map read the vector tiles of IGN. They start at zoom 14, date from January 2024, and name no contraflow: on a tile of the centre of Paris, 87 % of what they call a lane is a contraflow, and 70 % of what they call a shared way is a bus lane. The legend would be false.

Where do the cycling facilities come from, how much of them does the browser ask for, and what remains when the source has nothing?

## Decision Drivers

- The shape and the meaning of data come from a source that tells the kinds apart (decision 0012).
- The browser talks only to declared services, which see as little as possible (decision 0018).
- This repository neither produces nor transforms map data (decision 0002).
- The map is never empty.

## Considered Options

- The open data of Île-de-France Mobilités, read by squares, over the tracks of the basemap
- The same data, read in one file as the transit lines are
- The vector tiles of IGN, with their kinds renamed

## Decision Outcome

Chosen option: « The open data of Île-de-France Mobilités, read by squares, over the tracks of the basemap », because it is the only one that tells the four kinds apart at every zoom without a file of several megabytes.

### The squares

The domain cuts the map into a fixed grid, a tenth of a degree wide and a twentieth high, about six kilometres. Each square is one request, and the domain keeps those already answered. The source gives each segment one point, so a segment belongs to one square and is never drawn twice. The adapter asks for nothing outside a box around the region.

### The basemap underneath

The separate tracks of the basemap are a layer under those of the source. A square that is loading, one that failed and one outside the region therefore look the same, and no code tells them apart.

### The layers on the map

The layers are added once; the segments reach their source as they arrive, instead of drawing the layers again at each square.

### Consequences

- Good, because the legend says what the lines are.
- Good, because an outage needs no message and no fallback of its own.
- Good, because no new service is called, and IGN no longer sees who looks at the cycling map.
- Bad, because the source now sees the area looked at, by squares, also during directions by bike.
- Bad, because the lanes and contraflows of the rest of France are not drawn.
- Bad, because the visitor who looks at the whole region downloads several megabytes.

### Confirmation

The scenarios of the ability prove what is asked for and how often; the unit tests prove the kinds, the box and the thresholds; the stories prove the legend.

## Pros and Cons of the Options

### The same data, read in one file as the transit lines are

- Good, because the source would not see the area looked at.
- Bad, because the file weighs about six megabytes, compressed, for a visitor who looks at one street.

### The vector tiles of IGN, with their kinds renamed

- Good, because tiles are light and cover the whole of France.
- Bad, because nothing in them tells a lane from a contraflow, and nothing is drawn before zoom 14.

## More Information

- [The ability that shows the bike lanes](../../src/features/map/abilities/show-bike-lanes/show-bike-lanes.ability.md)
- [The dataset of Île-de-France Mobilités](https://data.iledefrance-mobilites.fr/explore/dataset/amenagements-velo-en-ile-de-france/)

### History

- 2026-12-22, oertio: first writing.
