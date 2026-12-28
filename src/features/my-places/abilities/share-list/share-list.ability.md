# Feature: Share a list

> The visitor sends one of their lists in a link. The link holds the list's
> name and look and its places: a place of the app by its identifier alone,
> a place found online whole. Whoever opens the link receives the list, or is
> told the link is incomplete when any part of it is missing. To move to
> another device, the visitor transfers all their lists and shortcuts in one
> link. To keep them safe, the visitor backs them up in a file, locked by a
> password if they wish, and restores it on any device: the file holds each
> place whole, so that none is lost when the app no longer knows it.

## Rule: A list travels in its link

### Scenario: The visitor shares a list of places of the app

- Given the app knows "Louvre, Orsay"
- And their list "Musées" holds "Louvre, Orsay"
- When the visitor shares the list "Musées"
- And someone opens its link
- Then they receive the list "Musées" with "Louvre, Orsay"

### Scenario: The look of the list travels with it

- Given the app knows "Louvre"
- And their list "Lectures" looks like "book" in "#2A5BD7"
- When the visitor shares the list "Lectures"
- And someone opens its link
- Then they receive the list "Lectures" as "book" in "#2A5BD7"

### Scenario: An empty list is shared

- Given the app knows "Louvre"
- And their list "Musées" holds no place
- When the visitor shares the list "Musées"
- And someone opens its link
- Then they receive the list "Musées" with no place

### Scenario: Opening a page without a list receives nothing

- Given the app knows "Louvre"
- When someone opens a link without a list
- Then they receive nothing

## Rule: A place of the app travels by its identifier alone

### Scenario: The link sends a place of the app by its identifier

- Given the app knows "Louvre"
- And their list "Musées" holds "Louvre"
- When the visitor shares the list "Musées"
- Then its link sends "Louvre" by its identifier alone

### Scenario: A place found online travels whole

- Given the app knows "Louvre"
- And their list "Musées" holds "Louvre, Musée Rodin"
- When the visitor shares the list "Musées"
- Then its link sends "Musée Rodin" whole
- And someone who opens its link receives the list "Musées" with "Louvre, Musée Rodin"

## Rule: The notes stay with the visitor

### Scenario: A list shared leaves the notes out

- Given the app knows "Louvre"
- And their list "Musées" holds "Louvre, Musée Rodin", each noted "Fermé le lundi"
- When the visitor shares the list "Musées"
- And someone opens its link
- Then they receive the list "Musées" with "Louvre, Musée Rodin"

### Scenario: A transfer carries the notes

- Given the app knows "Louvre"
- And their list "Musées" holds "Louvre, Musée Rodin", each noted "Fermé le lundi"
- When the visitor transfers their places
- And they open its link on another device
- Then every place they receive bears the note "Fermé le lundi"

## Rule: A link is refused whole when any part is missing

### Scenario: A link cut on the way is refused

- Given the app knows "Louvre"
- When someone opens a link of a list cut on the way
- Then they are told the link is incomplete

### Scenario: A place the app does not know is refused

- Given the app knows "Louvre"
- When someone opens a link of the list "Musées" that sends "Orsay" by its identifier
- Then they are told the link is incomplete

## Rule: A transfer carries every list and every shortcut

### Scenario: The visitor transfers their lists

- Given the app knows "Louvre, Orsay"
- And their list "Musées" holds "Louvre"
- And their list "Sorties" holds "Orsay, Musée Rodin"
- When the visitor transfers their places
- And they open its link on another device
- Then they receive the lists "Musées, Sorties"
- And the list "Sorties" they receive holds "Orsay, Musée Rodin"

### Scenario: Favoris travels as Favoris

- Given the app knows "Louvre"
- And their Favoris hold "Louvre"
- When the visitor transfers their places
- And they open its link on another device
- Then they receive Favoris with "Louvre"

### Scenario: The shortcuts travel with the lists

- Given the app knows "Louvre, Orsay"
- And their home is "Louvre"
- And their shortcut "Foot" leads to "Orsay"
- When the visitor transfers their places
- And they open its link on another device
- Then they receive the home "Louvre" and the shortcut "Foot" to "Orsay"

### Scenario: The categories the visitor added travel with the lists

- Given the app knows "Louvre"
- And their Favoris hold "Louvre"
- And they added the categories "bakeries, parks"
- When the visitor transfers their places
- And they open its link on another device
- Then they receive the categories "bakeries, parks"

### Scenario: A visitor with nothing saved has nothing to transfer

- Given the app knows "Louvre"
- And their Favoris hold no place
- When the visitor transfers their places
- Then there is no link to transfer

### Scenario: A transfer cut on the way is refused

