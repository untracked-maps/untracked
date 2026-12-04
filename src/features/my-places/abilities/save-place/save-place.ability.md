# Feature: Save a place

> The visitor keeps a place in one or several lists of their own: touching a
> list saves the place in it or takes it out, and a new list can be made on
> the way. The lists are kept on this device and never leave it.

## Rule: At first, Favoris is the only list

### Scenario: The visitor saves a place for the first time

- Given no saved place on this device
- Then the lists are "Favoris"
- And the list "Favoris" holds no place

## Rule: Touching a list saves the place in it

### Scenario: The visitor saves a place in Favoris

- Given no saved place on this device
- When the visitor touches the list "Favoris" for "Grand Palais"
- Then the list "Favoris" holds "Grand Palais"
- And the visitor is told the place was saved in "Favoris"

### Scenario: The visitor saves a second place

- Given no saved place on this device
- When the visitor touches the list "Favoris" for "Grand Palais"
- And the visitor touches the list "Favoris" for "Panthéon"
- Then the list "Favoris" holds "Panthéon, Grand Palais"

## Rule: Touching a list that holds the place takes it out

### Scenario: The visitor takes a place out of its only list

- Given "Grand Palais" saved in "Favoris" on this device
- When the visitor touches the list "Favoris" for "Grand Palais"
- Then the list "Favoris" holds no place
- And the visitor is told the place left their places

### Scenario: The visitor takes a place out of one of its lists

- Given "Grand Palais" saved in "Favoris, Restos du dimanche" on this device
- When the visitor touches the list "Favoris" for "Grand Palais"
- Then the list "Restos du dimanche" holds "Grand Palais"
- And the visitor is told nothing about their places

## Rule: The visitor can undo the last change

### Scenario: The visitor undoes a saving

- Given no saved place on this device
- When the visitor touches the list "Favoris" for "Grand Palais"
- And the visitor undoes the last change
- Then the list "Favoris" holds no place

### Scenario: The visitor undoes a taking out

- Given "Grand Palais" saved in "Favoris" on this device
- When the visitor touches the list "Favoris" for "Grand Palais"
- And the visitor undoes the last change
- Then the list "Favoris" holds "Grand Palais"

### Scenario: Nothing is left to undo

- Given "Grand Palais" saved in "Favoris" on this device
- When the visitor undoes the last change
- Then the list "Favoris" holds "Grand Palais"

## Rule: A new list takes the place at once

### Scenario: The visitor makes a new list

- Given no saved place on this device
- When the visitor makes the list "Restos du dimanche" for "Grand Palais"
- Then the lists are "Favoris, Restos du dimanche"
- And the list "Restos du dimanche" holds "Grand Palais"
- And the list "Restos du dimanche" looks like a "star" in "#E0862F"
- And the visitor is told the place was saved in "Restos du dimanche"

### Scenario: Each new list takes the next colour

- Given "Grand Palais" saved in "Favoris, Restos du dimanche" on this device
- When the visitor makes the list "Musées" for "Panthéon"
- Then the list "Musées" looks like a "star" in "#2A5BD7"

### Scenario: The name of a list has 40 characters at most

- Given no saved place on this device
- When the visitor makes the list "Les meilleurs restaurants du dimanche midi" for "Grand Palais"
- Then the lists are "Favoris, Les meilleurs restaurants du dimanche mi"

### Scenario: The name of an existing list chooses that list

- Given no saved place on this device
- When the visitor makes the list " favoris " for "Grand Palais"
- Then the lists are "Favoris"
- And the list "Favoris" holds "Grand Palais"

### Scenario: A list without a name is not made

- Given no saved place on this device
- When the visitor makes the list " " for "Grand Palais"
- Then the lists are "Favoris"
- And the list "Favoris" holds no place

## Rule: A place is the same by its identifier, or by its name close by

### Scenario: The same name a few steps away is the same place

- Given "Grand Palais" saved in "Favoris" on this device
- Then "le grand palais" 30 m away is in "Favoris"

### Scenario: The same name farther away is another place

- Given "Grand Palais" saved in "Favoris" on this device
- Then "Grand Palais" 80 m away is in no list

## Rule: The lists are kept on this device

### Scenario: The visitor comes back

- Given no saved place on this device
- When the visitor touches the list "Favoris" for "Grand Palais"
- And the visitor comes back to their places later
- Then the list "Favoris" holds "Grand Palais"

### Scenario: The device cannot keep the lists

- Given a device that cannot keep the lists
- When the visitor touches the list "Favoris" for "Grand Palais"
- Then the list "Favoris" holds "Grand Palais"
