# Feature: Save a place

> The visitor keeps a place in one or several lists of their own: touching a
> list saves the place in it or takes it out, and a new list can be made on
> the way or from their places. Their places show Favoris first, then the
> lists by their last use. The lists are kept on this device and never leave
> it.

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
- And the visitor is told the place was saved in "Restos du dimanche"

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

## Rule: The visitor makes an empty list from their places

### Scenario: The visitor makes a list from their places

- Given no saved place on this device
- When the visitor makes the list "Week-end Lyon"
- Then the lists are "Favoris, Week-end Lyon"
- And the list "Week-end Lyon" holds no place
- And the visitor is told the list was made

### Scenario: The visitor undoes a list made from their places

- Given no saved place on this device
- When the visitor makes the list "Week-end Lyon"
- And the visitor undoes the last change
- Then the lists are "Favoris"

### Scenario: The name of a list that exists makes no list

- Given no saved place on this device
- When the visitor makes the list "Week-end Lyon"
- And the visitor makes the list " week-end lyon "
- Then the lists are "Favoris, Week-end Lyon"
- And the visitor is told nothing about their places

### Scenario: Favoris cannot be made again

- Given no saved place on this device
- When the visitor makes the list "favoris"
- Then the lists are "Favoris"

### Scenario: A list without a name is not made from their places

- Given no saved place on this device
- When the visitor makes the list " "
- Then the lists are "Favoris"

## Rule: Their places show Favoris first, then the lists last used first

### Scenario: A list just made comes right after Favoris

- Given no saved place on this device
- When the visitor makes the list "Musées"
- And the visitor makes the list "Restos"
- Then their places show "Favoris, Restos, Musées"

### Scenario: Saving a place in a list uses it

- Given no saved place on this device
- When the visitor makes the list "Musées"
- And the visitor makes the list "Restos"
- And the visitor touches the list "Musées" for "Louvre"
- Then their places show "Favoris, Musées, Restos"

### Scenario: Taking a place out does not use the list

- Given no saved place on this device
- When the visitor makes the list "Musées" for "Louvre"
- And the visitor makes the list "Restos"
- And the visitor touches the list "Musées" for "Louvre"
- Then their places show "Favoris, Restos, Musées"

### Scenario: Lists kept without a date come last

- Given "Louvre" saved in "Musées, Restos" on this device
- When the visitor makes the list "Bars"
- Then their places show "Favoris, Bars, Musées, Restos"

## Rule: Each list tells when a place was last added, up to 30 days

### Scenario: A place added today

- Given no saved place on this device
- When the visitor touches the list "Favoris" for "Grand Palais"
- Then the list "Favoris" tells a place added 0 days ago

### Scenario: A place added 30 days ago

- Given no saved place on this device
- When the visitor touches the list "Favoris" for "Grand Palais"
- And 30 days go by
- Then the list "Favoris" tells a place added 30 days ago

### Scenario: A place added 31 days ago

- Given no saved place on this device
- When the visitor touches the list "Favoris" for "Grand Palais"
- And 31 days go by
- Then the list "Favoris" tells no place added

### Scenario: A list made without a place tells nothing

- Given no saved place on this device
- When the visitor makes the list "Musées"
- Then the list "Musées" tells no place added

### Scenario: A list kept without a date tells nothing

- Given "Louvre" saved in "Musées" on this device
- Then the list "Musées" tells no place added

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
