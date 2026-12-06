# Feature: Share a list

> The visitor sends one of their lists in a link. The link holds the list's
> name and look and its places: a place of the app by its identifier alone,
> a place found online whole. Whoever opens the link receives the list, or is
> told the link is incomplete when any part of it is missing. To move to
> another device, the visitor transfers all their lists and shortcuts in one
> link.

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

### Scenario: A visitor with nothing saved has nothing to transfer

- Given the app knows "Louvre"
- And their Favoris hold no place
- When the visitor transfers their places
- Then there is no link to transfer

### Scenario: A transfer cut on the way is refused

- Given the app knows "Louvre"
- When someone opens a link of a transfer cut on the way
- Then they are told the transfer link is incomplete
