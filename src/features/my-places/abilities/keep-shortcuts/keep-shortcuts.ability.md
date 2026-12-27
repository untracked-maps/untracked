# Feature: Keep shortcuts

> The visitor reaches the places they go to often in one gesture: Maison,
> Travail, and shortcuts of their own, each with a name and an icon. A
> shortcut takes a place, an address or any spot of the map, chosen in the
> search or from its sheet. The shortcuts are kept on this device and never
> leave it.

## Rule: At first, Maison and Travail wait for an address

### Scenario: The visitor has no shortcut yet

- Given no shortcut on this device
- Then the shortcuts are "Maison: none, Travail: none"

## Rule: Touching a shortcut without an address waits for one

### Scenario: The visitor gives Maison an address from the search

- Given no shortcut on this device
- When the visitor asks an address for "Maison"
- And the visitor picks "12 Rue de Rivoli"
- Then the shortcuts are "Maison: 12 Rue de Rivoli, Travail: none"
- And the visitor is told "Maison" is "12 Rue de Rivoli"

### Scenario: The visitor is asked to type the address

- Given no shortcut on this device
- When the visitor asks an address for "Travail"
- Then the visitor is told to type the address of "Travail"

### Scenario: A district does not become a shortcut

- Given no shortcut on this device
- When the visitor asks an address for "Maison"
- And the visitor picks the district "Paris 8e"
- And the visitor picks "12 Rue de Rivoli"
- Then the shortcuts are "Maison: 12 Rue de Rivoli, Travail: none"

### Scenario: The visitor gives up

- Given no shortcut on this device
- When the visitor asks an address for "Maison"
- And the visitor gives up
- And the visitor picks "12 Rue de Rivoli"
- Then the shortcuts are "Maison: none, Travail: none"

### Scenario: A place chosen without asking changes no shortcut

- Given no shortcut on this device
- When the visitor picks "12 Rue de Rivoli"
- Then the shortcuts are "Maison: none, Travail: none"

## Rule: From a place's sheet, Maison or Travail takes the place

### Scenario: The visitor makes a place Maison

- Given no shortcut on this device
- When the visitor touches "Maison" for "Grand Palais"
- Then the shortcuts are "Maison: Grand Palais, Travail: none"
- And the visitor is told "Maison" is "Grand Palais"

### Scenario: Another place replaces Maison, and the visitor can undo it

- Given the shortcuts "Maison: Grand Palais" on this device
- When the visitor touches "Maison" for "Panthéon"
- Then the shortcuts are "Maison: Panthéon, Travail: none"
- And the visitor is told "Maison" is "Panthéon", and can undo it

### Scenario: The visitor undoes a replaced Maison

- Given the shortcuts "Maison: Grand Palais" on this device
- When the visitor touches "Maison" for "Panthéon"
- And the visitor undoes the last shortcut change
- Then the shortcuts are "Maison: Grand Palais, Travail: none"

### Scenario: Touching Maison again on its place takes it out

- Given the shortcuts "Maison: Grand Palais" on this device
- When the visitor touches "Maison" for "Grand Palais"
- Then the shortcuts are "Maison: none, Travail: none"
- And the visitor is told "Maison" was taken out, and can undo it

### Scenario: The same place is Maison and Travail

- Given the shortcuts "Maison: Grand Palais" on this device
- When the visitor touches "Travail" for "Grand Palais"
- Then the shortcuts are "Maison: Grand Palais, Travail: Grand Palais"

## Rule: A shortcut of their own takes a name and an icon, then an address

### Scenario: The visitor makes a shortcut of their own

- Given no shortcut on this device
- When the visitor names a new shortcut "Foot" with the icon "sport"
- And the visitor picks "Stade Charléty"
- Then the shortcuts are "Maison: none, Travail: none, Foot (sport): Stade Charléty"
- And the visitor is told "Foot" was added

### Scenario: The visitor is asked to type its address and choose it

- Given no shortcut on this device
- When the visitor names a new shortcut "Foot" with the icon "sport"
- Then the visitor is told to type and choose the address of "Foot"

