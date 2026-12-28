# Feature: Save a place

> The visitor keeps a place in one or several lists of their own: touching a
> list saves the place in it or takes it out, and a new list can be made on
> the way or from their places. Their places show Favoris first, then the
> lists by their last use. An opened list shows its places nearest first; the
> visitor renames it, changes its look, takes places out of it, deletes it or
> hides it on the map. A list received in a link is added to their places,
> apart from a list of the same name. The lists are kept on this device and
> never leave it, but in a link the visitor shares.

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

### Scenario: Leaving one of its lists leaves nothing to undo

- Given "Grand Palais" saved in "Favoris" on this device
- When the visitor makes the list "Restos du dimanche" for "Grand Palais"
- And the visitor touches the list "Favoris" for "Grand Palais"
- And the visitor undoes the last change
- Then the list "Favoris" holds no place
- And the list "Restos du dimanche" holds "Grand Palais"

### Scenario: A change that does nothing leaves the one before to undo

- Given no saved place on this device
- When the visitor makes the list "Musées" for "Louvre"
- And the visitor makes the list "Musées" for "Louvre"
- And the visitor undoes the last change
- Then the lists are "Favoris"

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

## Rule: A place corrected by the visitor takes its new name in every list

### Scenario: The visitor corrects the name of a saved place

- Given "Grand Palais" saved in "Favoris, Musées" on this device
- When the visitor corrects the name of "Grand Palais" to "Grand Palais des Champs-Élysées"
- Then the list "Musées" holds "Grand Palais des Champs-Élysées"

### Scenario: The visitor undoes after a correction

- Given no saved place on this device
- When the visitor touches the list "Favoris" for "Grand Palais"
- And the visitor corrects the name of "Grand Palais" to "Grand Palais des Champs-Élysées"
- And the visitor undoes the last change
- Then the list "Favoris" holds no place

## Rule: A place saved carries one note, the same in every list

### Scenario: The visitor writes a note on a place saved

- Given "Grand Palais" saved in "Favoris, Restos" on this device
- When the visitor writes the note "Fermé le mardi" on "Grand Palais"
- Then "Grand Palais" bears the note "Fermé le mardi" in "Favoris"
- And "Grand Palais" bears the note "Fermé le mardi" in "Restos"

### Scenario: The visitor erases a note

- Given "Grand Palais" saved in "Favoris" on this device
- And the visitor writes the note "Fermé le mardi" on "Grand Palais"
- When the visitor writes the note " " on "Grand Palais"
- Then "Grand Palais" bears no note in "Favoris"

### Scenario: A place saved in one more list keeps its note

- Given "Grand Palais" saved in "Favoris" on this device
- And the visitor writes the note "Fermé le mardi" on "Grand Palais"
- When the visitor makes the list "Expos" for "Grand Palais"
- Then "Grand Palais" bears the note "Fermé le mardi" in "Expos"

### Scenario: The note is still there later

- Given "Grand Palais" saved in "Favoris" on this device
- And the visitor writes the note "Fermé le mardi" on "Grand Palais"
- When the visitor comes back to their places later
- Then "Grand Palais" bears the note "Fermé le mardi" in "Favoris"

### Scenario: A note received does not replace the visitor's

- Given "Grand Palais" saved in "Favoris" on this device
- And the visitor writes the note "Fermé le mardi" on "Grand Palais"
- When the visitor adds a transfer of "Grand Palais" noted "Billets en ligne" in "Expos"
- Then "Grand Palais" bears the note "Fermé le mardi" in "Favoris"
- And "Grand Palais" bears the note "Fermé le mardi" in "Expos"

### Scenario: A note received completes a place without one

- Given "Grand Palais" saved in "Favoris" on this device
- When the visitor adds a transfer of "Grand Palais" noted "Billets en ligne" in "Favoris"
- Then "Grand Palais" bears the note "Billets en ligne" in "Favoris"

## Rule: The lists are kept on this device

### Scenario: The visitor comes back

- Given no saved place on this device
- When the visitor touches the list "Favoris" for "Grand Palais"
- And the visitor comes back to their places later
- Then the list "Favoris" holds "Grand Palais"

### Scenario: Nothing is saved when the device is full

- Given a device that cannot keep the lists
- When the visitor touches the list "Favoris" for "Grand Palais"
- Then the list "Favoris" holds no place
- And the visitor is told the place could not be saved

### Scenario: A list keeps its name when the device is full

