# Feature: Locate me

> The visitor asks the map to show where they are.
> The map centres on their position, at street level, and marks it.

## Rule: The map centres on the position of the visitor

### Scenario: The visitor shares their position

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks to be located
- Then the map is centred on longitude 2.3499 and latitude 48.853
- And the map shows the street at zoom level 16

## Rule: The visitor knows the map is looking for them

### Scenario: The position is on its way

- Given the position of the visitor has not arrived yet
- When the visitor asks to be located
- Then the visitor is told that their position is being looked for

## Rule: The map says why it cannot locate the visitor

### Scenario: The visitor refuses to share their position

- Given the visitor refuses to share their position
- When the visitor asks to be located
- Then the visitor is told that they did not allow it

### Scenario: The device cannot find the position

- Given the device cannot find the position of the visitor
- When the visitor asks to be located
- Then the visitor is told that their position cannot be found

## Rule: The map stops telling the visitor about their last request once they move it

### Scenario: The visitor moves the map after being located

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks to be located
- And the visitor moves the map
- Then the visitor is told nothing about their position

### Scenario: The visitor moves the map after a refusal

- Given the visitor refuses to share their position
- When the visitor asks to be located
- And the visitor moves the map
- Then the visitor is told nothing about their position

### Scenario: The visitor moves the map while their position is on its way

- Given the position of the visitor has not arrived yet
- When the visitor asks to be located
- And the visitor moves the map
- Then the visitor is told that their position is being looked for

## Rule: At opening, the map starts on the visitor whose position is already allowed

### Scenario: The visitor opens the map with their position allowed

- Given the visitor has already allowed their position
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor opens the app
- Then the map opens on longitude 2.3499 and latitude 48.853
- And the map opens at zoom level 15.5

### Scenario: The address already shows something

- Given the visitor has already allowed their position
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor opens the app on an address that already shows something
- Then the map opens where the address says

### Scenario: The visitor moves the map before their position arrives

- Given the visitor has already allowed their position
- And the position of the visitor has not arrived yet
- When the visitor opens the app
- And the visitor moves the map
- And the position of the visitor arrives at longitude 2.3499 and latitude 48.853
- Then the map stays where the visitor put it

### Scenario: The device cannot find the position at opening

- Given the visitor has already allowed their position
- And the device cannot find the position of the visitor
- When the visitor opens the app
- Then the map stays where it opened
- And the visitor is told nothing at opening

## Rule: The map never asks for the position at opening

### Scenario: The visitor has not allowed their position yet

- Given the visitor has not allowed their position yet
- When the visitor opens the app
- Then the visitor is not asked for their position
- And the map stays where it opened

### Scenario: The visitor has refused their position before

- Given the visitor has refused their position before
- When the visitor opens the app
- Then the visitor is not asked for their position

## Rule: The map tells the visitor once on their device what happens to their position

### Scenario: The map opens on the visitor for the first time

- Given the visitor has already allowed their position
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor opens the app
- Then the visitor is told that their position stays on their phone

### Scenario: The map opens on the visitor again

- Given the visitor has already allowed their position
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the visitor has already been told that their position stays on their phone
- When the visitor opens the app
- Then the visitor is told nothing at opening

### Scenario: The visitor opens the map without their position for the first time

- Given the visitor has not allowed their position yet
- When the visitor opens the app
- Then the visitor is told to tap the arrow to be located

### Scenario: The visitor opens the map without their position again

- Given the visitor has not allowed their position yet
- And the visitor has already been told to tap the arrow to be located
- When the visitor opens the app
- Then the visitor is told nothing at opening
