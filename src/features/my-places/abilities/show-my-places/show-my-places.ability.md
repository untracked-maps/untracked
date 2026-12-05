# Feature: Show my places on the map

> The places the visitor saved stay on the map, each once, with the
> pictogram and the colour of one of its lists. The visitor can hide them
> all, or the places of one list. While a category is chosen, only those of
> its list stay. While a list received in a link is open, its places show
> too, even when the visitor hides theirs.

## Rule: Each saved place shows once, with one of its lists

### Scenario: A place saved in one list

- Given the lists on this device
  | list    | used | places       |
  | ------- | ---- | ------------ |
  | Favoris |      | Grand Palais |
  | Musées  | 1    | Louvre       |
- Then the map shows my places "Grand Palais in Favoris, Louvre in Musées"

### Scenario: Favoris goes before the other lists

- Given the lists on this device
  | list    | used | places |
  | ------- | ---- | ------ |
  | Favoris | 1    | Louvre |
  | Musées  | 2    | Louvre |
- Then the map shows my places "Louvre in Favoris"

### Scenario: The list last used goes before the others

- Given the lists on this device
  | list    | used | places |
  | ------- | ---- | ------ |
  | Favoris |      |        |
  | Musées  | 1    | Louvre |
  | Restos  | 2    | Louvre |
- Then the map shows my places "Louvre in Restos"

### Scenario: A list kept without a use goes after the lists used

- Given the lists on this device
  | list    | used | places |
  | ------- | ---- | ------ |
  | Favoris |      |        |
  | Musées  |      | Louvre |
  | Restos  | 1    | Louvre |
- Then the map shows my places "Louvre in Restos"

### Scenario: The same place under another name close by shows once

- Given the lists on this device
  | list    | used | places                    |
  | ------- | ---- | ------------------------- |
  | Favoris |      | Grand Palais              |
  | Musées  | 1    | le Grand Palais 30 m away |
- Then the map shows my places "Grand Palais in Favoris"

### Scenario: No saved place

- Given the lists on this device
  | list    | used | places |
  | ------- | ---- | ------ |
  | Favoris |      |        |
- Then the map shows none of my places

## Rule: The visitor can hide their places on the map

### Scenario: The visitor hides their places

- Given the lists on this device
  | list    | used | places       |
  | ------- | ---- | ------------ |
  | Favoris |      | Grand Palais |
- When the visitor hides their places on the map
- Then the map shows none of my places

### Scenario: The visitor shows their places again

- Given the lists on this device
  | list    | used | places       |
  | ------- | ---- | ------------ |
  | Favoris |      | Grand Palais |
- When the visitor hides their places on the map
- And the visitor shows their places on the map
- Then the map shows my places "Grand Palais in Favoris"

## Rule: While a category is chosen, only my places of its list stay

### Scenario: A saved place in the list of the category

- Given the lists on this device
  | list    | used | places               |
  | ------- | ---- | -------------------- |
  | Favoris |      | Chez Camille, Louvre |
- When the visitor chooses a category listing "Chez Camille, Café de Flore"
- Then the map shows my places "Chez Camille in Favoris"

### Scenario: The same place close by in the list of the category

- Given the lists on this device
  | list    | used | places       |
  | ------- | ---- | ------------ |
  | Favoris |      | Chez Camille |
- When the visitor chooses a category listing "chez camille 30 m away"
- Then the map shows my places "Chez Camille in Favoris"

### Scenario: The category closes

- Given the lists on this device
  | list    | used | places               |
  | ------- | ---- | -------------------- |
  | Favoris |      | Chez Camille, Louvre |
- When the visitor chooses a category listing "Café de Flore"
- And the visitor closes the category
- Then the map shows my places "Chez Camille in Favoris, Louvre in Favoris"

## Rule: A saved place is not shown twice

### Scenario: The dot of a saved place gives way to it

- Given the lists on this device
  | list    | used | places       |
  | ------- | ---- | ------------ |
  | Favoris |      | Grand Palais |
- When the map shows the places "Grand Palais, Petit Palais"
- Then the other places shown are "Petit Palais"

