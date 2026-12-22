# Feature: Show the bike stations

> Wherever the cycling map is shown, close enough to tell the stations apart,
> the visitor sees how many bikes can be taken at each station of the bike
> share, to the minute. The whole network is asked for at once, so that the
> service never learns the area the visitor looks at. A count the service does
> not give is never replaced by another, and counts out of date are never
> shown.

## Rule: The bikes are counted every minute, only while the visitor looks at the stations

### Scenario: The visitor looks at the cycling map for two minutes

- When the visitor uses the map as follows
  | second | map     | zoom | app   |
  | ------ | ------- | ---- | ----- |
  | 0      | cycling | 13.5 | shown |
  | 125    | plan    | 13.5 | shown |
- Then the bikes are counted at the seconds "0, 60, 120"

### Scenario: The visitor is too far to tell the stations apart, then zooms in

- When the visitor uses the map as follows
  | second | map     | zoom | app   |
  | ------ | ------- | ---- | ----- |
  | 0      | cycling | 13.4 | shown |
  | 90     | cycling | 14   | shown |
  | 100    | cycling | 16   | shown |
- Then the bikes are counted at the seconds "90"

### Scenario: The visitor leaves the app, then comes back

- When the visitor uses the map as follows
  | second | map     | zoom | app    |
  | ------ | ------- | ---- | ------ |
  | 0      | cycling | 15   | shown  |
  | 30     | cycling | 15   | hidden |
  | 100    | cycling | 15   | shown  |
- Then the bikes are counted at the seconds "0, 100"

### Scenario: The visitor looks at another map

- When the visitor uses the map as follows
  | second | map  | zoom | app   |
  | ------ | ---- | ---- | ----- |
  | 0      | plan | 15   | shown |
- Then the bikes are never counted

### Scenario: The visitor looks at a town without the bike share while its service is down

- Given the service answers from these seconds
  | second | answers |
  | ------ | ------- |
  | 0      | no      |
- When the visitor uses the map as follows
  | second | map     | area | zoom | app   |
  | ------ | ------- | ---- | ---- | ----- |
  | 0      | cycling | Lyon | 15   | shown |
- Then the bikes are never counted
- And the visitor is told of no outage

## Rule: No bike can be taken at a station that does not rent

### Scenario: The stations of a network

- Then these bikes can be taken
  | renting | bikes | can be taken |
  | ------- | ----- | ------------ |
  | yes     | 5     | 5            |
  | yes     | 0     | 0            |
  | no      | 3     | 0            |

## Rule: During an outage the bikes are unknown, and the visitor is told once

### Scenario: The service stops answering, then answers again

- Given the service answers from these seconds
  | second | answers |
  | ------ | ------- |
  | 0      | yes     |
  | 50     | no      |
  | 170    | yes     |
- When the visitor uses the map as follows
  | second | map     | zoom | app   |
  | ------ | ------- | ---- | ----- |
  | 0      | cycling | 15   | shown |
  | 185    | plan    | 15   | shown |
- Then the bikes are known, then unknown, in turn at the seconds "0, 60, 180, 185"
- And the visitor is told of the outage at the seconds "60"

### Scenario: The visitor comes back during the same outage

- Given the service answers from these seconds
  | second | answers |
  | ------ | ------- |
  | 0      | no      |
- When the visitor uses the map as follows
  | second | map     | zoom | app   |
  | ------ | ------- | ---- | ----- |
  | 0      | cycling | 15   | shown |
  | 20     | plan    | 15   | shown |
  | 40     | cycling | 15   | shown |
- Then the visitor is told of the outage at the seconds "0"

## Rule: A station touched tells what it has

### Scenario: The visitor touches a station

- When the visitor touches the station "rivoli" of a network with "rivoli" and "bastille"
- Then the visitor is told about the station "rivoli"

### Scenario: The station touched has left the network

- When the visitor touches the station "nation" of a network with "rivoli" and "bastille"
- Then the visitor is told about no station