- Given the app knows "Louvre"
- When someone opens a link of a transfer cut on the way
- Then they are told the transfer link is incomplete

## Rule: A backup keeps what a transfer carries

### Scenario: The visitor restores a backup of their lists

- Given the app knows "Louvre, Orsay"
- And their list "Musées" holds "Louvre"
- And their list "Sorties" holds "Orsay, Musée Rodin"
- When the visitor backs up their places on "2026-12-06"
- And they restore the backup on another device
- Then they receive the lists "Musées, Sorties"
- And the list "Sorties" they receive holds "Orsay, Musée Rodin"
- And they are told the backup was made on "2026-12-06"

### Scenario: The shortcuts are kept in the backup

- Given the app knows "Louvre, Orsay"
- And their home is "Louvre"
- And their shortcut "Foot" leads to "Orsay"
- When the visitor backs up their places on "2026-12-06"
- And they restore the backup on another device
- Then they receive the home "Louvre" and the shortcut "Foot" to "Orsay"

### Scenario: The categories the visitor added are kept in the backup

- Given the app knows "Louvre"
- And their Favoris hold "Louvre"
- And they added the categories "bakeries, parks"
- When the visitor backs up their places on "2026-12-06"
- And they restore the backup on another device
- Then they receive the categories "bakeries, parks"

### Scenario: A visitor with nothing saved has nothing to back up

- Given the app knows "Louvre"
- And their Favoris hold no place
- When the visitor backs up their places on "2026-12-06"
- Then there is no backup

## Rule: A backup gives back every place, even one the app no longer knows

### Scenario: A place left the app since the backup

- Given the app knows "Louvre, Orsay"
- And their list "Musées" holds "Louvre, Orsay"
- And their home is "Orsay"
- And their shortcut "Foot" leads to "Orsay"
- When the visitor backs up their places on "2026-12-06"
- And the app now knows "Louvre"
- And they restore the backup on another device
- Then the list "Musées" they receive holds "Louvre, Orsay"
- And they receive the home "Orsay" and the shortcut "Foot" to "Orsay"
- And they are told no place is missing

### Scenario: A place changed its name since the backup

- Given the app knows "Louvre, Orsay"
- And their list "Musées" holds "Louvre, Orsay"
- When the visitor backs up their places on "2026-12-06"
- And the app now names "Orsay" "Musée d'Orsay"
- And they restore the backup on another device
- Then the list "Musées" they receive holds "Louvre, Musée d'Orsay"

## Rule: An earlier backup, by identifiers alone, gives back what the app still knows

### Scenario: The places the app no longer knows are told

- Given the app knows "Louvre"
- When the visitor restores an earlier backup of "Musées" with "Louvre, Orsay, Orangerie" and the home "Orsay"
- Then the list "Musées" they receive holds "Louvre"
- And they are told 2 places are missing from "Musées, home"

### Scenario: An earlier backup whose places are all known misses nothing

- Given the app knows "Louvre, Orsay"
- When the visitor restores an earlier backup of "Musées" with "Louvre" and the home "Orsay"
- Then the list "Musées" they receive holds "Louvre"
- And they are told no place is missing

## Rule: A password locks the backup

### Scenario: The password opens the backup

- Given the app knows "Louvre"
- And their Favoris hold "Louvre"
- When the visitor backs up their places with the password "rue des Martyrs"
- And they restore the backup with the password "rue des Martyrs"
- Then they receive Favoris with "Louvre"

### Scenario: A locked backup asks for its password

- Given the app knows "Louvre"
- And their Favoris hold "Louvre"
- When the visitor backs up their places with the password "rue des Martyrs"
- And they restore the backup on another device
- Then they are asked for the password of the backup

### Scenario: A wrong password opens nothing

- Given the app knows "Louvre"
- And their Favoris hold "Louvre"
- When the visitor backs up their places with the password "rue des Martyrs"
- And they restore the backup with the password "rue de Rivoli"
- Then they are told the password is wrong

## Rule: Only a backup of 10 MB at most is restored

### Scenario: A file that is not a backup is refused

- Given the app knows "Louvre"
- When the visitor restores a file that is not a backup
- Then they are told the file is not a backup

### Scenario: A backup of 10 MB is restored

- Given the app knows "Louvre"
- And their Favoris hold "Louvre"
- When the visitor backs up their places on "2026-12-06"
- And they restore the backup as a file of 10000000 bytes
- Then they receive Favoris with "Louvre"

### Scenario: A backup over 10 MB is refused

- Given the app knows "Louvre"
- And their Favoris hold "Louvre"
- When the visitor backs up their places on "2026-12-06"
- And they restore the backup as a file of 10000001 bytes
- Then they are told the file is not a backup
