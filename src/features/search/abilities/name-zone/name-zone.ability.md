# Feature: Name a zone in a search

> The visitor adds a zone to what they look for: "pharmacie 11e", "café près de
> bastille". The zones are the 20 arrondissements of Paris and the stations. The
> search then tells what the visitor looks for, and where: a zone it knows, or a
> place it does not know, written after « à », « près de » or « dans », or their
> English words.

## Background:

- Given these arrondissements
  | name                     | postcode | longitude | latitude |
  | ------------------------ | -------- | --------- | -------- |
  | Paris 1er Arrondissement | 75001    | 2.3364    | 48.8625  |
  | Paris 11e Arrondissement | 75011    | 2.3801    | 48.8590  |
- And these stations
  | name         | longitude | latitude |
  | ------------ | --------- | -------- |
  | Gare de Lyon | 2.3730    | 48.8443  |
  | Bastille     | 2.3690    | 48.8531  |
  | Commerce     | 2.2934    | 48.8446  |
  | Saint-Michel | 2.3442    | 48.8536  |

## Rule: An arrondissement is named by its number, its postcode, or « paris » and its number

### Scenario: The visitor writes the number of the arrondissement

- When the visitor searches "pharmacie 11e"
- Then the search looks for "pharmacie" in "Paris 11e Arrondissement"

### Scenario: The visitor writes the number with an accent

- When the visitor searches "pharmacie 11ème"
- Then the search looks for "pharmacie" in "Paris 11e Arrondissement"

### Scenario: The visitor writes the first arrondissement

- When the visitor searches "pharmacie 1er"
- Then the search looks for "pharmacie" in "Paris 1er Arrondissement"

### Scenario: The visitor writes the postcode

- When the visitor searches "pharmacie 75011"
- Then the search looks for "pharmacie" in "Paris 11e Arrondissement"

### Scenario: The visitor writes « paris » and the number

- When the visitor searches "pharmacie paris 11"
- Then the search looks for "pharmacie" in "Paris 11e Arrondissement"

### Scenario: The visitor writes the word arrondissement

- When the visitor searches "pharmacie 11e arrondissement"
- Then the search looks for "pharmacie" in "Paris 11e Arrondissement"

### Scenario: The visitor writes the number in English

- When the visitor searches "pharmacy 11th"
- Then the search looks for "pharmacy" in "Paris 11e Arrondissement"

### Scenario: The visitor writes the number in letters

- When the visitor searches "pharmacie onzième"
- Then the search names no zone

### Scenario: The visitor writes the postcode of no arrondissement

- When the visitor searches "pharmacie 75116"
- Then the search names no zone

## Rule: A station is named in full, « gare » and « station » aside

### Scenario: The visitor writes the name of a station

- When the visitor searches "pharmacie gare de lyon"
- Then the search looks for "pharmacie" in "Gare de Lyon"

### Scenario: The visitor writes « station » before its name

- When the visitor searches "pharmacie station bastille"
- Then the search looks for "pharmacie" in "Bastille"

### Scenario: The visitor writes the name of a station in short

- When the visitor searches "crêperie st michel"
- Then the search looks for "crêperie" in "Saint-Michel"

### Scenario: The visitor writes part of the name of a station

- When the visitor searches "pizza saint"
- Then the search names no zone

## Rule: The zone is written at the end or at the start

### Scenario: The visitor writes the zone first

- When the visitor searches "11e pizza"
- Then the search looks for "pizza" in "Paris 11e Arrondissement"

## Rule: The words that join what and where are left out

### Scenario: The visitor looks in an arrondissement

- When the visitor searches "pharmacie dans le 11e"
- Then the search looks for "pharmacie" in "Paris 11e Arrondissement"

### Scenario: The visitor looks in an arrondissement, in English

- When the visitor searches "pharmacy in the 11e"
- Then the search looks for "pharmacy" in "Paris 11e Arrondissement"

### Scenario: The visitor looks near a station

- When the visitor searches "café près de bastille"
- Then the search looks for "café" in "Bastille"

## Rule: A search that starts with a street names no zone

### Scenario: The visitor writes a street named after a station

- When the visitor searches "rue de la bastille"
- Then the search names no zone

## Rule: A station is named even when a place bears every word typed

### Scenario: A café bears the name of a station

- Given a place named "Café du Commerce"
- When the visitor searches "café du commerce"
- Then the search looks for "café" in "Commerce"

## Rule: A place the search does not know is named after « à », « près de » or « dans »

### Scenario: The visitor looks for bakeries in another town

- When the visitor searches "boulangerie à saint-malo"
- Then the search looks for "boulangerie" in the unknown place "saint-malo"

### Scenario: The visitor looks for bakeries in another town, in English

- When the visitor searches "bakery in saint-malo"
- Then the search looks for "bakery" in the unknown place "saint-malo"

### Scenario: The visitor writes the town with no joining word

- When the visitor searches "boulangerie saint-malo"
- Then the search names no zone

### Scenario: The visitor writes the name of a café

- When the visitor searches "café de flore"
- Then the search names no zone

### Scenario: The visitor writes only « paris »

- When the visitor searches "pizza paris"
- Then the search names no zone
