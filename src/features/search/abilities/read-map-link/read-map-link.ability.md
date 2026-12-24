# Feature: Read a pasted map link

> The visitor pastes a Google Maps or Apple Plans link in the search. Only the
> text of the link is read: nothing is asked of Google or Apple. A link to a
> place of the map opens that place; a link to another spot shows it as a shared
> position; a link to a view moves the map there.

## Background:

- Given these places to link to
  | id         | name            | other name   | latitude | longitude |
  | ---------- | --------------- | ------------ | -------- | --------- |
  | flore      | Café de Flore   |              | 48.85404 | 2.33263   |
  | eiffel     | Tour Eiffel     | Eiffel Tower | 48.85826 | 2.29450   |
  | gare-lyon  | Gare de Lyon    |              | 48.84430 | 2.37300   |
  | flore-nord | Fleurs de Flore |              | 48.88000 | 2.35000   |

## Rule: A link to a place of the map opens that place

> A place is the one linked when it bears every word of the link's name, with
> the tolerance of the search, and stands within 150 metres of the link's point.

### Scenario: The visitor pastes a Google Maps link to a place

- When the visitor pastes "https://www.google.com/maps/place/Caf%C3%A9+de+Flore,+172+Bd+Saint-Germain,+75006+Paris/@48.854,2.332,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d48.85404!4d2.33263"
- Then the link opens the place "flore"

### Scenario: The visitor pastes an Apple Plans link to a place

- When the visitor pastes "https://maps.apple.com/?ll=48.85404,2.33263&q=Caf%C3%A9%20de%20Flore"
- Then the link opens the place "flore"

### Scenario: The visitor pastes a new Apple Plans link to a place

- When the visitor pastes "https://maps.apple.com/place?coordinate=48.85404,2.33263&name=Caf%C3%A9%20de%20Flore"
- Then the link opens the place "flore"

### Scenario: The link names the place by another name

- When the visitor pastes "https://maps.apple.com/?ll=48.85830,2.29440&q=Eiffel%20Tower"
- Then the link opens the place "eiffel"

### Scenario: The link's point lies 140 metres from the place

- When the visitor pastes "https://maps.apple.com/?ll=48.84430,2.37490&q=Gare%20de%20Lyon"
- Then the link opens the place "gare-lyon"

### Scenario: A place of that name stands 300 metres away

- When the visitor pastes "https://maps.apple.com/?ll=48.85674,2.33263&q=Caf%C3%A9%20de%20Flore"
- Then the link gives a shared position at 48.85674, 2.33263 named "Café de Flore"

### Scenario: The place bears only some words of the name

- When the visitor pastes "https://maps.apple.com/?ll=48.88,2.35&q=Caf%C3%A9%20de%20Flore"
- Then the link gives a shared position at 48.88, 2.35 named "Café de Flore"

### Scenario: The link is written in the middle of a message

- When the visitor pastes "On se retrouve là : https://maps.apple.com/?ll=48.85404,2.33263&q=Caf%C3%A9%20de%20Flore à 20 h"
- Then the link opens the place "flore"

## Rule: A link to another spot shows a shared position

### Scenario: The place is missing from the map

- When the visitor pastes "https://www.google.com/maps/place/Chez+Gladines/@48.8271,2.3500,17z/data=!4m6!3m5!8m2!3d48.82712!4d2.35107"
- Then the link gives a shared position at 48.82712, 2.35107 named "Chez Gladines"

### Scenario: The link holds only coordinates

- When the visitor pastes "https://www.google.com/maps?q=48.85404,2.33263"
- Then the link gives a shared position at 48.85404, 2.33263 with no name

### Scenario: The link searches coordinates

- When the visitor pastes "https://www.google.com/maps/search/?api=1&query=48.8606,2.3376"
- Then the link gives a shared position at 48.8606, 2.3376 with no name

### Scenario: The link is a pin dropped in Google Maps

- When the visitor pastes "https://www.google.fr/maps/place/48%C2%B051'14.5%22N+2%C2%B019'57.5%22E/@48.854,2.332,17z"
- Then the link gives a shared position at 48.85403, 2.33264 with no name

### Scenario: The link gives an address and a point

- When the visitor pastes "https://maps.apple.com/?address=Place%20Bellecour,%2069002%20Lyon&ll=45.75778,4.83194"
- Then the link gives a shared position at 45.75778, 4.83194 named "Place Bellecour, 69002 Lyon"