### Scenario: A shortcut without a name is not made

- Given no shortcut on this device
- When the visitor names a new shortcut " " with the icon "sport"
- And the visitor picks "Stade Charléty"
- Then the shortcuts are "Maison: none, Travail: none"

### Scenario: A name keeps its first 30 characters

- Given no shortcut on this device
- When the visitor names a new shortcut "Chez ma grand-mère à la campagne" with the icon "family"
- And the visitor picks "Mairie de Sceaux"
- Then the shortcuts are "Maison: none, Travail: none, Chez ma grand-mère à la campag (family): Mairie de Sceaux"

### Scenario: Two shortcuts can share a name

- Given the shortcuts "Foot (sport): Stade Charléty" on this device
- When the visitor names a new shortcut "Foot" with the icon "sport"
- And the visitor picks "Parc des Princes"
- Then the shortcuts are "Maison: none, Travail: none, Foot (sport): Stade Charléty, Foot (sport): Parc des Princes"

### Scenario: Thirty shortcuts of their own at most

- Given 30 shortcuts of their own on this device
- When the visitor names a new shortcut "Foot" with the icon "sport"
- And the visitor picks "Stade Charléty"
- Then the visitor has 30 shortcuts of their own

## Rule: From a place's sheet, a shortcut of their own takes the place at once

### Scenario: The visitor adds a place to the shortcuts

- Given no shortcut on this device
- When the visitor adds "Grand Palais" to the shortcuts as "Expos" with the icon "leisure"
- Then the shortcuts are "Maison: none, Travail: none, Expos (leisure): Grand Palais"
- And the visitor is told "Expos" was added

### Scenario: The icon proposed follows the place's type

- Then the icons proposed for these types are
  | type       | icon      |
  | ---------- | --------- |
  | stadium    | sport     |
  | restaurant | food      |
  | pharmacy   | health    |
  | townhall   | paperwork |
  | station    | transport |
  | museum     | other     |
  |            | other     |

## Rule: The visitor changes a shortcut

### Scenario: The visitor changes its name and icon

- Given the shortcuts "Foot (sport): Stade Charléty" on this device
- When the visitor changes "Foot" into "Rugby" with the icon "nature"
- Then the shortcuts are "Maison: none, Travail: none, Rugby (nature): Stade Charléty"

### Scenario: An empty name keeps the former one

- Given the shortcuts "Foot (sport): Stade Charléty" on this device
- When the visitor changes "Foot" into "" with the icon "nature"
- Then the shortcuts are "Maison: none, Travail: none, Foot (nature): Stade Charléty"

### Scenario: The visitor changes its address

- Given the shortcuts "Foot (sport): Stade Charléty" on this device
- When the visitor asks a new address for "Foot"
- And the visitor picks "Parc des Princes"
- Then the shortcuts are "Maison: none, Travail: none, Foot (sport): Parc des Princes"
- And the visitor is told "Foot" is "Parc des Princes", and can undo it

### Scenario: The visitor is asked to type its new address

- Given the shortcuts "Foot (sport): Stade Charléty" on this device
- When the visitor asks a new address for "Foot"
- Then the visitor is told to type the address of "Foot"

## Rule: The visitor deletes a shortcut and can undo it

### Scenario: The visitor deletes a shortcut of their own

- Given the shortcuts "Foot (sport): Stade Charléty" on this device
- When the visitor deletes "Foot"
- Then the shortcuts are "Maison: none, Travail: none"
- And the visitor is told "Foot" was taken out, and can undo it

### Scenario: The visitor undoes the deletion

- Given the shortcuts "Foot (sport): Stade Charléty" on this device
- When the visitor deletes "Foot"
- And the visitor undoes the last shortcut change
- Then the shortcuts are "Maison: none, Travail: none, Foot (sport): Stade Charléty"

### Scenario: Changing another shortcut leaves nothing to undo

- Given the shortcuts "Foot (sport): Stade Charléty, Judo (sport): Gymnase" on this device
- When the visitor deletes "Foot"
- Then the last shortcut change can be undone
- When the visitor changes "Judo" into "Rugby" with the icon "sport"
- Then no shortcut change can be undone