- Given "Louvre" saved in "Favoris, Musées" on this device
- And a device that is now full
- When the visitor renames the list "Musées" "Expos"
- Then the lists are "Favoris, Musées"
- And the visitor is told the change could not be saved

## Rule: Two tabs open together keep each other's changes

### Scenario: Lists made in two tabs are all kept

- Given no saved place on this device
- When the visitor makes the list "Musées"
- And another tab makes the list "Restos"
- And the visitor makes the list "Bars"
- Then the lists are "Favoris, Musées, Restos, Bars"
- And the lists kept on this device are "Favoris, Musées, Restos, Bars"

### Scenario: A change made in another tab shows at once

- Given no saved place on this device
- When the visitor makes the list "Musées"
- And another tab makes the list "Restos"
- Then the lists are "Favoris, Musées, Restos"

### Scenario: Undoing after another tab changed the lists erases nothing

- Given no saved place on this device
- When the visitor makes the list "Musées"
- And another tab makes the list "Restos"
- And the visitor undoes the last change
- Then the lists are "Favoris, Musées, Restos"

## Rule: Opening a list uses it

### Scenario: An opened list comes right after Favoris

- Given no saved place on this device
- When the visitor makes the list "Musées"
- And the visitor makes the list "Restos"
- And the visitor opens the list "Musées"
- Then their places show "Favoris, Musées, Restos"

### Scenario: An opened list tells when it was opened

- Given no saved place on this device
- When the visitor touches the list "Favoris" for "Grand Palais"
- And 2 days go by
- And the visitor opens the list "Favoris"
- Then the list "Favoris" tells it was opened 0 days ago

### Scenario: A place added after the opening tells the adding

- Given no saved place on this device
- When the visitor opens the list "Favoris"
- And 2 days go by
- And the visitor touches the list "Favoris" for "Grand Palais"
- Then the list "Favoris" tells a place added 0 days ago

### Scenario: An opening 31 days ago tells nothing

- Given no saved place on this device
- When the visitor opens the list "Favoris"
- And 31 days go by
- Then the list "Favoris" tells no place added

### Scenario: Opening a list leaves the last change to undo

- Given no saved place on this device
- When the visitor touches the list "Favoris" for "Grand Palais"
- And the visitor opens the list "Favoris"
- And the visitor undoes the last change
- Then the list "Favoris" holds no place

## Rule: An opened list shows its places nearest first

### Scenario: Nearest to the visitor first

- Given no saved place on this device
- When the visitor makes the list "Musées" for "Louvre 300 m away"
- And the visitor touches the list "Musées" for "Orsay 100 m away"
- And the visitor touches the list "Musées" for "Panthéon 200 m away"
- And the visitor 240 m away opens the list "Musées"
- Then the opened list shows "Panthéon, Louvre, Orsay" nearest to the visitor

### Scenario: Nearest to the map's centre without the visitor's position

- Given no saved place on this device
- When the visitor makes the list "Musées" for "Louvre 300 m away"
- And the visitor touches the list "Musées" for "Orsay 100 m away"
- And the visitor touches the list "Musées" for "Panthéon 200 m away"
- And the visitor opens the list "Musées" with the map centred 0 m away
- Then the opened list shows "Orsay, Panthéon, Louvre" by distance

## Rule: A list can be renamed, except Favoris

### Scenario: The visitor renames a list

- Given no saved place on this device
- When the visitor makes the list "Musées"
- And the visitor renames the list "Musées" "Musées parisiens"
- Then the lists are "Favoris, Musées parisiens"

### Scenario: A new name has 40 characters at most

- Given no saved place on this device
- When the visitor makes the list "Restos"
- And the visitor renames the list "Restos" "Les meilleurs restaurants du dimanche midi"
- Then the lists are "Favoris, Les meilleurs restaurants du dimanche mi"

### Scenario: A list keeps its name when the new one is empty

- Given no saved place on this device
- When the visitor makes the list "Musées"
- And the visitor renames the list "Musées" " "
- Then the lists are "Favoris, Musées"

### Scenario: A list keeps its name when another list has the new one

- Given no saved place on this device
- When the visitor makes the list "Musées"
- And the visitor makes the list "Restos"
- And the visitor renames the list "Restos" " musées "
- Then the lists are "Favoris, Musées, Restos"

### Scenario: Favoris keeps its name

- Given no saved place on this device
- When the visitor renames the list "Favoris" "Coups de cœur"
- Then the lists are "Favoris"

### Scenario: Renaming a list does not use it