### Scenario: The dots come back when my places are hidden

- Given the lists on this device
  | list    | used | places       |
  | ------- | ---- | ------------ |
  | Favoris |      | Grand Palais |
- When the visitor hides their places on the map
- And the map shows the places "Grand Palais, Petit Palais"
- Then the other places shown are "Grand Palais, Petit Palais"

## Rule: The visitor can hide one list on the map

### Scenario: The places of a hidden list leave the map

- Given the lists on this device
  | list    | used | places       | hidden |
  | ------- | ---- | ------------ | ------ |
  | Favoris |      | Grand Palais |        |
  | Musées  | 1    | Louvre       | yes    |
- Then the map shows my places "Grand Palais in Favoris"

### Scenario: A place of a hidden list stays with a list shown

- Given the lists on this device
  | list    | used | places | hidden |
  | ------- | ---- | ------ | ------ |
  | Favoris |      | Louvre | yes    |
  | Musées  | 1    | Louvre |        |
- Then the map shows my places "Louvre in Musées"

### Scenario: A place goes when all its lists are hidden

- Given the lists on this device
  | list    | used | places | hidden |
  | ------- | ---- | ------ | ------ |
  | Favoris |      | Louvre | yes    |
  | Musées  | 1    | Louvre | yes    |
- Then the map shows none of my places

### Scenario: A hidden list stays hidden while a category is chosen

- Given the lists on this device
  | list    | used | places | hidden |
  | ------- | ---- | ------ | ------ |
  | Favoris |      |        |        |
  | Musées  | 1    | Louvre | yes    |
- When the visitor chooses a category listing "Louvre"
- Then the map shows none of my places

## Rule: The places of a list received show while it is open

### Scenario: A list received shows its places with my places

- Given the lists on this device
  | list    | used | places |
  | ------- | ---- | ------ |
  | Favoris |      | Louvre |
- When the visitor opens a list "Cafés" received with "Flore, Procope"
- Then the map shows my places "Flore in the list received Cafés, Procope in the list received Cafés, Louvre in Favoris"

### Scenario: A place already saved shows once, with the list received

- Given the lists on this device
  | list    | used | places |
  | ------- | ---- | ------ |
  | Favoris |      | Louvre |
- When the visitor opens a list "Musées" received with "Louvre 20 m away"
- Then the map shows my places "Louvre in the list received Musées"

### Scenario: A list received shows when my places are hidden

- Given the lists on this device
  | list    | used | places |
  | ------- | ---- | ------ |
  | Favoris |      | Louvre |
- When the visitor hides their places on the map
- And the visitor opens a list "Cafés" received with "Flore"
- Then the map shows my places "Flore in the list received Cafés"

### Scenario: The places of a list received leave the map with it

- Given the lists on this device
  | list    | used | places |
  | ------- | ---- | ------ |
  | Favoris |      | Louvre |
- When the visitor opens a list "Cafés" received with "Flore"
- And the visitor closes the list received
- Then the map shows my places "Louvre in Favoris"

## Rule: The search knows every saved place, with one of its lists, even off the map

### Scenario: The search tells the list of each saved place

- Given the lists on this device
  | list    | used | places               |
  | ------- | ---- | -------------------- |
  | Favoris |      | Grand Palais, Louvre |
  | Musées  | 1    | Louvre, Orsay        |
- Then the search knows my places "Grand Palais in Favoris, Louvre in Favoris, Orsay in Musées"

### Scenario: The search knows the places of a hidden list

- Given the lists on this device
  | list    | used | places       | hidden |
  | ------- | ---- | ------------ | ------ |
  | Favoris |      | Grand Palais |        |
  | Musées  | 1    | Louvre       | yes    |
- Then the search knows my places "Grand Palais in Favoris, Louvre in Musées"

### Scenario: The search knows my places hidden on the map

- Given the lists on this device
  | list    | used | places       |
  | ------- | ---- | ------------ |
  | Favoris |      | Grand Palais |
- When the visitor hides their places on the map
- Then the search knows my places "Grand Palais in Favoris"