### Scenario: Maison deleted waits for an address again

- Given the shortcuts "Maison: Grand Palais" on this device
- When the visitor deletes "Maison"
- Then the shortcuts are "Maison: none, Travail: none"
- And the visitor is told "Maison" was taken out, and can undo it

### Scenario: Nothing is left to undo

- Given the shortcuts "Maison: Grand Palais" on this device
- When the visitor undoes the last shortcut change
- Then the shortcuts are "Maison: Grand Palais, Travail: none"

## Rule: The shortcuts stay on this device

### Scenario: The shortcuts are kept

- Given no shortcut on this device
- When the visitor touches "Maison" for "Grand Palais"
- Then the shortcuts kept on this device are "Maison: Grand Palais, Travail: none"

### Scenario: Nothing is kept when the device is full

- Given a device that cannot keep shortcuts
- When the visitor touches "Maison" for "Grand Palais"
- Then the shortcuts are "Maison: none, Travail: none"
- And the visitor is told the shortcut could not be saved

### Scenario: A device that cannot read them starts without any

- Given a device that cannot read shortcuts
- Then the shortcuts are "Maison: none, Travail: none"

## Rule: Two tabs open together keep each other's shortcuts

### Scenario: Maison given in one tab and Travail in the other are both kept

- Given no shortcut on this device
- When the visitor asks an address for "Travail"
- And another tab makes "Grand Palais" "Maison"
- And the visitor picks "Panthéon"
- Then the shortcuts are "Maison: Grand Palais, Travail: Panthéon"
- And the shortcuts kept on this device are "Maison: Grand Palais, Travail: Panthéon"

### Scenario: A shortcut given in another tab shows at once

- Given the shortcuts "Travail: Panthéon" on this device
- Then the shortcuts are "Maison: none, Travail: Panthéon"
- When another tab makes "Grand Palais" "Maison"
- Then the shortcuts are "Maison: Grand Palais, Travail: Panthéon"

### Scenario: Undoing after another tab changed the shortcuts erases nothing

- Given the shortcuts "Maison: Louvre" on this device
- When the visitor touches "Maison" for "Panthéon"
- And another tab makes "Grand Palais" "Travail"
- And the visitor undoes the last shortcut change
- Then the shortcuts are "Maison: Panthéon, Travail: Grand Palais"

## Rule: A transfer adds shortcuts without replacing any

### Scenario: Maison and Travail received fill the ones not set

- Given the shortcuts "Maison: Grand Palais" on this device
- When the visitor adds the shortcuts "Maison: Panthéon, Travail: Louvre" received
- Then the shortcuts are "Maison: Grand Palais, Travail: Louvre"

### Scenario: A shortcut of their own received is added

- Given no shortcut on this device
- When the visitor adds the shortcuts "Foot (sport): Stade Charléty" received
- Then the shortcuts are "Maison: none, Travail: none, Foot (sport): Stade Charléty"

### Scenario: A shortcut of the same name keeps the one of this device

- Given the shortcuts "Foot (sport): Stade Charléty" on this device
- When the visitor adds the shortcuts "FOOT (nature): Parc Monceau, Salle (other): Gymnase" received
- Then the shortcuts are "Maison: none, Travail: none, Foot (sport): Stade Charléty, Salle (other): Gymnase"

### Scenario: The shortcuts received stop at 30 of their own

- Given 29 shortcuts of their own on this device
- When the visitor adds the shortcuts "Foot (sport): Stade Charléty, Salle (other): Gymnase" received
- Then the visitor has 30 shortcuts of their own

### Scenario: The shortcuts a transfer will add are known before adding it

- Given the shortcuts "Maison: Grand Palais, Foot (sport): Stade Charléty" on this device
- Then the shortcuts "Maison: Panthéon, Travail: Louvre, Foot (sport): Parc Monceau, Salle (other): Gymnase" received would add "Maison: none, Travail: Louvre, Salle (other): Gymnase"
