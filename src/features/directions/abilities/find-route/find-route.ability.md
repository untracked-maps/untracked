# Feature: Find a route

> The visitor wants to go to a place they found.
> They get a route from where they are, on foot, by bike, by transit and by
> car, with how long each takes, and can change the start or the destination.

## Rule: A route starts from the position of the visitor

### Scenario: The position of the visitor is known

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the route starts at longitude 2.3499 and latitude 48.853
- And the route ends at longitude 2.36 and latitude 48.86
- And the start is "the position of the visitor"

### Scenario: The position of the visitor is on its way

- Given the position of the visitor has not arrived yet
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the visitor is told that the route is being computed

### Scenario: The position of the visitor arrives

- Given the position of the visitor has not arrived yet
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the position of the visitor arrives at longitude 2.3499 and latitude 48.853
- Then the route starts at longitude 2.3499 and latitude 48.853
- And the route ends at longitude 2.36 and latitude 48.86

## Rule: A route asked for is given up when the visitor turns to something else before it opens

> Without network, the route opens only once the network is back. By then, the
> visitor may have gone on: nothing opens on its own over what they do.

### Scenario: The visitor closes the sheet they asked from

- Given the visitor has asked for directions from the sheet of "Boulangerie Lune", without network
- When the visitor closes the sheet they asked from
- And the network is back for the route
- Then no route opens

### Scenario: The visitor opens something else

- Given the visitor has asked for directions from the sheet of "Boulangerie Lune", without network
- When the visitor opens something else
- And the network is back for the route
- Then no route opens

### Scenario: The visitor waits

- Given the visitor has asked for directions from the sheet of "Boulangerie Lune", without network
- When the network is back for the route
- Then the route to "Boulangerie Lune" opens

## Rule: The visitor is told that the route is coming when it takes long to open

> The first route of a visit loads its screen, which takes seconds on a slow
> network. A wait too short to be noticed tells nothing.

### Scenario: The network is slow

- Given the visitor has asked for directions to "Boulangerie Lune"
- When the route has not opened after 2 seconds
- Then the visitor is told that the route is loading

### Scenario: The network is fast

- Given the visitor has asked for directions to "Boulangerie Lune"
- When the route opens after 200 milliseconds
- Then the visitor is not told that the route is loading

## Rule: Without the position of the visitor, the visitor chooses where to start

### Scenario: The visitor refuses to share their position

- Given the visitor refuses to share their position
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the visitor is asked to choose where to start

### Scenario: The device cannot find the position

- Given the device cannot find the position of the visitor
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the visitor is asked to choose where to start

### Scenario: The position does not arrive in time

- Given the position of the visitor does not arrive in time
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the visitor is asked to choose where to start

### Scenario: The visitor chooses where to start

- Given the visitor refuses to share their position
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to start from "Gare de Lyon" at longitude 2.3734 and latitude 48.8443
- Then the route starts at longitude 2.3734 and latitude 48.8443
- And the route ends at longitude 2.36 and latitude 48.86

## Rule: Every mode is computed at once

### Scenario: The visitor gets a time for each mode

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes take:
  | mode | minutes |
  | walk | 25 |
  | bike | 9 |
  | transit | 14 |
  | car | 11 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the route "walk" takes 25 minutes
- And the route "bike" takes 9 minutes
- And the route "transit" takes 14 minutes
- And the route "car" takes 11 minutes

## Rule: The visitor changes the start or the destination

### Scenario: The visitor chooses another destination

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to go to "Gare de Lyon" at longitude 2.3734 and latitude 48.8443
- Then the route starts at longitude 2.3499 and latitude 48.853
- And the route ends at longitude 2.3734 and latitude 48.8443

### Scenario: The visitor swaps the start and the destination

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor swaps the start and the destination
- Then the route starts at longitude 2.36 and latitude 48.86
- And the route ends at longitude 2.3499 and latitude 48.853
- And the start is "Boulangerie Lune"
- And the destination is "the position of the visitor"

### Scenario: A spot takes its address once it arrives

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Point sélectionné" at longitude 2.36 and latitude 48.86
- And the spot at longitude 2.36 and latitude 48.86 is named "12 Rue de Tolbiac"
- Then the destination is "12 Rue de Tolbiac"

### Scenario: Another spot leaves the destination as it is

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Point sélectionné" at longitude 2.36 and latitude 48.86
- And the spot at longitude 2.37 and latitude 48.84 is named "12 Rue de Tolbiac"
- Then the destination is "Point sélectionné"

### Scenario: The destination keeps its name when another spot is named

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Point sélectionné" at longitude 2.36 and latitude 48.86
- And the spot at longitude 2.36 and latitude 48.86 is named "12 Rue de Tolbiac"
- And the spot at longitude 2.37 and latitude 48.84 is named "Gare de Lyon"
- Then the destination is "12 Rue de Tolbiac"

## Rule: The mode last chosen is kept

### Scenario: A first route is on foot

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the route shown is "walk"

### Scenario: The visitor chose the bike last time

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the visitor last chose the "bike"
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the route shown is "bike"

### Scenario: The visitor chooses the car

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "car"
- Then the route shown is "car"

### Scenario: The next route keeps the car

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "car"
- And the visitor closes the directions
- And the visitor asks for directions to "Gare de Lyon" at longitude 2.3734 and latitude 48.8443
- Then the route shown is "car"

## Rule: The visitor chooses the type of bike, kept on the device

### Scenario: A first bike ride is on a regular bike

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the type of bike shown is "regular"
- And the bike route is asked at the usual speed of the service

### Scenario: The electric bike rides at 22 km/h

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "electric" bike
- Then the type of bike shown is "electric"
- And the bike route is asked at 22 km/h

### Scenario: Another type of bike computes the bike route only

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "electric" bike
- Then the route "bike" was asked 2 times
- And the route "walk" was asked 1 time

### Scenario: The visitor chose the electric bike last time

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the visitor last chose the "electric" bike
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the type of bike shown is "electric"
- And the bike route is asked at 22 km/h

### Scenario: The next route keeps the electric bike

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "electric" bike
- And the visitor closes the directions
- And the visitor asks for directions to "Gare de Lyon" at longitude 2.3734 and latitude 48.8443
- Then the type of bike shown is "electric"

### Scenario: The address holds no type of bike

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "electric" bike
- Then the address of the page does not hold "electric"

## Rule: The visitor takes a Vélib', a bike shared at stations

### Scenario: A Vélib' is asked of the service as a shared bike

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "shared" bike
- Then the type of bike shown is "shared"
- And the bike route is asked with a shared bike
- And the bike route is asked at the usual speed of the service

### Scenario: The visitor's own bike is not asked as a shared bike

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "electric" bike
- Then the bike route is asked without a shared bike

### Scenario: A Vélib' route has no other route

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the visitor last chose the "bike"
- And the routes by bike take:
  | minutes | metres |
  | 24 | 5000 |
  | 27 | 5200 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "shared" bike
- Then the route "bike" takes 24 minutes
- And there is no other route
- And the route chosen is not called the fastest

## Rule: A Vélib' that cannot be taken gives way to the visitor's own bike

### Scenario: A Vélib' route says nothing of the visitor's own bike

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "shared" bike
- Then the route "bike" is ridden on a Vélib'
- And no Vélib' gives way to the visitor's own bike

### Scenario: The service finds no Vélib' of use on the trip

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the service finds no Vélib' of use on the trip
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "shared" bike
- Then the bike route is asked without a shared bike
- And the Vélib' gives way to the visitor's own bike, as "useless"

### Scenario: The Vélib' service does not answer

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the Vélib' service does not answer
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "shared" bike
- Then the bike route is asked without a shared bike
- And the Vélib' gives way to the visitor's own bike, as "down"

### Scenario: A trip with a stop takes no Vélib'

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to stop at "Gare de Lyon" at longitude 2.3734 and latitude 48.8443
- And the visitor chooses the "shared" bike
- Then no bike route is asked with a shared bike
- And the Vélib' gives way to the visitor's own bike, as "stop"

### Scenario: The visitor's own bike ridden on purpose says nothing of a Vélib'

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the service finds no Vélib' of use on the trip
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "shared" bike
- And the visitor chooses the "regular" bike
- Then no Vélib' gives way to the visitor's own bike

### Scenario: The visitor's own bike that replaces a Vélib' has other routes

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the visitor last chose the "bike"
- And the service finds no Vélib' of use on the trip
- And the routes by bike take:
  | minutes | metres |
  | 24 | 5000 |
  | 27 | 5200 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "shared" bike
