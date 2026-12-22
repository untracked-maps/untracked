# Feature: Touch the map

> A touch on the map does the first of these that applies: on a bike station, it
> tells what the station has and changes nothing else; on the dot of a place, it
> opens the place; on an empty spot, it closes the sheet open, or opens
> the sheet of the spot when no sheet is open. A long press, or a right click,
> opens the place under it, or the sheet of the spot even when a sheet is open.
> While the visitor chooses a point of a trip, a touch or a long press takes
> the place or the spot under it for the trip instead. While the visitor
> follows directions, a touch or a long press opens nothing.

## Rule: A touch on a bike station tells what it has, whatever else is under it or open

### Scenario: The visitor touches a bike station over a place, whatever is open

- Given a sheet is open
- And the visitor follows directions
- And the visitor is choosing a point of a trip
- When the visitor touches the bike station "rivoli" over the dot of "flore"
- Then the bikes of the station "rivoli" are told and nothing else changes

### Scenario: The visitor long-presses a bike station over a place

- When the visitor long-presses the bike station "rivoli" over the dot of "flore"
- Then the place "flore" opens

## Rule: A touch on the dot of a place opens the place

### Scenario: The visitor touches the dot of a place

- When the visitor touches the dot of "flore" at longitude 2.3325 and latitude 48.8541
- Then the place "flore" opens

### Scenario: The visitor touches the dot of a place while a sheet is open

- Given a sheet is open
- When the visitor touches the dot of "flore" at longitude 2.3325 and latitude 48.8541
- Then the place "flore" opens

## Rule: A touch on an empty spot closes the sheet open, or opens the sheet of the spot

### Scenario: No sheet is open

- When the visitor touches the map at longitude 2.3377 and latitude 48.8606
- Then the sheet of the spot at longitude 2.3377 and latitude 48.8606 opens

### Scenario: A sheet is open

- Given a sheet is open
- When the visitor touches the map at longitude 2.3377 and latitude 48.8606
- Then the sheet open closes

### Scenario: The sheet was closed before the touch

- Given a sheet is open
- And the sheet is closed
- When the visitor touches the map at longitude 2.3377 and latitude 48.8606
- Then the sheet of the spot at longitude 2.3377 and latitude 48.8606 opens

## Rule: A long press opens the place under it, or the sheet of the spot even when a sheet is open

### Scenario: The visitor long-presses the dot of a place

- Given a sheet is open
- When the visitor long-presses the dot of "flore" at longitude 2.3325 and latitude 48.8541
- Then the place "flore" opens

### Scenario: The visitor long-presses an empty spot while a sheet is open

- Given a sheet is open
- When the visitor long-presses the map at longitude 2.3377 and latitude 48.8606
- Then the sheet of the spot at longitude 2.3377 and latitude 48.8606 opens

## Rule: While the visitor chooses a point of a trip, a touch takes the place or the spot under it

### Scenario: The visitor touches the map while choosing a point

- Given the visitor is choosing a point of a trip
- When the visitor touches the map at longitude 2.3377 and latitude 48.8606
- Then the spot at longitude 2.3377 and latitude 48.8606 is taken for the trip

### Scenario: The visitor touches the dot of a place while choosing a point

- Given the visitor is choosing a point of a trip
- When the visitor touches the dot of "flore" at longitude 2.3325 and latitude 48.8541
- Then the place "flore" at longitude 2.3325 and latitude 48.8541 is taken for the trip

### Scenario: The visitor touches the map while choosing a point and a sheet is open

- Given a sheet is open
- And the visitor is choosing a point of a trip
- When the visitor touches the map at longitude 2.3377 and latitude 48.8606
- Then the spot at longitude 2.3377 and latitude 48.8606 is taken for the trip

### Scenario: The visitor long-presses the map while choosing a point

- Given the visitor is choosing a point of a trip
- When the visitor long-presses the map at longitude 2.3377 and latitude 48.8606
- Then the spot at longitude 2.3377 and latitude 48.8606 is taken for the trip

### Scenario: The visitor touches the map once the point is chosen

- Given the visitor is choosing a point of a trip
- And the visitor no longer chooses a point
- When the visitor touches the map at longitude 2.3377 and latitude 48.8606
- Then the sheet of the spot at longitude 2.3377 and latitude 48.8606 opens

## Rule: While the visitor follows directions, a touch or a long press opens nothing

### Scenario: The visitor touches the dot of a place during directions

- Given the visitor follows directions
- When the visitor touches the dot of "flore" at longitude 2.3325 and latitude 48.8541
- Then nothing opens

### Scenario: The visitor long-presses the dot of a place during directions

- Given the visitor follows directions
- When the visitor long-presses the dot of "flore" at longitude 2.3325 and latitude 48.8541
- Then nothing opens

### Scenario: The visitor long-presses an empty spot during directions

- Given the visitor follows directions
- When the visitor long-presses the map at longitude 2.3377 and latitude 48.8606
- Then nothing opens

### Scenario: The visitor touches an empty spot during directions

- Given a sheet is open
- And the visitor follows directions
- When the visitor touches the map at longitude 2.3377 and latitude 48.8606
- Then nothing opens

### Scenario: The visitor chooses a point of the trip during directions

- Given the visitor follows directions
- And the visitor is choosing a point of a trip
- When the visitor touches the dot of "flore" at longitude 2.3325 and latitude 48.8541
- Then the place "flore" at longitude 2.3325 and latitude 48.8541 is taken for the trip

### Scenario: The visitor touches the dot of a place once the directions close

- Given the visitor follows directions
- And the visitor no longer follows directions
- When the visitor touches the dot of "flore" at longitude 2.3325 and latitude 48.8541
- Then the place "flore" opens
