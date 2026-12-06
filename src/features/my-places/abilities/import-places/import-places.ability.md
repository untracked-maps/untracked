# Feature: Import places from Google Maps

> The visitor leaves Google Maps with the export Google makes of their data,
> Takeout. Their saved lists, their starred places, their home and their work
> become lists and shortcuts of the app, added to those of the device as a
> transfer is. Google gives most saved places without a position: such a
> place is added only when exactly one place of the app bears its name, and
> the visitor is told which places were not found.

## Rule: Each list of the export becomes a list

### Scenario: The visitor imports their lists

- Given the app knows "Louvre"
- And the export holds the list "Provence" with:
  | place | position |
  | Les Baux | 43.7442,4.7953 |
- And the export holds the list "Paris" with:
  | place | position |
  | Louvre | |
- When the visitor imports the export
- Then they receive the lists "Provence, Paris"
- And the list "Provence" they receive holds "Les Baux"
- And the list "Paris" they receive holds "Louvre"

### Scenario: An empty list is imported

- Given the export holds the list "Norvège" with:
  | place | position |
- When the visitor imports the export
- Then they receive the lists "Norvège"
- And the list "Norvège" they receive holds ""

### Scenario: Google's favourites join Favoris

- Given the export holds the list "Addresses favorites" with:
  | place | position |
  | Les Baux | 43.7442,4.7953 |
- When the visitor imports the export
- Then they receive Favoris with "Les Baux"

### Scenario: A place met twice in a list is imported once

- Given the export holds the list "Provence" with:
  | place | position |
  | Les Baux | 43.7442,4.7953 |
  | Les Baux | 43.7442,4.7953 |
- When the visitor imports the export
- Then the list "Provence" they receive holds "Les Baux"

## Rule: The starred places make a list of their own

### Scenario: The starred places are imported in « Lieux suivis »

- Given the export holds the starred places:
  | place | position |
  | Les Baux | 43.7442,4.7953 |
- When the visitor imports the export
- Then they receive the lists "Lieux suivis"
- And the list "Lieux suivis" they receive holds "Les Baux"

### Scenario: A starred place without a name is named by its position

- Given the export holds the starred places:
  | place | position |
  | | 43.724819,4.5944 |
- When the visitor imports the export
- Then the list "Lieux suivis" they receive holds "43.72482, 4.5944"

### Scenario: Without any list, the visitor is told to export them

- Given the export holds the starred places:
  | place | position |
  | Les Baux | 43.7442,4.7953 |
- When the visitor imports the export
- Then they are told their lists are missing from the export

## Rule: A place without a position is found by its name alone

### Scenario: The only place of that name is added

- Given the app knows "Louvre"
- And the export holds the list "Paris" with:
  | place | position |
  | louvre | |
- When the visitor imports the export
- Then the list "Paris" they receive holds "Louvre"

### Scenario: A name the app does not know is not found

- Given the app knows "Louvre"
- And the export holds the list "Paris" with:
  | place | position |
  | Chez Janou | |
- When the visitor imports the export
- Then the list "Paris" they receive holds ""
- And they are told "Chez Janou" was not found

### Scenario: A name borne by two places is not found

- Given the app knows "Paul, Paul"
- And the export holds the list "Paris" with:
  | place | position |
  | Paul | |
- When the visitor imports the export
- Then they are told "Paul" was not found

## Rule: The labelled places become home and work

### Scenario: The home and the work of the export are imported

- Given the export labels "Domicile" the place "12 rue Bonaparte" at "48.8556,2.3335"
- And the export labels "Work" the place "8 rue de Rivoli" at "48.8556,2.3585"
- When the visitor imports the export
- Then they receive the home "12 rue Bonaparte" and the work "8 rue de Rivoli"

### Scenario: Another label is not a shortcut

- Given the export labels "Gym" the place "5 rue Monge" at "48.8466,2.3517"
- When the visitor imports the export
- Then they are told the export holds no place

## Rule: What the app does not keep is told

### Scenario: The notes of the places are not kept

- Given the export holds the list "Provence" with:
  | place | position | note |
  | Les Baux | 43.7442,4.7953 | Au coucher. |
- When the visitor imports the export
- Then they are told their Google notes are not kept

## Rule: Only an export of 100 MB at most is read

### Scenario: A file that is no export is refused

- When the visitor imports a file that is no export
- Then they are told the file could not be read

### Scenario: An export without places is refused

- Given the export holds no place
- When the visitor imports the export
- Then they are told the export holds no place

### Scenario: An export of 100 MB is read

- Given the export holds the list "Norvège" with:
  | place | position |
- When the visitor imports the export of "100000000" bytes
- Then they receive the lists "Norvège"

### Scenario: An export over 100 MB is refused

- Given the export holds the list "Norvège" with:
  | place | position |
- When the visitor imports the export of "100000001" bytes
- Then they are told the export is too large