- Then the route "bike" takes 24 minutes
- And the other routes are:
  | minutes | compared |
  | 27 | 3 minutes more |

## Rule: A mode the service finds no route for, or that does not answer, says so alone, and the visitor asks it again

### Scenario: The service finds no route by transit, and the other modes stay

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the service finds no route by "transit"
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the route "transit" is not found
- And the route "walk" takes 60 minutes

### Scenario: The service finds no route by car while the car is chosen

- Given the visitor last chose the "car"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the service finds no route by "car"
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the route shown is "car"
- And the route "car" is not found

### Scenario: The service does not answer by transit, and the other modes stay

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the service does not answer by "transit"
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the service did not answer for the route "transit"
- And the route "walk" takes 60 minutes

### Scenario: Asking again a mode that did not answer computes it again

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the service does not answer by "transit"
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the service answers by "transit" again
- And the visitor asks for the route "transit" again
- Then the route "transit" takes 10 minutes

### Scenario: Asking again asks the mode that did not answer, and no other

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the service does not answer by "transit"
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor asks for the route "transit" again
- Then the route "walk" was asked 1 time
- And the route "transit" was asked 2 times

### Scenario: The visitor's own bike that does not answer after a Vélib' says the bike route did not answer

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the service does not answer by "bike"
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "shared" bike
- Then the service did not answer for the route "bike"

## Rule: The car route counts the usual traffic the service knows

### Scenario: The car route tells the usual traffic of its departure

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the service knows the usual traffic "heavy" at "2026-12-11T17:00Z" for the car
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the route "car" counts the usual traffic "heavy" at "2026-12-11T17:00Z"

### Scenario: A car route estimated on free-flowing roads says so

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the service estimates the car on free-flowing roads
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the route "car" is estimated on free-flowing roads

### Scenario: A car route the service tells nothing of the traffic of says nothing of it

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the route "car" says nothing of the traffic

### Scenario: The car route with a stop tells the traffic once

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the service knows the usual traffic "moderate" at "2026-12-08T10:00Z" for the car
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to stop at "Gare de Lyon" at longitude 2.3734 and latitude 48.8443
- Then the route "car" counts the usual traffic "moderate" at "2026-12-08T10:00Z"

## Rule: Transit routes are proposals, one for each combination of lines

### Scenario: Routes on the same lines make one proposal with its next departures

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 2 | 17 | M 21 > M 22 |
  | 4 | 22 | M 21 |
  | 3 | 25 | Bus 990 |
  | 7 | 22 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the proposals are:
  | lines | leaves |
  | M 21 | 1, 4, 7 |
  | M 21 > M 22 | 2 |
  | Bus 990 | 3 |

### Scenario: A proposal keeps its next three departures

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 4 | 22 | M 21 |
  | 7 | 22 | M 21 |
  | 10 | 22 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the proposals are:
  | lines | leaves |
  | M 21 | 1, 4, 7 |

### Scenario: A route on foot only is not a proposal

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 0 | 30 | |
  | 3 | 25 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the proposals are:
  | lines | leaves |
  | Bus 990 | 3 |
- And the route "transit" takes 25 minutes

### Scenario: Four proposals at most

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 2 | 17 | M 21 > M 22 |
  | 3 | 25 | Bus 990 |
  | 4 | 24 | T 21 |
  | 5 | 20 | RER F |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the proposals are:
  | lines | leaves |
  | M 21 | 1 |
  | M 21 > M 22 | 2 |
  | RER F | 5 |
  | Bus 990 | 3 |

### Scenario: The first proposal is chosen

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 3 | 25 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the route "transit" takes 22 minutes
- And the proposal chosen is "M 21"
- And there is no other route

### Scenario: The visitor chooses another proposal

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 3 | 25 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the proposal "Bus 990"
- Then the route "transit" takes 25 minutes
- And the proposal chosen is "Bus 990"

### Scenario: Another time comes back to the first proposal

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 3 | 25 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the proposal "Bus 990"
- And the visitor chooses to leave at "2026-12-07T18:30Z"
- Then the proposal chosen is "M 21"

## Rule: A transit proposal costs the price the service gives, never one the app computes

### Scenario: Each proposal costs the price the service gives

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines | fare |
  | 1 | 22 | M 21 > RER F | 2.55 EUR |
  | 3 | 25 | Bus 990 | 2.05 EUR |
  | 4 | 24 | M 21 > Bus 990 | 4.60 EUR |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the proposals cost:
  | lines | fare |
  | M 21 > RER F | 2.55 EUR |
  | Bus 990 | 2.05 EUR |
  | M 21 > Bus 990 | 4.60 EUR |

### Scenario: A proposal has no price when the service gives none

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines | fare |
  | 1 | 22 | M 21 | 2.55 EUR |
  | 3 | 25 | Bus 990 | |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the proposals cost:
  | lines | fare |
  | M 21 | 2.55 EUR |
  | Bus 990 | |

### Scenario: A proposal costs the price of its own departure

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines | fare |
  | 1 | 22 | M 21 | 2.55 EUR |
  | 4 | 22 | M 21 | 2.30 EUR |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the proposals cost:
  | lines | fare |
  | M 21 | 2.55 EUR |

## Rule: A transit proposal tells the traffic alerts the service gives on its rides, gravest first

### Scenario: A proposal warns of the gravest alert of its lines, and stays proposed

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 > M 22 |
  | 3 | 25 | Bus 990 |
- And the service gives these traffic alerts:
  | line | effect | cause | stop | from | until |
  | M 21 | SIGNIFICANT_DELAYS | TECHNICAL_PROBLEM | | -60 | 120 |
  | M 22 | NO_SERVICE | MAINTENANCE | | -60 | 120 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the proposals warn:
  | lines | warning |
  | M 21 > M 22 | M 22 interrupted |
  | Bus 990 | |

### Scenario: A ride tells its alerts, the line interrupted, then a stop not served, then a disruption

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 22 |
- And the service gives these traffic alerts:
  | line | effect | cause | stop | from | until |
  | M 22 | SIGNIFICANT_DELAYS | TECHNICAL_PROBLEM | | -60 | 120 |
  | M 22 | NO_SERVICE | CONSTRUCTION | Square Aubépine | -60 | 120 |
  | M 22 | NO_SERVICE | MAINTENANCE | | -60 | 120 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the ride on "M 22" tells:
  | level | cause | stop |
  | interrupted | MAINTENANCE | |
  | not-served | CONSTRUCTION | Square Aubépine |
  | disrupted | TECHNICAL_PROBLEM | |

### Scenario: A stop not served passes ahead of a disruption on the proposal

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 > M 22 |
- And the service gives these traffic alerts:
  | line | effect | cause | stop | from | until |
  | M 21 | DETOUR | CONSTRUCTION | | -60 | 120 |
  | M 22 | NO_SERVICE | CONSTRUCTION | Square Aubépine | -60 | 120 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the proposals warn:
  | lines | warning |
  | M 21 > M 22 | M 22 not-served Square Aubépine |

### Scenario: An alert counts only while it is active during the ride

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 10 | 20 | M 22 |
- And the service gives these traffic alerts:
  | line | effect | cause | stop | from | until |
  | M 22 | SIGNIFICANT_DELAYS | TECHNICAL_PROBLEM | | -60 | 9 |
  | M 22 | NO_SERVICE | MAINTENANCE | | 31 | 120 |
  | M 22 | REDUCED_SERVICE | STRIKE | | 30 | |
  | M 22 | DETOUR | CONSTRUCTION | | | 10 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the ride on "M 22" tells:
  | level | cause | stop |
  | disrupted | STRIKE | |
  | disrupted | CONSTRUCTION | |

### Scenario: Each departure tells the alerts active during its own ride

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 22 |
  | 40 | 22 | M 22 |
- And the service gives these traffic alerts:
  | line | effect | cause | stop | from | until |
  | M 22 | SIGNIFICANT_DELAYS | TECHNICAL_PROBLEM | | -60 | 30 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 22"
- And the visitor takes the departure leaving in 40 minutes
- Then the ride on "M 22" tells:
  | level | cause | stop |
- And the proposals warn:
  | lines | warning |
  | M 22 | |

