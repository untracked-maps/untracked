# Feature: Search places

> The visitor types the name of a place, even with a typo or only its beginning.
> The best-known places that bear the name come first, the nearest when they are
> equally known. The visitor chooses one, and the map shows it at street level.

## Rule: A place is found by its name, even misspelt or cut short

### Background:

- Given these places to search
  | name            | fame |
  | --------------- | ---- |
  | Tour Eiffel     | 99   |
  | Grand Palais    | 90   |
  | Arc de Triomphe | 95   |
  | Musée d'Orsay   | 92   |
  | Musée du Louvre | 98   |

### Scenario: The visitor misspells a name

- When the visitor searches for "tour eifel"
- Then the first place found is "Tour Eiffel"

### Scenario: The visitor swaps two letters

- When the visitor searches for "tuor eiffel"
- Then the first place found is "Tour Eiffel"

### Scenario: The visitor types the beginning of a name

- When the visitor searches for "grnd palai"
- Then the first place found is "Grand Palais"

### Scenario: The visitor misspells the beginning of a name

- When the visitor searches for "arc de triomf"
- Then the first place found is "Arc de Triomphe"

### Scenario: The visitor types neither accents nor apostrophes

- When the visitor searches for "musee dorsay"
- Then the first place found is "Musée d'Orsay"

## Rule: A famous place comes before a lesser-known namesake

### Background:

- Given these places to search
  | name                | fame |
  | ------------------- | ---- |
  | Élysée Beauté       | 0    |
  | Palais de l'Élysée  | 96   |
  | Parking Tour Eiffel | 0    |
  | Tour Eiffel         | 99   |

### Scenario: A beauty salon is named after the Élysée

- When the visitor searches for "elysee"
- Then the first place found is "Palais de l'Élysée"

### Scenario: A car park is named after the Eiffel Tower

- When the visitor searches for "tour eiffel"
- Then the place found after it is "Parking Tour Eiffel"

## Rule: Among namesakes, the nearest to the centre of the map comes first

### Background:

- Given these places to search
  | name               | house number | street                | postal code | longitude | latitude |
  | ------------------ | ------------ | --------------------- | ----------- | --------- | -------- |
  | Boulangerie Garcia | 12           | Rue de Tolbiac        | 75013       | 2.36      | 48.83    |
  | Boulangerie Garcia | 97           | Rue de Paris          | 75019       | 2.44      | 48.90    |
  | Boulangerie Garcia | 8            | Passage Saint-Jacques | 75004       | 2.25      | 48.87    |

### Scenario: Three bakeries bear the same name

- Given the visitor looks at the map around longitude 2.45 and latitude 48.91
- When the visitor searches for "boulangerie garcia"
- Then the first place found stands in "Rue de Paris"

### Scenario: The visitor looks from the other side of Paris

- Given the visitor looks at the map around longitude 2.24 and latitude 48.87
- When the visitor searches for "boulangerie garcia"
- Then the first place found stands in "Passage Saint-Jacques"

## Rule: Every word typed must match

### Scenario: No place bears every word

- Given these places to search
  | name            |
  | --------------- |
  | Musée du Louvre |
  | Tour Eiffel     |
- When the visitor searches for "musee eiffel"
- Then the visitor is told that no place is named "musee eiffel"

## Rule: The visitor sees at most seven places

### Scenario: Many places bear the name

- Given 9 places to search named "Pharmacie du Marché"
- When the visitor searches for "pharmacie"
- Then 7 places are found

## Rule: The visitor knows how the search goes

### Background:

- Given these places to search
  | name            |
  | --------------- |
  | Musée du Louvre |
  | Tour Eiffel     |

### Scenario: The query is too short

- When the visitor searches for "t"
- Then nothing is searched

### Scenario: The places have not arrived yet

- Given the places to search are on their way
- When the visitor searches for "louvre"
- Then the visitor is told that the search is on its way

### Scenario: The places cannot be loaded

- Given the places to search cannot be loaded
- When the visitor searches for "louvre"
- Then the visitor is told that the search is unavailable

## Rule: The map is told where an address chosen stands, the sheet of a place or of a district telling it for the others

### Scenario: An address is chosen

- When the visitor chooses an address at 48.8585, 2.3262
- Then the map is told to show an address at 48.8585, 2.3262

### Scenario: A street is chosen

- When the visitor chooses a street at 48.8585, 2.3262
- Then the map is told to show an address at 48.8585, 2.3262

### Scenario: A district is chosen

- When the visitor chooses a district at 48.854, 2.333
- Then the map is told nothing by the search

### Scenario: A place is chosen

- When the visitor chooses a museum at 48.86061, 2.33764
- Then the map is told nothing by the search

## Rule: A result chosen opens the card of its spot, the sheet of its district or the sheet of its place

### Scenario: An address chosen opens the card of its spot, with its address

- When the visitor picks the result of kind "address" from the search
- Then the card of the spot at 48.8585, 2.3262 opens, at "75007 Paris"

### Scenario: A street chosen opens the card of its spot, with its address

- When the visitor picks the result of kind "street" from the search
- Then the card of the spot at 48.8585, 2.3262 opens, at "75007 Paris"

### Scenario: A district chosen opens its sheet

- When the visitor picks the result of kind "district" from the search
- Then the sheet of the district "Saint-Germain" opens, in "75007 Paris"

### Scenario: A place chosen opens its sheet, telling where it was chosen

- When the visitor picks the result of kind "museum" from the kind list
- Then the sheet of the place "chosen" opens, chosen from the "kind list"
