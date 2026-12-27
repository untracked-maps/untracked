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

### Scenario: The position does not arrive in time

- Given the position of the visitor does not arrive in time
- When the visitor asks to be located
- Then the visitor is told that their position was not found in time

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

## Rule: The installed app opened again starts on the visitor, not on its own last view

### Scenario: The visitor closes the installed app and opens it again

- Given the visitor uses the installed app
- And the visitor has already allowed their position
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor opens the app on its own last view
- Then the map opens on longitude 2.3499 and latitude 48.853
- And the map opens at zoom level 15.5

### Scenario: The phone reloads the installed app after a short absence

- Given the visitor uses the installed app
- And the visitor has already allowed their position
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the visitor left the app 2 minutes ago
- When the visitor opens the app on its own last view
- Then the map opens where the address says

### Scenario: The phone reloads the installed app after a long absence

- Given the visitor uses the installed app
- And the visitor has already allowed their position
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And the visitor left the app 10 minutes ago
- When the visitor opens the app on its own last view
- Then the map opens on longitude 2.3499 and latitude 48.853

### Scenario: The visitor opens a link in the installed app

- Given the visitor uses the installed app
- And the visitor has already allowed their position
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor opens the app on an address that already shows something
- Then the map opens where the address says

### Scenario: The visitor reloads the page in a browser

- Given the visitor has already allowed their position
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor opens the app on its own last view
- Then the map opens where the address says

### Scenario: The visitor who has not allowed their position opens the installed app again

- Given the visitor uses the installed app
- And the visitor has not allowed their position yet
- When the visitor opens the app on its own last view
- Then the visitor is not asked for their position
- And the map stays where it opened

## Rule: The installed app centres on the visitor again after 10 minutes away

### Scenario: The visitor comes back after a short absence

- Given the visitor uses the installed app
- And the visitor has already allowed their position
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor comes back to the app after 2 minutes
- Then the map does not move

### Scenario: The visitor comes back after a long absence

- Given the visitor uses the installed app
- And the visitor has already allowed their position
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor comes back to the app after 10 minutes
- Then the map returns to longitude 2.3499 and latitude 48.853

### Scenario: The visitor comes back to a sheet, directions or guidance

- Given the visitor uses the installed app
- And the visitor has already allowed their position
- And the visitor stands at longitude 2.3499 and latitude 48.853
- And something is open over the map
- When the visitor comes back to the app after 10 minutes
- Then the map does not move

### Scenario: The visitor touches the map before it centres on them

- Given the visitor uses the installed app
- And the visitor has already allowed their position
- And the position of the visitor has not arrived yet
- When the visitor comes back to the app after 10 minutes
- And the visitor moves the map
- And the position of the visitor arrives at longitude 2.3499 and latitude 48.853
- Then the map does not move

### Scenario: The visitor who has not allowed their position comes back

- Given the visitor uses the installed app
- And the visitor has not allowed their position yet
- When the visitor comes back to the app after 10 minutes
- Then the visitor is not asked for their position
- And the map does not move

### Scenario: The visitor comes back to a tab of their browser

- Given the visitor has already allowed their position
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor comes back to the app after 10 minutes
- Then the map does not move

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

## Rule: Once located, the map follows the visitor

### Scenario: The map follows the visitor it found

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks to be located
- Then the map follows the visitor

### Scenario: The map keeps a closer zoom level

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks to be located at zoom level 18
- Then the map shows the street at zoom level 18

### Scenario: The visitor walks while the map follows them

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks to be located
- And the visitor walks to longitude 2.35 and latitude 48.8535
- Then the map follows the visitor to longitude 2.35 and latitude 48.8535

### Scenario: The map opens on the visitor and follows them

- Given the visitor has already allowed their position
- And the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor opens the app
- Then the map follows the visitor

### Scenario: The visitor asks again while their position is on its way

- Given the position of the visitor has not arrived yet
- When the visitor asks to be located
- And the visitor asks to be located again
- Then the position is asked once

### Scenario: The visitor cannot be located

- Given the visitor refuses to share their position
- When the visitor asks to be located
- Then the map does not follow the visitor

## Rule: The button turns the map to the heading of the visitor, then north up

### Scenario: The visitor turns the map to their heading

- Given the visitor stands at longitude 2.3499 and latitude 48.853, facing 60 degrees
- When the visitor asks to be located
- And the visitor asks to be located again
- Then the map turns to 60 degrees
- And the map follows the visitor

### Scenario: The visitor puts north back up

- Given the visitor stands at longitude 2.3499 and latitude 48.853, facing 60 degrees
- When the visitor asks to be located
- And the visitor asks to be located again
- And the visitor asks to be located again
- Then the map turns to 0 degrees
- And the map follows the visitor

### Scenario: The visitor puts north back up with the compass

- Given the visitor stands at longitude 2.3499 and latitude 48.853, facing 60 degrees
- When the visitor asks to be located
- And the visitor asks to be located again
- And the visitor puts north back up with the compass
- Then the map turns to 0 degrees
- And the map follows the visitor

### Scenario: The visitor turns the map to their heading once more

- Given the visitor stands at longitude 2.3499 and latitude 48.853, facing 60 degrees
- When the visitor asks to be located
- And the visitor asks to be located again
- And the visitor asks to be located again
- And the visitor asks to be located again
- Then the map turns to 60 degrees

### Scenario: The heading of the visitor is unknown

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks to be located
- And the visitor asks to be located again
- Then the map keeps its orientation

### Scenario: The visitor is located without turning the map

- Given the visitor stands at longitude 2.3499 and latitude 48.853, facing 60 degrees
- When the visitor asks to be located
- Then the map keeps its orientation

## Rule: The map stops following the visitor as soon as something else moves or covers it

### Scenario: The visitor moves the map they follow

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks to be located
- And the visitor moves the map
- Then the map does not follow the visitor

### Scenario: The visitor walks after the map stopped following them

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks to be located
- And the visitor moves the map
- And the visitor walks to longitude 2.35 and latitude 48.8535
- Then the map does not follow the visitor

## Rule: The map tells the visitor it lost them, and follows them again once it finds them

### Scenario: The position of the visitor stops arriving while the map follows them

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks to be located
- And the position of the visitor stops arriving in time
- Then the visitor is told that their position was not found in time
- And the map follows the visitor to longitude 2.3499 and latitude 48.853

### Scenario: The position of the visitor comes back

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks to be located
- And the position of the visitor stops arriving in time
- And the visitor walks to longitude 2.35 and latitude 48.8535
- Then the map follows the visitor to longitude 2.35 and latitude 48.8535
- And the visitor is told of no problem

## Rule: The map says when it cannot turn to the heading of the visitor yet

### Scenario: The visitor turns the map while their heading is unknown

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks to be located
- And the visitor asks to be located again
- Then the visitor is told that their heading is not known yet
- And the map keeps its orientation

### Scenario: The heading of the visitor arrives

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks to be located
- And the visitor asks to be located again
- And the heading of the visitor arrives at 60 degrees
- Then the map turns to 60 degrees
- And the visitor is told of no problem

### Scenario: The visitor puts north back up before their heading arrives

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks to be located
- And the visitor asks to be located again
- And the visitor asks to be located again
- Then the visitor is told of no problem

### Scenario: The visitor moves the map before their heading arrives

- Given the visitor stands at longitude 2.3499 and latitude 48.853
- When the visitor asks to be located
- And the visitor asks to be located again
- And the visitor moves the map
- Then the visitor is told nothing about their position