### Scenario: An alert on accessibility is told only where the visitor boards or gets off, with no warning on the proposal

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 22 |
- And the service gives these traffic alerts:
  | line | effect | cause | stop | from | until |
  | M 22 | ACCESSIBILITY_ISSUE | TECHNICAL_PROBLEM | Quai | -60 | 120 |
  | M 22 | ACCESSIBILITY_ISSUE | MAINTENANCE | Square Aubépine | -60 | 120 |
  | M 22 | ACCESSIBILITY_ISSUE | CONSTRUCTION | Gare | -60 | 120 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the ride on "M 22" tells:
  | level | cause | stop |
  | accessibility | TECHNICAL_PROBLEM | Quai |
  | accessibility | CONSTRUCTION | Gare |
- And the proposals warn:
  | lines | warning |
  | M 22 | |

### Scenario: An alert without effect or of an added service is not told

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 22 |
- And the service gives these traffic alerts:
  | line | effect | cause | stop | from | until |
  | M 22 | NO_EFFECT | OTHER_CAUSE | | -60 | 120 |
  | M 22 | ADDITIONAL_SERVICE | HOLIDAY | | -60 | 120 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the ride on "M 22" tells:
  | level | cause | stop |
- And the proposals warn:
  | lines | warning |
  | M 22 | |

## Rule: A ride tells where to enter, where to board and where to leave, when the service knows, and a short transfer stays in the station unless the visitor stops on the way

### Scenario: A ride tells its best entrance, the car where to board and its best exit

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 22 |
- And the service gives these stations:
  | line | entrance | exit | car | cars |
  | M 22 | 2 | 3 · Mail des Sorbiers | 1 | 5 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the rides tell their stations:
  | line | entrance | exit | car | stays |
  | M 22 | 2 | 3 · Mail des Sorbiers | 1 of 5 | no |

### Scenario: A transfer under ten minutes of walk stays in the station

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines | transfer |
  | 1 | 22 | M 21 > M 22 | 9 |
- And the service gives these stations:
  | line | entrance | exit | car | cars |
  | M 21 | 1 | 4 | 5 | 5 |
  | M 22 | 2 | 3 · Mail des Sorbiers | 1 | 5 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the rides tell their stations:
  | line | entrance | exit | car | stays |
  | M 21 | 1 | | 5 of 5 | yes |
  | M 22 | | 3 · Mail des Sorbiers | 1 of 5 | no |

### Scenario: A stop between two rides leaves the station

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines | transfer |
  | 1 | 30 | M 21 > M 22 | 9 |
- And the service gives these stations:
  | line | entrance | exit | car | cars |
  | M 21 | 1 | 4 | 5 | 5 |
  | M 22 | 2 | 3 | 1 | 5 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to stop at "Gare" at longitude 2.3734 and latitude 48.8443
- Then the rides tell their stations:
  | line | entrance | exit | car | stays |
  | M 21 | 1 | 4 | 5 of 5 | no |
  | M 22 | 2 | 3 | 1 of 5 | no |

### Scenario: A transfer of ten minutes of walk or more leaves the station

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines | transfer |
  | 1 | 30 | M 21 > M 22 | 10 |
- And the service gives these stations:
  | line | entrance | exit | car | cars |
  | M 21 | 1 | 4 | 5 | 5 |
  | M 22 | 2 | 3 | 1 | 5 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the rides tell their stations:
  | line | entrance | exit | car | stays |
  | M 21 | 1 | 4 | 5 of 5 | no |
  | M 22 | 2 | 3 | 1 of 5 | no |

### Scenario: Two rides with no walk between them stay in the station

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 > M 22 |
- And the service gives these stations:
  | line | entrance | exit | car | cars |
  | M 21 | 1 | 4 | 5 | 5 |
  | M 22 | 2 | 3 | 1 | 5 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the rides tell their stations:
  | line | entrance | exit | car | stays |
  | M 21 | 1 | | 5 of 5 | yes |
  | M 22 | | 3 | 1 of 5 | no |

### Scenario: A ride the service tells nothing of gives no advice

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the rides tell their stations:
  | line | entrance | exit | car | stays |
  | Bus 990 | | | | no |

## Rule: Transit is of no use when walking arrives as early as its best proposal

### Scenario: Walking arrives before the best proposal

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot take:
  | minutes | metres |
  | 6 | 400 |
- And the routes by transit are:
  | leaves | minutes | lines |
  | 2 | 7 | M 21 |
  | 4 | 6 | Bus 990 |
- When the visitor asks for directions to "Café Mirabelle" at longitude 2.3534 and latitude 48.8541
- Then the route "transit" is of no use
- And the route "walk" takes 6 minutes

### Scenario: Walking that arrives at the same minute as the best proposal makes transit of no use

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot take:
  | minutes | metres |
  | 9 | 700 |
- And the routes by transit are:
  | leaves | minutes | lines |
  | 2 | 7 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the route "transit" is of no use

### Scenario: Walking that arrives one minute after the best proposal keeps the proposals

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot take:
  | minutes | metres |
  | 10 | 800 |
- And the routes by transit are:
  | leaves | minutes | lines |
  | 2 | 7 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the proposals are:
  | lines | leaves |
  | M 21 | 2 |

### Scenario: Taking a later departure of a proposal keeps the proposals

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot take:
  | minutes | metres |
  | 30 | 2400 |
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 40 | 22 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21"
- And the visitor takes the departure leaving in 40 minutes
- Then the route "transit" leaves in 40 minutes

### Scenario: A transit answer on foot only makes transit of no use

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot take:
  | minutes | metres |
  | 25 | 2000 |
- And the routes by transit are:
  | leaves | minutes | lines |
  | 0 | 25 | |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the route "transit" is of no use

### Scenario: Without a route on foot, the proposals stay

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the service finds no route by "walk"
- And the routes by transit are:
  | leaves | minutes | lines |
  | 2 | 7 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the proposals are:
  | lines | leaves |
  | M 21 | 2 |

### Scenario: To arrive on time, walking that leaves as late as the best proposal makes transit of no use

- Given it is "2026-12-07T14:00:00Z"
- And the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot take:
  | minutes | metres |
  | 10 | 800 |
- And the routes by transit are:
  | leaves | minutes | lines |
  | -10 | 8 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to arrive at "2026-12-07T15:00:00Z"
- Then the route "transit" is of no use

### Scenario: To arrive on time, walking that leaves earlier than the best proposal keeps the proposals

- Given it is "2026-12-07T14:00:00Z"
- And the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot take:
  | minutes | metres |
  | 10 | 800 |
- And the routes by transit are:
  | leaves | minutes | lines |
  | -9 | 8 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to arrive at "2026-12-07T15:00:00Z"
- Then the proposals are:
  | lines | leaves |
  | M 21 | 51 |

## Rule: Transit proposals come simplest first, and a transfer passes ahead only when it saves five minutes

### Scenario: A transfer that saves five minutes passes ahead

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 0 | 18 | M 21 > M 22 |
  | 0 | 23 | M 21 |
  | 0 | 27 | Bus 990 |
  | 0 | 25 | M 21 > Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the proposals come in this order:
  | lines |
  | M 21 > M 22 |
  | M 21 |
  | Bus 990 |
  | M 21 > Bus 990 |

### Scenario: A transfer that saves less than five minutes stays behind

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 0 | 20 | M 21 > M 22 |
  | 0 | 23 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the proposals come in this order:
  | lines |
  | M 21 |
  | M 21 > M 22 |

### Scenario: At equal simplicity the earliest arrival comes first

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 0 | 27 | Bus 990 |
  | 0 | 24 | T 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the proposals come in this order:
  | lines |
  | T 21 |
  | Bus 990 |

### Scenario: Two more transfers must save ten minutes

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 0 | 14 | M 21 > M 22 > RER F |
  | 0 | 23 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the proposals come in this order:
  | lines |
  | M 21 |
  | M 21 > M 22 > RER F |

### Scenario: Arriving at a time, the latest departure comes first

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | -30 | 28 | M 21 |
  | -25 | 23 | M 21 > M 22 |
  | -40 | 38 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to arrive at "2026-12-07T18:30Z"
- Then the proposals come in this order:
  | lines |
  | M 21 > M 22 |
  | M 21 |
  | Bus 990 |

### Scenario: A route taking the same line again is left out when there is another

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 0 | 20 | M 21 > M 22 > M 21 |
  | 0 | 25 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the proposals come in this order:
  | lines |
  | Bus 990 |

### Scenario: A route taking the same line again stays when it is alone

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 0 | 20 | M 21 > M 22 > M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the proposals come in this order:
  | lines |
  | M 21 > M 22 > M 21 |