### Scenario: The visitor pastes coordinates alone

- When the visitor pastes "48.8606, 2.3376"
- Then the link gives a shared position at 48.8606, 2.3376 with no name

## Rule: A link to a view moves the map there

### Scenario: The visitor pastes a link to a view

- When the visitor pastes "https://www.google.com/maps/@45.7578,4.8320,15z"
- Then the link moves the map to 45.7578, 4.832 at zoom level 15

## Rule: A link with a name and no point searches the name

### Scenario: The visitor pastes a Google Maps link to a name

- When the visitor pastes "https://www.google.com/maps?q=Caf%C3%A9+de+Flore"
- Then the link searches "Café de Flore"

### Scenario: The visitor pastes an Apple Plans link to a name

- When the visitor pastes "https://maps.apple.com/?q=Caf%C3%A9%20de%20Flore"
- Then the link searches "Café de Flore"

## Rule: A short link cannot be read without asking its service

### Scenario: The visitor pastes a short Google Maps link

- When the visitor pastes "https://maps.app.goo.gl/AbCdEf123"
- Then the link is short

### Scenario: The visitor pastes an old short Google Maps link

- When the visitor pastes "https://goo.gl/maps/AbCdEf123"
- Then the link is short

### Scenario: The visitor pastes a short Apple Plans link

- When the visitor pastes "https://maps.apple/p/AbCdEf123"
- Then the link is short

### Scenario: The visitor pastes a short link with a text

> The words that come with a short link say more than the link.

- When the visitor pastes "Café de Flore https://maps.app.goo.gl/AbCdEf123"
- Then the link searches "Café de Flore"

## Rule: Other texts are searched as they are

### Scenario: A geo link is not read

- When the visitor pastes "geo:48.85404,2.33263"
- Then the text is not a map link

### Scenario: A link to directions is not read

- When the visitor pastes "https://www.google.com/maps/dir/Caf%C3%A9+de+Flore/Tour+Eiffel"
- Then the text is not a map link

### Scenario: The coordinates are impossible

- When the visitor pastes "https://www.google.com/maps?q=120,2.33"
- Then the text is not a map link

### Scenario: The coordinates pasted alone are impossible

- When the visitor pastes "120.5, 2.3376"
- Then the text is not a map link

### Scenario: The link is not a map link

- When the visitor pastes "https://www.example.com/maps?q=48.85,2.33"
- Then the text is not a map link

## Rule: Enter opens what the link points to

### Scenario: The visitor presses Enter on a link to a place

- When the visitor presses Enter on "https://maps.apple.com/?ll=48.85404,2.33263&q=Caf%C3%A9%20de%20Flore"
- Then Enter opens the place "flore"

### Scenario: The visitor presses Enter on a link to a name

- When the visitor presses Enter on "https://maps.apple.com/?q=Caf%C3%A9%20de%20Flore"
- Then Enter searches "Café de Flore"

### Scenario: The visitor presses Enter on a short link

- When the visitor presses Enter on "https://maps.app.goo.gl/AbCdEf123"
- Then Enter does nothing

### Scenario: The visitor presses Enter on a short link with a text

- When the visitor presses Enter on "Café de Flore https://maps.app.goo.gl/AbCdEf123"
- Then Enter searches "Café de Flore"

### Scenario: The visitor presses Enter on another text

- When the visitor presses Enter on "café de flore"
- Then Enter searches "café de flore"

## Rule: A text shared to the app opens or searches at once

> The words that come with a short link say more than the link: they are searched.

### Scenario: The visitor shares a link to a place

- When the visitor shares "Café de Flore https://maps.apple.com/?ll=48.85404,2.33263&q=Caf%C3%A9%20de%20Flore" to the app
- Then the shared text opens the place "flore"

### Scenario: The visitor shares a link to another spot

- When the visitor shares "https://www.google.com/maps?q=48.85404,2.33263" to the app
- Then the shared text shows a shared position

### Scenario: The visitor shares a text without a link

- When the visitor shares "Café de Flore" to the app
- Then the app searches "Café de Flore"

### Scenario: The visitor shares a short link with a text

- When the visitor shares "Café de Flore https://maps.app.goo.gl/AbCdEf123" to the app
- Then the app searches "Café de Flore"

### Scenario: The visitor shares a short link alone

- When the visitor shares "https://maps.app.goo.gl/AbCdEf123" to the app
- Then the app says that the link is short
