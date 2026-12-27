# Feature: Inspect a point

> The visitor clicks a spot of the map, long-presses it on a touch screen, or
> presses Enter on the map to inspect its centre. A marker shows the spot and a
> card gives its address, or says there is none nearby. An address or a street
> chosen in the search opens the same card, with the address already known.

## Rule: The visitor learns the address of the spot

### Background:

- Given these addresses on the map
  | number | street         | postcode | city  | longitude | latitude |
  | ------ | -------------- | -------- | ----- | --------- | -------- |
  | 12     | Rue de Tolbiac | 75013    | Paris | 2.3600    | 48.8300  |
  |        | Rue de Rivoli  | 75001    | Paris | 2.3380    | 48.8605  |
  | 97     | Rue de Paris   | 75019    | Paris | 2.4400    | 48.9000  |

### Scenario: The visitor inspects a spot by the Louvre

- When the visitor inspects the spot at longitude 2.3377 and latitude 48.8606
- Then the visitor reads the address "Rue de Rivoli" in "75001"

### Scenario: The visitor inspects a spot far from any address

- When the visitor inspects the spot at longitude 2.6 and latitude 48.95
- Then the visitor is told that there is no address at longitude 2.6 and latitude 48.95

## Rule: The visitor knows how the inspection goes

### Scenario: The addresses have not arrived yet

- Given the addresses on the map are on their way
- When the visitor inspects the spot at longitude 2.3377 and latitude 48.8606
- Then the visitor is told that the address is being looked for

### Scenario: The addresses cannot be loaded

- Given the addresses on the map cannot be loaded
- When the visitor inspects the spot at longitude 2.3377 and latitude 48.8606
- Then the visitor is told that the address is unavailable

## Rule: The visitor reads the address chosen in the search, without waiting for the addresses on the map

### Background:

- Given the addresses on the map are on their way

### Scenario: The visitor chooses an address

- When the visitor chooses "57 Rue de Rennes" in "75006" in the search
- Then the visitor reads the address "Rue de Rennes" in "75006"

### Scenario: The visitor chooses a street

- When the visitor chooses "Rue de Rennes" in "75006" in the search
- Then the visitor reads the address "Rue de Rennes" in "75006"

## Rule: One spot at a time, until the visitor dismisses it

### Background:

- Given these addresses on the map
  | number | street         | postcode | city  | longitude | latitude |
  | ------ | -------------- | -------- | ----- | --------- | -------- |
  | 12     | Rue de Tolbiac | 75013    | Paris | 2.3600    | 48.8300  |
  |        | Rue de Rivoli  | 75001    | Paris | 2.3380    | 48.8605  |
  | 97     | Rue de Paris   | 75019    | Paris | 2.4400    | 48.9000  |

### Scenario: The visitor inspects another spot

- When the visitor inspects the spot at longitude 2.6 and latitude 48.95
- And the visitor inspects the spot at longitude 2.3377 and latitude 48.8606
- Then the visitor reads the address "Rue de Rivoli" in "75001"

### Scenario: The visitor dismisses the spot

- When the visitor inspects the spot at longitude 2.3377 and latitude 48.8606
- And the visitor dismisses the spot
- Then no spot is inspected

## Rule: A shared position is shown with its name, and says when it is out of the cities covered

> A map link pasted in the search shows a spot the places do not hold as a
> shared position, with the name the link gives.

### Background:

- Given the detailed data covers the box "2.22,48.81,2.47,48.91"
- And these addresses on the map
  | number | street                | postcode | city  | longitude | latitude |
  | ------ | --------------------- | -------- | ----- | --------- | -------- |
  | 30     | Rue des Cinq Diamants | 75013    | Paris | 2.3511    | 48.8271  |

### Scenario: The visitor opens a shared position in the city

- When the visitor opens the shared position "Chez Gladines" at longitude 2.35107 and latitude 48.82712
- Then the visitor reads the address "Rue des Cinq Diamants" in "75013"
- And the spot is the shared position "Chez Gladines", in the cities covered