## Rule: A transit proposal is labelled only when the label is strictly true against another

### Scenario: The earliest arrival and the simplest proposal are labelled

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 0 | 18 | M 21 > M 22 |
  | 0 | 23 | M 21 |
  | 0 | 27 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the proposals are labelled:
  | lines | label |
  | M 21 > M 22 | earliest |
  | M 21 | simplest |
  | Bus 990 | |

### Scenario: Proposals without transfer are not labelled the simplest

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 0 | 23 | M 21 |
  | 0 | 27 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the proposals are labelled:
  | lines | label |
  | M 21 | earliest |
  | Bus 990 | |

### Scenario: Proposals arriving the same minute are not labelled the earliest

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 0 | 23 | M 21 > M 22 |
  | 0 | 23 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the proposals are labelled:
  | lines | label |
  | Bus 990 | simplest |
  | M 21 > M 22 | |

### Scenario: Arriving at a time, the shortest proposal is labelled the fastest

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | -30 | 28 | M 21 |
  | -25 | 23 | M 21 > M 22 |
  | -40 | 38 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to arrive at "2026-12-07T18:30Z"
- Then the proposals are labelled:
  | lines | label |
  | M 21 > M 22 | fastest |
  | M 21 | simplest |
  | Bus 990 | |

### Scenario: A proposal alone has no label

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 0 | 23 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the proposals are labelled:
  | lines | label |
  | M 21 | |

### Scenario: The earliest proposal, also the simplest, takes one label only

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 0 | 20 | M 21 |
  | 0 | 25 | M 21 > M 22 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the proposals are labelled:
  | lines | label |
  | M 21 | earliest |
  | M 21 > M 22 | |

## Rule: The visitor chooses the transit modes, at least one, for the trip only

### Scenario: Every transit mode is chosen at first

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 3 | 25 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the transit modes chosen are "subway, rail, tram, bus"
- And the routes by transit are asked by "subway, rail, tram, bus"

### Scenario: Removing a mode asks the routes without it

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 3 | 25 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor removes the transit mode "bus"
- Then the transit modes chosen are "subway, rail, tram"
- And the routes by transit are asked by "subway, rail, tram"

### Scenario: The last mode chosen cannot be removed

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 3 | 25 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor removes the transit mode "subway"
- And the visitor removes the transit mode "rail"
- And the visitor removes the transit mode "tram"
- And the visitor removes the transit mode "bus"
- Then the transit modes chosen are "bus"

### Scenario: A mode removed can be chosen again

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 3 | 25 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor removes the transit mode "bus"
- And the visitor chooses the transit mode "bus" again
- Then the transit modes chosen are "subway, rail, tram, bus"

### Scenario: The modes stay chosen at another time

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 3 | 25 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor removes the transit mode "bus"
- And the visitor chooses to leave at "2026-12-07T18:30Z"
- Then the transit modes chosen are "subway, rail, tram"

### Scenario: Every mode is chosen again for a new trip

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 3 | 25 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor removes the transit mode "bus"
- And the visitor asks for directions to "Fromagerie Soleil" at longitude 2.37 and latitude 48.87
- Then the transit modes chosen are "subway, rail, tram, bus"

### Scenario: Another choice of modes comes back to the first proposal

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 3 | 25 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the proposal "Bus 990"
- And the visitor removes the transit mode "tram"
- Then the proposal chosen is "M 21"
## Rule: The visitor opens the detail of a transit proposal, until the trip changes

### Scenario: Opening a proposal chooses it and shows its detail

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 3 | 25 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "Bus 990"
- Then the detail of the proposal "Bus 990" is shown
- And the route "transit" takes 25 minutes

### Scenario: The proposals come back with the proposal still chosen

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 3 | 25 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "Bus 990"
- And the visitor goes back to the proposals
- Then no detail is shown
- And the proposal chosen is "Bus 990"

### Scenario: Another mode closes the detail and comes back to the first proposal

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 3 | 25 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "Bus 990"
- And the visitor chooses the "walk"
- And the visitor chooses the "transit"
- Then no detail is shown
- And the proposal chosen is "M 21"

### Scenario: Another destination closes the detail and comes back to the first proposal

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 3 | 25 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "Bus 990"
- And the visitor chooses to go to "Gare de Lyon" at longitude 2.3734 and latitude 48.8443
- Then no detail is shown
- And the proposal chosen is "M 21"

### Scenario: Another start closes the detail and comes back to the first proposal

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 3 | 25 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "Bus 990"
- And the visitor chooses to start from "Gare de Lyon" at longitude 2.3734 and latitude 48.8443
- Then no detail is shown
- And the proposal chosen is "M 21"

### Scenario: Swapping the start and the destination closes the detail and comes back to the first proposal

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 3 | 25 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "Bus 990"
- And the visitor swaps the start and the destination
- Then no detail is shown
- And the proposal chosen is "M 21"

### Scenario: Another time closes the detail

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 3 | 25 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "Bus 990"
- And the visitor chooses to leave at "2026-12-07T18:30Z"
- Then no detail is shown

### Scenario: Another choice of modes closes the detail

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 3 | 25 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "Bus 990"
- And the visitor removes the transit mode "tram"
- Then no detail is shown

## Rule: The visitor takes another departure of the proposal opened

### Scenario: Another departure moves the whole route

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 4 | 21 | M 21 |
  | 7 | 22 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21"
- And the visitor takes the departure leaving in 4 minutes
- Then the route "transit" takes 21 minutes
- And the route "transit" leaves in 4 minutes
- And the detail of the proposal "M 21" is shown

### Scenario: The proposal shows the departure taken

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 4 | 21 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21"
- And the visitor takes the departure leaving in 4 minutes
- And the visitor goes back to the proposals
- Then no detail is shown
- And the proposal "M 21" leaves in 4 minutes

### Scenario: Another proposal comes back to its first departure

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 4 | 21 | M 21 |
  | 3 | 25 | Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21"
- And the visitor takes the departure leaving in 4 minutes
- And the visitor goes back to the proposals
- And the visitor opens the proposal "Bus 990"
- And the visitor goes back to the proposals
- And the visitor opens the proposal "M 21"
- Then the route "transit" leaves in 1 minute

### Scenario: Another time comes back to the first departure

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 4 | 21 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21"
- And the visitor takes the departure leaving in 4 minutes
- And the visitor chooses to leave at "2026-12-07T14:00Z"
- Then the route "transit" leaves in 1 minute

## Rule: The visitor frames a step of the proposal opened, until the detail changes

### Scenario: A step of the proposal opened is framed

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 > Bus 990 |
  | 4 | 21 | M 21 > Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21 > Bus 990"
- And the visitor frames the ride on "Bus 990"
- Then the ride on "Bus 990" is framed

### Scenario: The walk to the first line is a step

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 > Bus 990 |
  | 4 | 21 | M 21 > Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21 > Bus 990"
- And the visitor frames the walk to the first line
- Then the walk to the first line is framed

### Scenario: The visitor comes back to the whole trip

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 > Bus 990 |
  | 4 | 21 | M 21 > Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21 > Bus 990"
- And the visitor frames the ride on "M 21"
- And the visitor frames the whole trip
- Then no step is framed

### Scenario: No step is framed outside the detail

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 > Bus 990 |
  | 4 | 21 | M 21 > Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor frames the ride on "M 21"
- Then no step is framed

### Scenario: Going back to the proposals frames the whole trip again

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 > Bus 990 |
  | 4 | 21 | M 21 > Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21 > Bus 990"
- And the visitor frames the ride on "M 21"
- And the visitor goes back to the proposals
- And the visitor opens the proposal "M 21 > Bus 990"
- Then no step is framed

### Scenario: Another departure frames the whole trip again

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 > Bus 990 |
  | 4 | 21 | M 21 > Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21 > Bus 990"
- And the visitor frames the ride on "M 21"
- And the visitor takes the departure leaving in 4 minutes
- Then no step is framed

### Scenario: Another mode frames the whole trip again

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 > Bus 990 |
  | 4 | 21 | M 21 > Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21 > Bus 990"
- And the visitor frames the ride on "M 21"
- And the visitor chooses the "walk"
- And the visitor chooses the "transit"
- Then no step is framed

### Scenario: A step beyond the trip frames nothing

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 > Bus 990 |
  | 4 | 21 | M 21 > Bus 990 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21 > Bus 990"
- And the visitor frames the step after the arrival
- Then no step is framed

## Rule: The directions open on the suggested mode

