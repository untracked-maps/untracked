# Feature: Show my places on the map

> The places the visitor saved stay on the map, each once, with the
> pictogram and the colour of one of its lists. The visitor can hide them
> all. While a category is chosen, only those of its list stay.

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