- Given no saved place on this device
- When the visitor makes the list "Musées"
- And the visitor makes the list "Restos"
- And the visitor renames the list "Musées" "Expos"
- Then their places show "Favoris, Restos, Expos"

## Rule: A list takes one of ten pictograms and one of eight colours

### Scenario: The visitor changes the look of a list

- Given no saved place on this device
- When the visitor makes the list "Lectures"
- And the visitor gives the list "Lectures" the pictogram "book" and the colour "#2A5BD7"
- Then the list "Lectures" has the pictogram "book" and the colour "#2A5BD7"

### Scenario: A pictogram or a colour of another set is refused

- Given no saved place on this device
- When the visitor makes the list "Lectures"
- And the visitor gives the list "Lectures" the pictogram "rocket" and the colour "#000000"
- Then the list "Lectures" has the pictogram "star" and the colour "#E0862F"

## Rule: The visitor takes a place out of an opened list

### Scenario: The place stays in its other lists

- Given "Louvre" saved in "Favoris, Musées" on this device
- When the visitor takes "Louvre" out of the list "Musées"
- Then the list "Musées" holds no place
- And the list "Favoris" holds "Louvre"
- And the visitor is told "Louvre" was taken out of "Musées"

### Scenario: The place leaves its last list

- Given "Louvre" saved in "Musées" on this device
- When the visitor takes "Louvre" out of the list "Musées"
- Then the list "Musées" holds no place
- And the visitor is told the place left their places

### Scenario: The visitor undoes taking a place out

- Given "Louvre" saved in "Musées" on this device
- When the visitor takes "Louvre" out of the list "Musées"
- And the visitor undoes the last change
- Then the list "Musées" holds "Louvre"

## Rule: A list can be deleted, except Favoris

### Scenario: The visitor deletes a list

- Given "Louvre" saved in "Favoris, Musées" on this device
- When the visitor deletes the list "Musées"
- Then the lists are "Favoris"
- And the list "Favoris" holds "Louvre"
- And the visitor is told the list "Musées" was deleted

### Scenario: The visitor undoes deleting a list

- Given "Louvre" saved in "Favoris, Musées" on this device
- When the visitor deletes the list "Musées"
- And the visitor undoes the last change
- Then the lists are "Favoris, Musées"
- And the list "Musées" holds "Louvre"

### Scenario: Favoris cannot be deleted

- Given "Louvre" saved in "Favoris" on this device
- When the visitor deletes the list "Favoris"
- Then the list "Favoris" holds "Louvre"
- And the visitor is told nothing about their places

## Rule: A list can be hidden on the map

### Scenario: The visitor hides a list on the map

- Given "Louvre" saved in "Favoris, Musées" on this device
- When the visitor hides the list "Musées" on the map
- Then the list "Musées" is hidden on the map
- And the visitor is told "Musées" no longer shows on the map

### Scenario: The visitor shows a hidden list again

- Given "Louvre" saved in "Favoris, Musées" on this device
- When the visitor hides the list "Musées" on the map
- And the visitor shows the list "Musées" on the map
- Then the list "Musées" shows on the map
- And the visitor is told "Musées" shows on the map

### Scenario: A hidden list stays hidden when the visitor comes back

- Given "Louvre" saved in "Musées" on this device
- When the visitor hides the list "Musées" on the map
- And the visitor comes back to their places later
- Then the list "Musées" is hidden on the map

### Scenario: Hiding a list leaves the last change to undo

- Given no saved place on this device
- When the visitor touches the list "Favoris" for "Grand Palais"
- And the visitor hides the list "Favoris" on the map
- And the visitor undoes the last change
- Then the list "Favoris" holds no place
- And the list "Favoris" is hidden on the map

## Rule: A list received is added to their places

### Scenario: The visitor adds a list received

- Given "Grand Palais" saved in "Favoris" on this device
- When the visitor adds the list "Musées" received with "Louvre, Orsay"
- Then the lists are "Favoris, Musées"
- And the list "Musées" holds "Louvre, Orsay"
- And the visitor is told the list "Musées" was added

### Scenario: A list received keeps its look

- Given no saved place on this device
- When the visitor adds the list "Lectures" received as "book" in "#2A5BD7"
- Then the list "Lectures" has the pictogram "book" and the colour "#2A5BD7"

### Scenario: A list received comes right after Favoris

- Given "Louvre" saved in "Favoris, Musées, Parcs" on this device
- When the visitor adds the list "Cafés" received with "Flore"
- Then their places show "Favoris, Cafés, Musées, Parcs"