### Scenario: The visitor asks for directions by the suggested mode

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the visitor last chose the "bike"
- And the mode suggested is the "transit"
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the route shown is "transit"

### Scenario: A suggestion leaves the mode chosen last

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the visitor last chose the "bike"
- And the mode suggested is the "walk"
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor closes the directions
- And the visitor asks for directions to "Gare de Lyon" at longitude 2.3734 and latitude 48.8443
- Then the route shown is "bike"

### Scenario: The visitor chooses another mode than the suggested one

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the mode suggested is the "walk"
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "car"
- Then the route shown is "car"

### Scenario: The mode chosen after a suggestion is kept

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the mode suggested is the "walk"
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "car"
- And the visitor closes the directions
- And the visitor asks for directions to "Gare de Lyon" at longitude 2.3734 and latitude 48.8443
- Then the route shown is "car"

## Rule: The fastest route is chosen, the others are compared with it

### Scenario: The fastest route is chosen first

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot take:
  | minutes | metres |
  | 21 | 1700 |
  | 18 | 1500 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the route "walk" takes 18 minutes
- And the route chosen is the fastest
- And the other routes are:
  | minutes | compared |
  | 21 | 3 minutes more |

### Scenario: A single route is not called the fastest

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot take:
  | minutes | metres |
  | 18 | 1500 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the route chosen is not called the fastest
- And there is no other route

### Scenario: Two other routes at most

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot take:
  | minutes | metres |
  | 18 | 1500 |
  | 19 | 1550 |
  | 20 | 1600 |
  | 21 | 1700 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the other routes are:
  | minutes | compared |
  | 19 | 1 minute more |
  | 20 | 2 minutes more |

### Scenario: A route as long in minutes but longer in metres

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot take:
  | minutes | metres |
  | 18 | 1500 |
  | 18.4 | 1800 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the other routes are:
  | minutes | compared |
  | 18 | the same time and 300 metres more |

### Scenario: A route as long in minutes and not longer in metres

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot take:
  | minutes | metres |
  | 18 | 1500 |
  | 17.8 | 1500 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the route chosen is the fastest
- And the other routes are:
  | minutes | compared |
  | 18 | the same time |

## Rule: The visitor chooses another route

### Scenario: The visitor chooses a slower route

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot take:
  | minutes | metres |
  | 18 | 1500 |
  | 21 | 1700 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the other route of 21 minutes
- Then the route "walk" takes 21 minutes
- And the route chosen is not called the fastest
- And the other routes are:
  | minutes | compared |
  | 18 | 3 minutes less |

### Scenario: Another mode comes back to the fastest route

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot take:
  | minutes | metres |
  | 18 | 1500 |
  | 21 | 1700 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the other route of 21 minutes
- And the visitor chooses the "bike"
- And the visitor chooses the "walk"
- Then the route "walk" takes 18 minutes

### Scenario: Another destination comes back to the fastest route

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot take:
  | minutes | metres |
  | 18 | 1500 |
  | 21 | 1700 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the other route of 21 minutes
- And the visitor chooses to go to "Gare de Lyon" at longitude 2.3734 and latitude 48.8443
- Then the route "walk" takes 18 minutes

### Scenario: Swapping the start and the destination comes back to the fastest route

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot take:
  | minutes | metres |
  | 18 | 1500 |
  | 21 | 1700 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the other route of 21 minutes
- And the visitor swaps the start and the destination
- Then the route "walk" takes 18 minutes

## Rule: The visitor chooses when to leave or to arrive

### Scenario: The routes leave now

- Given it is "2026-12-07T14:00Z"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the route "walk" leaves at "2026-12-07T14:00Z"

### Scenario: The visitor leaves later

- Given it is "2026-12-07T14:00Z"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes take:
  | mode | minutes |
  | walk | 18 |
  | bike | 9 |
  | transit | 14 |
  | car | 11 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to leave at "2026-12-07T17:30Z"
- Then the route "walk" leaves at "2026-12-07T17:30Z"
- And the route "walk" arrives at "2026-12-07T17:48Z"
- And the route "car" arrives at "2026-12-07T17:41Z"

### Scenario: The visitor chooses when to arrive

- Given it is "2026-12-07T14:00Z"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes take:
  | mode | minutes |
  | walk | 18 |
  | bike | 9 |
  | transit | 14 |
  | car | 11 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to arrive at "2026-12-08T07:05Z"
- Then the route "walk" leaves at "2026-12-08T06:47Z"
- And the route "walk" arrives at "2026-12-08T07:05Z"
- And the route "bike" leaves at "2026-12-08T06:56Z"

### Scenario: A time already past means now

- Given it is "2026-12-07T14:00Z"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to leave at "2026-12-07T13:00Z"
- Then the route "walk" leaves at "2026-12-07T14:00Z"
- And the trip leaves now

### Scenario: The visitor goes back to now

- Given it is "2026-12-07T14:00Z"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to leave at "2026-12-07T17:30Z"
- And the visitor chooses to leave now
- Then the route "walk" leaves at "2026-12-07T14:00Z"
- And the trip leaves now

### Scenario: Another destination keeps the time

- Given it is "2026-12-07T14:00Z"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to arrive at "2026-12-08T07:05Z"
- And the visitor chooses to go to "Gare de Lyon" at longitude 2.3734 and latitude 48.8443
- Then the route "walk" arrives at "2026-12-08T07:05Z"

### Scenario: Swapping the start and the destination keeps the time

- Given it is "2026-12-07T14:00Z"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to leave at "2026-12-07T17:30Z"
- And the visitor swaps the start and the destination
- Then the route "walk" leaves at "2026-12-07T17:30Z"

### Scenario: A new trip leaves now

- Given it is "2026-12-07T14:00Z"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to leave at "2026-12-07T17:30Z"
- And the visitor closes the directions
- And the visitor asks for directions to "Gare de Lyon" at longitude 2.3734 and latitude 48.8443
- Then the route "walk" leaves at "2026-12-07T14:00Z"

## Rule: The visitor stops on the way

### Scenario: The route goes through the stop

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to stop at "Gare de Lyon" at longitude 2.3734 and latitude 48.8443
- Then the route starts at longitude 2.3499 and latitude 48.853
- And the route stops at longitude 2.3734 and latitude 48.8443
- And the route ends at longitude 2.36 and latitude 48.86
- And the stop is "Gare de Lyon"

### Scenario: A route with a stop has no other route

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot take:
  | minutes | metres |
  | 18 | 1500 |
  | 21 | 1700 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to stop at "Gare de Lyon" at longitude 2.3734 and latitude 48.8443
- Then there is no other route
- And the route chosen is not called the fastest

### Scenario: The visitor removes the stop

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to stop at "Gare de Lyon" at longitude 2.3734 and latitude 48.8443
- And the visitor removes the stop
- Then the trip has no stop
- And the route goes straight to longitude 2.36 and latitude 48.86

### Scenario: Swapping the start and the destination keeps the stop in the middle

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to stop at "Gare de Lyon" at longitude 2.3734 and latitude 48.8443
- And the visitor swaps the start and the destination
- Then the route starts at longitude 2.36 and latitude 48.86
- And the route stops at longitude 2.3734 and latitude 48.8443
- And the route ends at longitude 2.3499 and latitude 48.853

### Scenario: Another mode keeps the stop

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to stop at "Gare de Lyon" at longitude 2.3734 and latitude 48.8443
- And the visitor chooses the "bike"
- Then the stop is "Gare de Lyon"

### Scenario: A new trip has no stop

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to stop at "Gare de Lyon" at longitude 2.3734 and latitude 48.8443
- And the visitor asks for directions to "Gare de Lyon" at longitude 2.3734 and latitude 48.8443
- Then the trip has no stop

### Scenario: A stop at the position of the visitor is computed as it is

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to stop at their position
- Then the route stops at longitude 2.3499 and latitude 48.853
- And the stop is "the position of the visitor"

### Scenario: A stop takes its address once it arrives

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to stop at "Point sélectionné" at longitude 2.37 and latitude 48.84
- And the spot at longitude 2.37 and latitude 48.84 is named "12 Rue de Tolbiac"
- Then the stop is "12 Rue de Tolbiac"

## Rule: A large place is reached by its entrance nearest to where the visitor comes from

### Scenario: The destination is reached by its entrance nearest to the start