### Scenario: The visitor opens a shared position far away

- When the visitor opens the shared position "Place Bellecour" at longitude 4.83194 and latitude 45.75778
- Then the spot is the shared position "Place Bellecour", out of the cities covered

### Scenario: The shared position has no name

- When the visitor opens a shared position at longitude 2.35107 and latitude 48.82712
- Then the spot is a shared position with no name

### Scenario: The visitor inspects another spot after a shared position

- When the visitor opens the shared position "Chez Gladines" at longitude 2.35107 and latitude 48.82712
- And the visitor inspects the spot at longitude 2.3377 and latitude 48.8606
- Then the spot is not a shared position

## Rule: The visitor can save any spot, once its address is found or known to be missing

> A saved spot takes the name a shared position came with, else its address,
> else its position, so that two spots without an address stay told apart.

### Background:

- Given the detailed data covers the box "2.22,48.81,2.47,48.91"
- And these addresses on the map
  | number | street         | postcode | city  | longitude | latitude |
  | ------ | -------------- | -------- | ----- | --------- | -------- |
  | 12     | Rue de Tolbiac | 75013    | Paris | 2.3600    | 48.8300  |

### Scenario: A spot with an address is saved under its address

- When the visitor inspects the spot at longitude 2.36001 and latitude 48.83001
- Then the spot can be saved as "12 Rue de Tolbiac"

### Scenario: A spot without an address is saved under its position

- When the visitor inspects the spot at longitude 2.6 and latitude 48.95
- Then the spot can be saved as "48.95, 2.6"

### Scenario: A shared position is saved under its name

- When the visitor opens the shared position "Chez Gladines" at longitude 2.36001 and latitude 48.83001
- Then the spot can be saved as "Chez Gladines"

### Scenario: A shared position without a name is saved under its address

- When the visitor opens a shared position at longitude 2.36001 and latitude 48.83001
- Then the spot can be saved as "12 Rue de Tolbiac"

### Scenario: A spot whose addresses cannot be loaded is saved under its position

- Given the addresses on the map cannot be loaded
- When the visitor inspects the spot at longitude 2.36001 and latitude 48.83001
- Then the spot can be saved as "48.83001, 2.36001"

### Scenario: A spot is not saved while its address is being looked for

- Given the addresses on the map are on their way
- When the visitor inspects the spot at longitude 2.36001 and latitude 48.83001
- Then the spot cannot be saved yet

## Rule: A saved spot opens again as it was saved

### Background:

- Given these addresses on the map
  | number | street         | postcode | city  | longitude | latitude |
  | ------ | -------------- | -------- | ----- | --------- | -------- |
  | 12     | Rue de Tolbiac | 75013    | Paris | 2.3600    | 48.8300  |

### Scenario: A saved address opens with its address

- When the visitor inspects the spot at longitude 2.36001 and latitude 48.83001
- And the visitor saves the spot
- And the visitor dismisses the spot
- And the visitor opens the saved spot
- Then the visitor reads the address "Rue de Tolbiac" in "75013"

### Scenario: A saved spot without an address opens at its position

- When the visitor inspects the spot at longitude 2.6 and latitude 48.95
- And the visitor saves the spot
- And the visitor dismisses the spot
- And the visitor opens the saved spot
- Then the visitor is told that there is no address at longitude 2.6 and latitude 48.95

### Scenario: A shared position without a name, out of the cities covered, opens as a shared position

- When the visitor opens a shared position at longitude 4.8322 and latitude 45.7578
- And the visitor saves the spot
- And the visitor dismisses the spot
- And the visitor opens the saved spot
- Then the spot is the shared position "45.7578, 4.8322", out of the cities covered

### Scenario: A saved shared position opens with its name

- When the visitor opens the shared position "Chez Gladines" at longitude 2.36001 and latitude 48.83001
- And the visitor saves the spot
- And the visitor dismisses the spot
- And the visitor opens the saved spot
- Then the spot is the shared position "Chez Gladines", out of the cities covered