### Scenario: An empty list received is added

- Given no saved place on this device
- When the visitor adds the list "Musées" received with no place
- Then the list "Musées" holds no place
- And the visitor is told the list "Musées" was added

### Scenario: A place already saved joins the list received

- Given "Louvre" saved in "Favoris" on this device
- When the visitor adds the list "Musées" received with "Louvre"
- Then "Louvre" 0 m away is in "Favoris, Musées"

### Scenario: A list received under a name already taken is added apart

- Given "Louvre" saved in "Musées" on this device
- When the visitor adds the list " musées " received with "Orsay"
- Then the lists are "Favoris, Musées, musées (partagée)"
- And the list "Musées" holds "Louvre"
- And the list "musées (partagée)" holds "Orsay"
- And the visitor is told the list "musées (partagée)" was added

### Scenario: Favoris received is added apart

- Given "Louvre" saved in "Favoris" on this device
- When the visitor adds the list "Favoris" received with "Orsay"
- Then the lists are "Favoris, Favoris (partagée)"
- And the list "Favoris" holds "Louvre"

### Scenario: A long name received is cut to keep 40 characters

- Given "Louvre" saved in "Musées et jardins de la rive gauche" on this device
- When the visitor adds the list "Musées et jardins de la rive gauche" received with "Orsay"
- Then the lists are "Favoris, Musées et jardins de la rive gauche, Musées et jardins de la rive (partagée)"

### Scenario: A list received again adds the places it lacks

- Given "Louvre" saved in "Musées" on this device
- When the visitor adds the list "Musées" received with "Orsay"
- And the visitor adds the list "Musées" received with "Orsay, Rodin"
- Then the lists are "Favoris, Musées, Musées (partagée)"
- And the list "Musées (partagée)" holds "Rodin, Orsay"
- And the visitor is told the list "Musées (partagée)" was added

### Scenario: A list received is kept on this device

- Given no saved place on this device
- When the visitor adds the list "Musées" received with "Louvre"
- And the visitor comes back to their places later
- Then the list "Musées" holds "Louvre"

## Rule: A transfer adds lists without erasing anything

### Scenario: A list of a new name is added

- Given "Louvre" saved in "Favoris" on this device
- When the visitor adds a transfer where "Musées: Orsay, Rodin"
- Then the lists are "Favoris, Musées"
- And the list "Musées" holds "Orsay, Rodin"
- And the visitor is told 2 places were added

### Scenario: A list of a new name keeps its look

- Given no saved place on this device
- When the visitor adds a transfer of the list "Lectures" as "book" in "#2A5BD7"
- Then the list "Lectures" has the pictogram "book" and the colour "#2A5BD7"

### Scenario: A list of the same name receives the places it lacks

- Given "Louvre" saved in "Musées" on this device
- When the visitor adds a transfer where "MUSÉES: Louvre, Orsay"
- Then the lists are "Favoris, Musées"
- And the list "Musées" holds "Orsay, Louvre"
- And the visitor is told 1 place was added

### Scenario: A list of the same name keeps its look on this device

- Given "Louvre" saved in "Musées" on this device
- When the visitor adds a transfer of the list "Musées" as "book" in "#2A5BD7"
- Then the list "Musées" has the pictogram "star" and the colour "#E0862F"

### Scenario: Favoris received fills Favoris, whatever its name

- Given "Louvre" saved in "Favoris" on this device
- When the visitor adds a transfer whose Favoris, named "Favourites", hold "Orsay"
- Then the lists are "Favoris"
- And the list "Favoris" holds "Orsay, Louvre"

### Scenario: A place already saved is not doubled

- Given "Louvre" saved in "Favoris" on this device
- When the visitor adds a transfer where "Musées: Louvre 20 m away"
- Then "Louvre" 0 m away is in "Favoris, Musées"
- And the list "Musées" holds "Louvre"
- And the visitor is told their places were updated

### Scenario: A transfer already on this device changes nothing

- Given "Louvre" saved in "Musées" on this device
- When the visitor adds a transfer where "Musées: Louvre"
- Then the list "Musées" holds "Louvre"
- And the visitor is told everything was already there

### Scenario: A transfer that brings only shortcuts updates their places

- Given "Louvre" saved in "Musées" on this device
- When the visitor adds a transfer where "Musées: Louvre", with shortcuts
- Then the visitor is told their places were updated