- Given the visitor stands at longitude 2.36 and latitude 48.85
- And the place "Square Léa Martin" has these entrances:
  | longitude | latitude |
  | 2.36 | 48.8608 |
  | 2.36 | 48.8592 |
  | 2.3612 | 48.86 |
  | 2.3588 | 48.86 |
- When the visitor asks for directions to "Square Léa Martin" at longitude 2.36 and latitude 48.86
- Then the route ends at longitude 2.36 and latitude 48.8592
- And the destination is reached by its "south" entrance

### Scenario: Coming from the east reaches the east entrance

- Given the visitor stands at longitude 2.375 and latitude 48.8601
- And the place "Square Léa Martin" has these entrances:
  | longitude | latitude |
  | 2.36 | 48.8608 |
  | 2.36 | 48.8592 |
  | 2.3612 | 48.86 |
  | 2.3588 | 48.86 |
- When the visitor asks for directions to "Square Léa Martin" at longitude 2.36 and latitude 48.86
- Then the route ends at longitude 2.3612 and latitude 48.86
- And the destination is reached by its "east" entrance

### Scenario: Another start chooses the entrance again

- Given the visitor stands at longitude 2.36 and latitude 48.85
- And the place "Square Léa Martin" has these entrances:
  | longitude | latitude |
  | 2.36 | 48.8608 |
  | 2.36 | 48.8592 |
  | 2.3612 | 48.86 |
  | 2.3588 | 48.86 |
- When the visitor asks for directions to "Square Léa Martin" at longitude 2.36 and latitude 48.86
- And the visitor chooses to start from "Gare de l'Est" at longitude 2.36 and latitude 48.87
- Then the destination is reached by its "north" entrance

### Scenario: With a stop, the destination is reached by its entrance nearest to the stop

- Given the visitor stands at longitude 2.36 and latitude 48.85
- And the place "Square Léa Martin" has these entrances:
  | longitude | latitude |
  | 2.36 | 48.8608 |
  | 2.36 | 48.8592 |
  | 2.3612 | 48.86 |
  | 2.3588 | 48.86 |
- When the visitor asks for directions to "Square Léa Martin" at longitude 2.36 and latitude 48.86
- And the visitor chooses to stop at "Musée Orange" at longitude 2.345 and latitude 48.8601
- Then the destination is reached by its "west" entrance

### Scenario: A large place chosen as the stop is reached by its entrance nearest to the start

- Given the visitor stands at longitude 2.36 and latitude 48.85
- And the place "Square Léa Martin" has these entrances:
  | longitude | latitude |
  | 2.36 | 48.8608 |
  | 2.36 | 48.8592 |
  | 2.3612 | 48.86 |
  | 2.3588 | 48.86 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.375 and latitude 48.8601
- And the visitor chooses to stop at "Square Léa Martin" at longitude 2.36 and latitude 48.86
- Then the stop is reached by its "south" entrance

### Scenario: A large place at the start is left by its entrance nearest to the destination

- Given the visitor stands at longitude 2.36 and latitude 48.85
- And the place "Square Léa Martin" has these entrances:
  | longitude | latitude |
  | 2.36 | 48.8608 |
  | 2.36 | 48.8592 |
  | 2.3612 | 48.86 |
  | 2.3588 | 48.86 |
- When the visitor asks for directions to "Square Léa Martin" at longitude 2.36 and latitude 48.86
- And the visitor swaps the start and the destination
- Then the route starts at longitude 2.36 and latitude 48.8592
- And the start is left by its "south" entrance

### Scenario: A place without known entrance is reached at its point

- Given the visitor stands at longitude 2.36 and latitude 48.85
- When the visitor asks for directions to "Square Léa Martin" at longitude 2.36 and latitude 48.86
- Then the route ends at longitude 2.36 and latitude 48.86
- And the destination is reached by no entrance

### Scenario: The address holds the entrance chosen

- Given the visitor stands at longitude 2.36 and latitude 48.85
- And the place "Square Léa Martin" has these entrances:
  | longitude | latitude |
  | 2.36 | 48.8608 |
  | 2.36 | 48.8592 |
  | 2.3612 | 48.86 |
  | 2.3588 | 48.86 |
- When the visitor asks for directions to "Square Léa Martin" at longitude 2.36 and latitude 48.86
- Then the address of the page holds "to=48.8592,2.36,Square+Léa+Martin&toEntrance=south"

### Scenario: Opening the address again keeps the entrance chosen

- Given the visitor stands at longitude 2.375 and latitude 48.8601
- And the page was opened at the address "from=position&to=48.8592,2.36,Square Léa Martin&toEntrance=south"
- When the visitor opens the page
- Then the route ends at longitude 2.36 and latitude 48.8592
- And the destination is reached by its "south" entrance

## Rule: The page address holds the trip, never the position of the visitor

### Scenario: The address names the position of the visitor as a word

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the address of the page holds "from=position"
- And the address of the page does not hold "2.3499"

### Scenario: Opening the address again gives the same trip

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the page was opened at the address "to=48.86,2.36,Boulangerie Lune&from=position"
- When the visitor opens the page
- Then the route starts at longitude 2.3499 and latitude 48.853
- And the route ends at longitude 2.36 and latitude 48.86

### Scenario: Closing the directions takes the trip out of the address

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor closes the directions
- Then the address of the page holds no trip

### Scenario: The address holds the time chosen

- Given it is "2026-12-07T14:00Z"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to arrive at "2026-12-08T07:05Z"
- Then the address of the page holds "arrive=2026-12-08T07:05Z"

### Scenario: Opening the address again keeps the time

- Given it is "2026-12-07T14:00Z"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the page was opened at the address "to=48.86,2.36,Boulangerie Lune&from=position&leave=2026-12-07T17:30Z"
- When the visitor opens the page
- Then the route "walk" leaves at "2026-12-07T17:30Z"

### Scenario: Opening an address whose time is past leaves now

- Given it is "2026-12-07T14:00Z"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the page was opened at the address "to=48.86,2.36,Boulangerie Lune&from=position&leave=2026-12-07T13:00Z"
- When the visitor opens the page
- Then the route "walk" leaves at "2026-12-07T14:00Z"
- And the address of the page does not hold "leave"

### Scenario: The address holds the stop

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to stop at "Gare de Lyon" at longitude 2.3734 and latitude 48.8443
- Then the address of the page holds "via=48.8443,2.3734,Gare"

### Scenario: Opening the address again keeps the stop

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the page was opened at the address "from=position&via=48.8443,2.3734,Gare de Lyon&to=48.86,2.36,Boulangerie Lune"
- When the visitor opens the page
- Then the route stops at longitude 2.3734 and latitude 48.8443
- And the stop is "Gare de Lyon"

## Rule: The visitor is guided along the route chosen, on foot, by bike, by car or by transit, leaving now

### Scenario: The visitor can start the guidance of a route on foot

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the visitor can start the guidance

### Scenario: The guidance follows the route chosen

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot take:
  | minutes | metres |
  | 18 | 1500 |
  | 21 | 1700 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the other route of 21 minutes
- And the visitor starts the guidance
- Then the visitor is guided along a route of 21 minutes

### Scenario: The guidance arrives at the time it starts, plus the time of the route

- Given it is "2026-12-07T14:00Z"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes take:
  | mode | minutes |
  | walk | 18 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And it is "2026-12-07T14:05Z"
- And the visitor starts the guidance
- Then the guidance arrives at "2026-12-07T14:23Z"

### Scenario: The visitor can start the guidance of a route by bike

- Given the visitor last chose the "bike"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the visitor can start the guidance

### Scenario: The visitor can start the guidance of a route by car

- Given the visitor last chose the "car"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the visitor can start the guidance

### Scenario: The visitor's own bike that replaces a Vélib' can be guided

- Given the visitor last chose the "bike"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the service finds no Vélib' of use on the trip
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "shared" bike
- Then the visitor can start the guidance

### Scenario: A route that leaves later cannot be guided

- Given it is "2026-12-07T14:00Z"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to leave at "2026-12-07T18:30Z"
- Then the visitor cannot start the guidance

### Scenario: A route that must arrive at a time cannot be guided

- Given it is "2026-12-07T14:00Z"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to arrive at "2026-12-07T18:30Z"
- Then the visitor cannot start the guidance

### Scenario: Leaving now again lets the visitor start the guidance

- Given it is "2026-12-07T14:00Z"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to leave at "2026-12-07T18:30Z"
- And the visitor chooses to leave now
- Then the visitor can start the guidance

### Scenario: A route to the position of the visitor cannot be guided

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor swaps the start and the destination
- Then the visitor cannot start the guidance

### Scenario: A mode without route cannot be guided

- Given the visitor last chose the "car"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the service finds no route by "car"
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the visitor cannot start the guidance

### Scenario: Finishing the guidance leaves the route chosen as it was

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot take:
  | minutes | metres |
  | 18 | 1500 |
  | 21 | 1700 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the other route of 21 minutes
- And the visitor starts the guidance
- And the visitor finishes the guidance
- Then the visitor is not guided
- And the route "walk" takes 21 minutes

### Scenario: Opening the address again does not guide

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the page was opened at the address "from=position&to=48.86,2.36,Boulangerie Lune"
- When the visitor opens the page
- And the visitor starts the guidance
- And the visitor opens the page
- Then the visitor is not guided

## Rule: A transit route is guided leg by leg once its proposal is opened, at the times the service gives

### Scenario: A transit route cannot be guided before its proposal is opened

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- Then the visitor cannot start the guidance

### Scenario: The visitor can start the guidance of a route by transit

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21"
- Then the visitor can start the guidance

### Scenario: The guidance walks to the line, boards it, gets off it and arrives

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21"
- And the visitor starts the guidance
- Then the guidance goes through "walk, board, alight, arrival"

### Scenario: A short transfer stays in the station

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines | transfer |
  | 1 | 22 | M 21 > RER B | 4 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21 > RER B"
- And the visitor starts the guidance
- Then the guidance goes through "walk, board, alight, stay, board, alight, arrival"

### Scenario: A longer transfer walks to the next line

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines | transfer |
  | 1 | 22 | M 21 > RER B | 12 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21 > RER B"
- And the visitor starts the guidance
- Then the guidance goes through "walk, board, alight, walk, board, alight, arrival"

### Scenario: The guidance by transit arrives when the service says

- Given it is "2026-12-07T14:00Z"
- And the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 3 | 22 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21"
- And it is "2026-12-07T14:02Z"
- And the visitor starts the guidance
- Then the guidance arrives at "2026-12-07T14:25Z"

### Scenario: Another departure of the proposal can be guided

- Given it is "2026-12-07T14:00Z"
- And the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
  | 40 | 22 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21"
- And the visitor takes the departure leaving in 40 minutes
- And the visitor starts the guidance
- Then the guidance arrives at "2026-12-07T15:02Z"

### Scenario: A departure gone cannot be guided

- Given it is "2026-12-07T14:00Z"
- And the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 3 | 22 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21"
- And it is "2026-12-07T14:05Z"
- And the visitor starts the guidance
- Then the departure is gone

### Scenario: Leaving now again after a departure gone lets the visitor start the guidance

- Given it is "2026-12-07T14:00Z"
- And the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 3 | 22 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21"
- And it is "2026-12-07T14:05Z"
- And the visitor starts the guidance
- And the visitor chooses to leave now
- And the visitor opens the proposal "M 21"
- And the visitor starts the guidance
- Then the guidance arrives at "2026-12-07T14:30Z"

## Rule: A Vélib' route is guided from station to station, without promising a bike or a dock

### Scenario: The visitor can start the guidance of a Vélib' route

- Given the visitor last chose the "bike"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "shared" bike
- Then the visitor can start the guidance

### Scenario: The guidance walks to the station, rides the Vélib', drops it and walks on

- Given the visitor last chose the "bike"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "shared" bike
- And the visitor starts the guidance
- Then the guidance goes through "walk, take, left, drop, walk, arrival"

### Scenario: The guidance of a Vélib' route arrives at the time of the start plus its length

- Given it is "2026-12-07T14:00Z"
- And the visitor last chose the "bike"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "shared" bike
- And it is "2026-12-07T14:04Z"
- And the visitor starts the guidance
- Then the guidance arrives at "2026-12-07T14:14Z"

## Rule: The visitor passes the steps of the guidance by hand, never by their position

### Scenario: The guidance starts at the first turn

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot turn:
  | turn | metres |
  | depart | 350 |
  | left | 1240 |
  | right | 20 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor starts the guidance
- Then the guidance is at the manoeuvre "left"

### Scenario: The visitor passes to the next step

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot turn:
  | turn | metres |
  | depart | 350 |
  | left | 1240 |
  | right | 20 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor starts the guidance
- And the visitor passes to the next step
- Then the guidance is at the manoeuvre "right"

### Scenario: The visitor goes back to the previous step

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot turn:
  | turn | metres |
  | depart | 350 |
  | left | 1240 |
  | right | 20 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor starts the guidance
- And the visitor passes to the next step
- And the visitor passes to the next step
- And the visitor goes back to the previous step
- Then the guidance is at the manoeuvre "right"

### Scenario: The visitor cannot go back before the first step

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot turn:
  | turn | metres |
  | depart | 350 |
  | left | 1240 |
  | right | 20 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor starts the guidance
- And the visitor goes back to the previous step
- Then the guidance is at the manoeuvre "left"

### Scenario: The stop is a step of its own

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot turn:
  | turn | metres |
  | depart | 350 |
  | left | 1240 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to stop at "Café des Arts" at longitude 2.355 and latitude 48.857
- And the visitor starts the guidance
- And the visitor passes to the next step
- Then the guidance is at the manoeuvre "stop"

### Scenario: Starting the guidance again begins at the first step

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot turn:
  | turn | metres |
  | depart | 350 |
  | left | 1240 |
  | right | 20 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor starts the guidance
- And the visitor passes to the next step
- And the visitor finishes the guidance
- And the visitor starts the guidance
- Then the guidance is at the manoeuvre "left"

## Rule: The visitor confirms the arrival, never the guidance on its own

### Scenario: The visitor has not arrived at the last step

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot turn:
  | turn | metres |
  | depart | 350 |
  | left | 1240 |
  | right | 20 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor starts the guidance
- And the visitor passes to the next step
- And the visitor passes to the next step
- Then the guidance is at the manoeuvre "arrival"
- And the visitor has not arrived

### Scenario: The visitor confirms the arrival at the last step

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot turn:
  | turn | metres |
  | depart | 350 |
  | left | 1240 |
  | right | 20 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor starts the guidance
- And the visitor passes to the next step
- And the visitor passes to the next step
- And the visitor confirms the arrival
- Then the visitor has arrived

### Scenario: Going back after the arrival undoes it

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot turn:
  | turn | metres |
  | depart | 350 |
  | left | 1240 |
  | right | 20 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor starts the guidance
- And the visitor passes to the next step
- And the visitor passes to the next step
- And the visitor confirms the arrival
- And the visitor goes back to the previous step
- Then the visitor has not arrived

### Scenario: The visitor cannot pass beyond the arrival

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot turn:
  | turn | metres |
  | depart | 350 |
  | left | 1240 |
  | right | 20 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor starts the guidance
- And the visitor passes to the next step
- And the visitor passes to the next step
- And the visitor confirms the arrival
- And the visitor confirms the arrival
- And the visitor goes back to the previous step
- Then the guidance is at the manoeuvre "arrival"

### Scenario: Passing the stop leads to the last step, not to the arrival

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot turn:
  | turn | metres |
  | depart | 350 |
  | left | 1240 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to stop at "Café des Arts" at longitude 2.355 and latitude 48.857
- And the visitor starts the guidance
- And the visitor passes to the next step
- And the visitor passes to the next step
- Then the guidance is at the manoeuvre "arrival"
- And the visitor has not arrived

## Rule: The visitor simulates leaving the route and asks for a new one, never the guidance on its own

### Scenario: Leaving the route puts the visitor 60 metres to its right

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.3499 and latitude 48.863
- And the visitor starts the guidance
- And the visitor simulates leaving the route
- Then the visitor stands 60 metres east of the route

### Scenario: Leaving the route asks for no new route by itself

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.3499 and latitude 48.863
- And the visitor starts the guidance
- And the visitor simulates leaving the route
- Then the route "walk" was asked 1 time

### Scenario: The visitor cannot leave the route twice

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.3499 and latitude 48.863
- And the visitor starts the guidance
- And the visitor simulates leaving the route
- Then the visitor cannot leave the route here

### Scenario: The new route leaves from where the visitor stands, by the same mode

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot take:
  | minutes | metres |
  | 14 | 1100 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.3499 and latitude 48.863
- And the visitor starts the guidance
- And the visitor simulates leaving the route
- And the visitor asks for a new route
- Then the route "walk" was asked 2 times
- And the new route leaves 60 metres east of the start

### Scenario: The new route starts the guidance again at its first step

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot turn:
  | turn | metres |
  | depart | 350 |
  | left | 1240 |
  | right | 20 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor starts the guidance
- And the visitor passes to the next step
- And the visitor simulates leaving the route
- And the visitor asks for a new route
- Then the guidance is at the manoeuvre "left"
- And the visitor is back on the route

### Scenario: The new route arrives at the time it was asked plus its length

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot take:
  | minutes | metres |
  | 14 | 1100 |
- And it is "2026-12-07T14:00:00Z"
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.3499 and latitude 48.863
- And the visitor starts the guidance
- And the visitor simulates leaving the route
- And it is "2026-12-07T14:05:00Z"
- And the visitor asks for a new route
- Then the guidance arrives at "2026-12-07T14:19:00Z"

### Scenario: The new route goes through the stop not yet reached

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to stop at "Café des Arts" at longitude 2.355 and latitude 48.857
- And the visitor starts the guidance
- And the visitor simulates leaving the route
- And the visitor asks for a new route
- Then the last route asked goes through the stop

### Scenario: The new route no longer goes through the stop passed

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses to stop at "Café des Arts" at longitude 2.355 and latitude 48.857
- And the visitor starts the guidance
- And the visitor passes to the next step
- And the visitor simulates leaving the route
- And the visitor asks for a new route
- Then the last route asked goes through no stop

### Scenario: Passing a step puts the visitor back on the route

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.3499 and latitude 48.863
- And the visitor starts the guidance
- And the visitor simulates leaving the route
- And the visitor goes back to the previous step
- Then the visitor is back on the route

### Scenario: The guidance stays on its route when the service does not answer

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot take:
  | minutes | metres |
  | 14 | 1100 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.3499 and latitude 48.863
- And the visitor starts the guidance
- And the visitor simulates leaving the route
- And the service does not answer by "walk"
- And the visitor asks for a new route
- Then the new route did not come, the service did not answer
- And the visitor is guided along a route of 14 minutes

### Scenario: The guidance stays on its route when the service finds none

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.3499 and latitude 48.863
- And the visitor starts the guidance
- And the visitor simulates leaving the route
- And the service finds no route by "walk"
- And the visitor asks for a new route
- Then the new route did not come, the service found none

### Scenario: The visitor asks again once the service answers

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.3499 and latitude 48.863
- And the visitor starts the guidance
- And the visitor simulates leaving the route
- And the service does not answer by "walk"
- And the visitor asks for a new route
- And the service answers by "walk" again
- And the visitor asks for a new route
- Then the new route leaves 60 metres east of the start

### Scenario: The new route belongs to the guidance only

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes on foot take:
  | minutes | metres |
  | 14 | 1100 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.3499 and latitude 48.863
- And the visitor starts the guidance
- And the visitor simulates leaving the route
- And the routes on foot take:
  | minutes | metres |
  | 9 | 700 |
- And the visitor asks for a new route
- And the visitor finishes the guidance
- Then the route "walk" takes 14 minutes

### Scenario: The visitor cannot leave the route once arrived

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.3499 and latitude 48.863
- And the visitor starts the guidance
- And the visitor confirms the arrival
- And the visitor simulates leaving the route
- Then the visitor cannot leave the route here
- And the visitor is back on the route

## Rule: The visitor leaves the route only on foot or by bike, never on board nor at a station

### Scenario: The visitor can leave the route on the way to the line

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21"
- And the visitor starts the guidance
- Then the visitor can leave the route here

### Scenario: Leaving on the way to the line puts the visitor off the route

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21"
- And the visitor starts the guidance
- And the visitor simulates leaving the route
- Then the visitor is off the route

### Scenario: The visitor cannot leave the route where they board the line

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21"
- And the visitor starts the guidance
- And the visitor passes to the next step
- And the visitor simulates leaving the route
- Then the visitor cannot leave the route here
- And the visitor is back on the route

### Scenario: The visitor cannot leave the route on board

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21"
- And the visitor starts the guidance
- And the visitor passes to step 3
- And the visitor simulates leaving the route
- Then the visitor cannot leave the route here
- And the visitor is back on the route

### Scenario: The visitor cannot leave the route while staying in the station

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines | transfer |
  | 1 | 22 | M 21 > RER B | 4 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21 > RER B"
- And the visitor starts the guidance
- And the visitor passes to step 4
- And the visitor simulates leaving the route
- Then the visitor cannot leave the route here
- And the visitor is back on the route

### Scenario: The visitor cannot leave the route where they take the Vélib'

- Given the visitor last chose the "bike"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "shared" bike
- And the visitor starts the guidance
- And the visitor passes to the next step
- And the visitor simulates leaving the route
- Then the visitor cannot leave the route here
- And the visitor is back on the route

### Scenario: The visitor cannot leave the route where they drop the Vélib'

- Given the visitor last chose the "bike"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "shared" bike
- And the visitor starts the guidance
- And the visitor passes to step 4
- And the visitor simulates leaving the route
- Then the visitor cannot leave the route here
- And the visitor is back on the route

## Rule: The new route of a transit route goes by transit from where the visitor stands, leaving now

### Scenario: The new route goes by the same kinds of lines

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21"
- And the visitor starts the guidance
- And the visitor simulates leaving the route
- And the visitor asks for a new route
- Then the route "transit" was asked 2 times
- And the last route asked goes by the same kinds of lines as the first

### Scenario: The new route by transit arrives when the service says

- Given it is "2026-12-07T14:00Z"
- And the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21"
- And the visitor starts the guidance
- And the visitor simulates leaving the route
- And it is "2026-12-07T14:05Z"
- And the routes by transit are:
  | leaves | minutes | lines |
  | 2 | 20 | RER B |
- And the visitor asks for a new route
- Then the guidance arrives at "2026-12-07T14:27Z"

### Scenario: No line is of use from where the visitor stands

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21"
- And the visitor starts the guidance
- And the visitor simulates leaving the route
- And the routes by transit are:
  | leaves | minutes | lines |
  | 0 | 15 | |
- And the visitor asks for a new route
- Then the new route did not come, no line is of use
- And the guidance goes through "walk, board, alight, arrival"

### Scenario: The visitor walks when no line is of use

- Given the visitor last chose the "transit"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by transit are:
  | leaves | minutes | lines |
  | 1 | 22 | M 21 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor opens the proposal "M 21"
- And the visitor starts the guidance
- And the visitor simulates leaving the route
- And the routes by transit are:
  | leaves | minutes | lines |
  | 0 | 15 | |
- And the visitor asks for a new route
- And the visitor walks instead
- Then the visitor is guided along a route of 15 minutes
- And the visitor is back on the route

## Rule: The new route of a Vélib' route keeps the Vélib' until it is dropped, then walks

### Scenario: Before the station, the new route takes a Vélib'

- Given the visitor last chose the "bike"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "shared" bike
- And the visitor starts the guidance
- And the visitor simulates leaving the route
- And the visitor asks for a new route
- Then the last route asked takes a Vélib'
- And the guidance goes through "walk, take, left, drop, walk, arrival"

### Scenario: On the Vélib', the new route rides it to the station where it is dropped

- Given the visitor last chose the "bike"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "shared" bike
- And the visitor starts the guidance
- And the visitor passes to step 3
- And the visitor simulates leaving the route
- And the visitor asks for a new route
- Then the last route asked takes no Vélib'
- And the guidance goes through "take, drop, walk, arrival"
- And the guidance is at the manoeuvre "drop"

### Scenario: On the Vélib', the new route arrives after the ride and the walk left

- Given it is "2026-12-07T14:00Z"
- And the visitor last chose the "bike"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the routes by bike take:
  | minutes | metres |
  | 6 | 1500 |
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "shared" bike
- And the visitor starts the guidance
- And the visitor passes to step 3
- And the visitor simulates leaving the route
- And it is "2026-12-07T14:05Z"
- And the visitor asks for a new route
- Then the guidance arrives at "2026-12-07T14:13Z"

### Scenario: After the drop, the new route walks

- Given the visitor last chose the "bike"
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks for directions to "Boulangerie Lune" at longitude 2.36 and latitude 48.86
- And the visitor chooses the "shared" bike
- And the visitor starts the guidance
- And the visitor passes to step 5
- And the visitor simulates leaving the route
- And the visitor asks for a new route
- Then the route "walk" was asked 2 times
