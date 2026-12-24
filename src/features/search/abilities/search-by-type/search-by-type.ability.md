# Feature: Search by category

> The visitor names a category of places, such as "boulangerie", "pharmacies",
> "dab" or "the nearest pharmacy", in English or in French, or presses one of
> the chips under the search field. The places of that category in the visible
> map are listed, 25 at most, the nearest to its centre first, and marked on the
> map. The list follows the map once the visitor stops moving it. A category
> gathers one kind of place or more: the parks and the gardens are one category.

## Rule: A category is named by its words, in English or in French

### Scenario: The visitor types a category in French

- When the visitor types "boulangerie"
- Then the search field offers the category "bakeries"

### Scenario: The visitor types a category in the plural, in English

- When the visitor types "pharmacies"
- Then the search field offers the category "pharmacies"

### Scenario: The visitor types neither accents nor capitals

- When the visitor types "hopital"
- Then the search field offers the category "hospitals"

### Scenario: The visitor names a category among filler words

- When the visitor types "pharmacie la plus proche"
- Then the search field offers the category "pharmacies"

### Scenario: The visitor types an everyday word

- When the visitor types "dab"
- Then the search field offers the category "cash-machines"

### Scenario: The visitor types what they need

- When the visitor types "colis"
- Then the search field offers the category "post-offices"

### Scenario: Two words say another category than each alone

- When the visitor types "bar à vin"
- Then the search field offers the category "bars"

### Scenario: The visitor types the name of a place

- When the visitor types "boulangerie garcia"
- Then the search field offers no category

## Rule: The first category that holds every word typed is offered

### Scenario: A word of two categories names the first

- When the visitor types "station"
- Then the search field offers the category "metro"

### Scenario: A second word names the other

- When the visitor types "station service"
- Then the search field offers the category "fuel"

### Scenario: A category of the row comes before the others

- Given the row of categories shows "cafes, charging"
- When the visitor types "station"
- Then the search field offers the category "charging"

### Scenario: The other categories keep their order

- Given the row of categories shows "cafes"
- When the visitor types "station"
- Then the search field offers the category "metro"

## Rule: A category is also named by the name the visitor gave it

### Scenario: The visitor types the name given to a category

- Given the visitor named the category "cafes" "Mes repairs"
- When the visitor types "repairs"
- Then the search field offers the category "cafes"

### Scenario: The original words still name it

- Given the visitor named the category "cafes" "Mes repairs"
- When the visitor types "café"
- Then the search field offers the category "cafes"

## Rule: Mes lieux is offered for its words alone

### Scenario: The visitor types « favoris »

- When the visitor types "favoris"
- Then the search field offers the category "my-places"

### Scenario: The visitor types « mes lieux »

- When the visitor types "mes lieux"
- Then the search field offers the category "my-places"

### Scenario: The visitor types « my places »

- When the visitor types "my places"
- Then the search field offers the category "my-places"

### Scenario: Mes lieux comes before the places of worship, being first in the row

- When the visitor types "lieux"
- Then the search field offers the category "my-places"

### Scenario: The places of worship keep their own words

- When the visitor types "lieux de culte"
- Then the search field offers the category "places-of-worship"

### Scenario: Mes lieux is not offered with a moment

- When the visitor types "favoris ouverts ce soir"
- Then the search field offers no category

### Scenario: Mes lieux is not offered with a criterion

- When the visitor types "favoris avec terrasse"
- Then the search field offers no category

### Scenario: Mes lieux is not offered in a zone

- Given the zone search reads "favoris" in the zone "Paris 11e Arrondissement"
- When the visitor types "favoris 11e"
- Then the search field offers no category

### Scenario: Mes lieux is named by the name the visitor gave it

- Given the visitor named the category "my-places" "Mes coins"
- When the visitor types "coins"
- Then the search field offers the category "my-places"

## Rule: The search field offers as examples the requests that name a category, while no place is recent

### Scenario: The visitor opens the search field with no recent place

- Given no recent place
- When the search field offers the examples "métro le plus proche, boulangerie garcia"
- Then the examples offered are "métro le plus proche"

### Scenario: The visitor opens the search field with a recent place

- Given a recent place
- When the search field offers the examples "métro le plus proche, boulangerie garcia"
- Then no example is offered

### Scenario: The visitor clears the recent places

- Given a recent place
- When the search field offers the examples "métro le plus proche, boulangerie garcia"
- And the visitor clears the recent places
- Then the examples offered are "métro le plus proche"

### Scenario: An example names a category and a moment

- Given no recent place
- When the search field offers the examples "boulangerie ouverte dimanche"
- Then the examples offered are "boulangerie ouverte dimanche"

### Scenario: An example names a category, a moment and a zone

- Given no recent place
- And the zone search reads "restaurant ouvert demain" in the zone "Paris 8e Arrondissement"
- When the search field offers the examples "restaurant ouvert demain dans le 8e"
- Then the examples offered are "restaurant ouvert demain dans le 8e"

## Rule: The places nearest to the centre of the visible map come first

### Background:

- Given these places around the map
  | name               | kind     | longitude | latitude |
  | ------------------ | -------- | --------- | -------- |
  | Pharmacie Centrale | pharmacy | 2.3523    | 48.8566  |
  | Boulangerie Pons   | bakery   | 2.4480    | 48.9090  |
  | Boulangerie Noel   | bakery   | 2.3540    | 48.8570  |

### Scenario: The visitor looks for bakeries in the centre of Paris

- When the visitor looks for "bakeries"
- Then the first place listed is "Boulangerie Noel"

### Scenario: The visitor looks from the north-east of Paris

- Given the map is centred at longitude 2.45 and latitude 48.91
- When the visitor looks for "bakeries"
- Then the first place listed is "Boulangerie Pons"

### Scenario: The map is told where the places listed stand

- When the visitor looks for "bakeries"
- Then the map is told to show 1 place, the first at 48.857, 2.354

## Rule: A category lists the places of each of its kinds

### Scenario: The visitor looks for parks and gardens

- Given these places around the map
  | name                 | kind   | longitude | latitude |
  | -------------------- | ------ | --------- | -------- |
  | Square du Temple     | park   | 2.3610    | 48.8640  |
  | Jardin des Tuileries | garden | 2.3270    | 48.8635  |
- When the visitor looks for "parks"
- Then 2 places are listed

## Rule: The places listed stand in the visible map, 25 at most

### Scenario: Many bakeries are near

- Given 30 places of kind "bakery" around the centre of the map
- When the visitor looks for "bakeries"
- Then 25 places are listed

### Scenario: Few hospitals are near

- Given these places around the map
  | name                | kind     | longitude | latitude |
  | ------------------- | -------- | --------- | -------- |
  | Hôtel-Dieu          | hospital | 2.3490    | 48.8550  |
  | Hôpital Saint-Louis | hospital | 2.3690    | 48.8740  |
  | Hôpital Avicenne    | hospital | 2.4300    | 48.9150  |
- When the visitor looks for "hospitals"
- Then 2 places are listed

### Scenario: No garden is near

- Given these places around the map
  | name                 | kind   | longitude | latitude |
  | -------------------- | ------ | --------- | -------- |
  | Jardin des Tuileries | garden | 2.3270    | 48.8635  |
- And the map is centred at longitude 2.45 and latitude 48.91
- When the visitor looks for "parks"
- Then the visitor is told that no such place is near

## Rule: The Métro lists 8 stations of the visible map, one per name

### Scenario: Many stations are near

- Given 12 places of kind "station" around the centre of the map
- When the visitor looks for "metro"
- Then 8 places are listed

### Scenario: A station drawn twice is listed once, at its nearest point

- Given these places around the map
  | name      | kind    | longitude | latitude |
  | --------- | ------- | --------- | -------- |
  | Opéra     | station | 2.3600    | 48.8566  |
  | Madeleine | station | 2.3540    | 48.8566  |
  | Opéra     | station | 2.3530    | 48.8566  |
- When the visitor looks for "metro"
- Then the stations listed are "Opéra at 2.353, Madeleine at 2.354"

## Rule: While a category is chosen, the map shows only its places

### Background:

- Given these places around the map
  | name               | kind     | longitude | latitude |
  | ------------------ | -------- | --------- | -------- |
  | Pharmacie Centrale | pharmacy | 2.3523    | 48.8566  |
  | Boulangerie Pons   | bakery   | 2.3600    | 48.8570  |
  | Boulangerie Noel   | bakery   | 2.3540    | 48.8570  |
  | Opéra              | station  | 2.3530    | 48.8566  |

### Scenario: The visitor looks for bakeries

- When the visitor looks for "bakeries"
- Then the map pins "Boulangerie Noel, Boulangerie Pons"
- And the other places of the map are hidden

### Scenario: The visitor looks for the Métro

- When the visitor looks for "metro"
- Then the map pins no place
- And the other places of the map stay

### Scenario: The visitor closes the list

- Given the visitor looks for "bakeries"
- When the visitor closes the list
- Then the map pins no place
- And the other places of the map stay

## Rule: The first 5 stations of the Métro tell their departures

### Scenario: Eight stations are near

- Given 8 places of kind "station" around the centre of the map
- When the visitor looks for "metro"
- Then the departures are told for "station 0, station 1, station 2, station 3, station 4"

## Rule: The list follows the map once the visitor stops moving it, without moving it again

### Background:

- Given these places around the map
  | name             | kind   | longitude | latitude |
  | ---------------- | ------ | --------- | -------- |
  | Boulangerie Noel | bakery | 2.3540    | 48.8570  |
  | Boulangerie Pons | bakery | 2.4480    | 48.9090  |

### Scenario: The visitor moves the map to the north-east

- Given the visitor looks for "bakeries"
- When the visitor stops moving the map at longitude 2.45 and latitude 48.91
- Then the first place listed is "Boulangerie Pons"
- And the map is not told to move

### Scenario: The visitor closes the list, then moves the map

- Given the visitor looks for "bakeries"
- And the visitor closes the list
- When the visitor stops moving the map at longitude 2.45 and latitude 48.91
- Then no place is listed

## Rule: A name entered lists its places from the nearest, 40 at most

### Scenario: Many pharmacies bear the name

- Given 55 places of kind "pharmacy" around the centre of the map
- When the visitor lists the places named "pharmacie"
- Then 40 places are listed

### Scenario: The map is framed on the first 6 places

- Given 10 places of kind "bakery" around the centre of the map
- When the visitor lists the places named "boulangerie"
- Then the map is told to show 6 places, the first at 48.8566, 2.3522

## Rule: The places of a name come from the visitor when they stand near the centre of the map

### Background:

- Given these places around the map
  | name             | kind   | longitude | latitude |
  | ---------------- | ------ | --------- | -------- |
  | Boulangerie Noel | bakery | 2.3540    | 48.8570  |
  | Boulangerie Pons | bakery | 2.3600    | 48.8600  |

### Scenario: The visitor stands near the centre of the map

- Given the visitor is located at longitude 2.3600 and latitude 48.8600
- When the visitor lists the places named "boulangerie"
- Then the first place listed is "Boulangerie Pons"
- And the places are ordered from the visitor
- And the map is told to show 3 places, the first at 48.8600, 2.3600

### Scenario: The visitor stands far from the centre of the map

- Given the visitor is located at longitude 2.45 and latitude 48.91
- When the visitor lists the places named "boulangerie"
- Then the first place listed is "Boulangerie Noel"
- And the places are ordered from the centre of the map
- And the map is told to show 2 places, the first at 48.8570, 2.3540

## Rule: The list of a name does not follow the map

### Scenario: The visitor moves the map to the north-east

- Given these places around the map
  | name             | kind   | longitude | latitude |
  | ---------------- | ------ | --------- | -------- |
  | Boulangerie Noel | bakery | 2.3540    | 48.8570  |
  | Boulangerie Pons | bakery | 2.4480    | 48.9090  |
- When the visitor lists the places named "boulangerie", then stops moving the map at longitude 2.45 and latitude 48.91
- Then the first place listed is "Boulangerie Noel"

## Rule: The visitor knows how the search goes

### Scenario: The places cannot be loaded

- Given the places around the map cannot be loaded
- When the visitor looks for "bakeries"
- Then the visitor is told that the list is unavailable

## Rule: A filter keeps the places that say yes, and sets apart those that say nothing

### Background:

- Given these places, their terrace and their opening, around the map
  | name        | kind | terrace | opening |
  | ----------- | ---- | ------- | ------- |
  | Café Soleil | cafe | yes     | closed  |
  | Café Cave   | cafe | no      | open    |
  | Café Muet   | cafe |         |         |
  | Bar Lune    | bar  | yes     | open    |

### Scenario: The visitor keeps the cafés with a terrace

- When the visitor looks for "cafes" with the filter "terrace"
- Then the places listed are "Café Soleil"
- And 1 place is set apart

### Scenario: The visitor keeps the cafés open now

- When the visitor looks for "cafes" open now
- Then the places listed are "Café Cave"
- And 1 place is set apart

### Scenario: The visitor keeps the cafés open now with a terrace

- When the visitor looks for "cafes" open now with the filter "terrace"
- Then no place is kept
- And 1 place is set apart

## Rule: Another category keeps the moment chosen, and drops the other filters

### Background:

- Given these places, their terrace and their opening, around the map
  | name        | kind | terrace | opening |
  | ----------- | ---- | ------- | ------- |
  | Café Soleil | cafe | yes     | open    |
  | Bar Lune    | bar  | yes     | open    |
  | Bar Noir    | bar  | no      | closed  |

### Scenario: The visitor goes from the cafés to the bars

- Given the visitor looks for "cafes" open now with the filter "terrace"
- When the visitor goes to the category "bars"
- Then the places listed are "Bar Lune"
- And no filter but the moment is chosen

### Scenario: The visitor closes the list, then opens it again

- Given the visitor looks for "cafes" open now
- When the visitor closes the list and opens the category "bars"
- Then the places listed are "Bar Lune, Bar Noir"

## Rule: A category named with a zone is offered in that zone

### Scenario: The visitor names a category and an arrondissement

- Given the zone search reads "pharmacie" in the zone "Paris 11e Arrondissement"
- When the visitor types "pharmacie 11e"
- Then the search field offers the category "pharmacies" in "Paris 11e Arrondissement"

### Scenario: The visitor names a category and a place the search does not know

- Given the zone search reads "boulangerie" in the unknown place "saint-malo"
- When the visitor types "boulangerie à saint-malo"
- Then the search field offers the category "bakeries" around the map, the place "saint-malo" being unknown

### Scenario: The visitor names a category with filler words only

- Given the zone search reads "pharmacie" in the unknown place "chez moi"
- When the visitor types "pharmacie près de chez moi"
- Then the search field offers the category "pharmacies"

### Scenario: The visitor names a place in a zone

- Given the zone search reads "café colibri" in the zone "Paris 11e Arrondissement"
- When the visitor types "café colibri 11e"
- Then the search field offers no category

## Rule: A category chosen in a zone lists its places in the frame of the zone, from its centre

### Background:

- Given these places around the map
  | name                | kind     | longitude | latitude |
  | ------------------- | -------- | --------- | -------- |
  | Pharmacie Voltaire  | pharmacy | 2.3790    | 48.8580  |
  | Pharmacie Oberkampf | pharmacy | 2.3805    | 48.8592  |
  | Pharmacie du Louvre | pharmacy | 2.3364    | 48.8625  |

### Scenario: The places of the zone are listed from its centre

- When the visitor looks for "pharmacies" in a zone centred at longitude 2.3801 and latitude 48.8590
- Then the first place listed is "Pharmacie Oberkampf"
- And 2 places are listed

### Scenario: The map is framed on the zone

- When the visitor looks for "pharmacies" in a zone centred at longitude 2.3801 and latitude 48.8590
- Then the map is told to frame the zone
- And the map is not told to move

### Scenario: The list of a zone does not follow the map

- When the visitor looks for "pharmacies" in a zone centred at longitude 2.3801 and latitude 48.8590, then stops moving the map far from it
- Then the first place listed is "Pharmacie Oberkampf"

## Rule: A moment typed with a category is understood at the time of Paris

### Background:

- Given it is Wednesday at "15:00" in Paris

### Scenario: The visitor asks for the places open now

- When the visitor types "pharmacie ouverte"
- Then the search field offers the category "pharmacies" open now

### Scenario: A day without an hour means at some time of that day

- When the visitor types "boulangerie ouverte dimanche"
- Then the search field offers the category "bakeries" open on Sunday

### Scenario: Today without an hour means until the end of the day

- When the visitor types "boulangerie mercredi"
- Then the search field offers the category "bakeries" open on Wednesday

### Scenario: A part of the day gives its hour

- When the visitor types "pizzeria ouverte ce soir"
- Then the search field offers the category "restaurants" open today at "20:00"

### Scenario: A day and an hour

- When the visitor types "bar ouvert demain à 21h30"
- Then the search field offers the category "bars" open tomorrow at "21:30"

### Scenario: A day after an English word

- When the visitor types "bakery on sunday"
- Then the search field offers the category "bakeries" open on Sunday

### Scenario: An hour of the afternoon in English

- When the visitor types "restaurant tomorrow at 8pm"
- Then the search field offers the category "restaurants" open tomorrow at "20:00"

### Scenario: An hour passed by less than 3 hours means now

- When the visitor types "café 13h"
- Then the search field offers the category "cafes" open now

### Scenario: An hour passed by 3 hours or more means tomorrow

- When the visitor types "café 9h"
- Then the search field offers the category "cafes" open tomorrow at "09:00"

### Scenario: An hour of the night belongs to the day before

- When the visitor types "bar samedi 2h"
- Then the search field offers the category "bars" open on Sunday at "02:00"

### Scenario: The evening asked once it has begun means now

- Given it is Wednesday at "23:30" in Paris
- When the visitor types "bar ce soir"
- Then the search field offers the category "bars" open now

### Scenario: The « à » of an hour names no place

- Given the zone search reads "pharmacie ouverte" in the unknown place "21h"
- When the visitor types "pharmacie ouverte à 21h"
- Then the search field offers the category "pharmacies" open today at "21:00"

### Scenario: A moment and a zone

- Given the zone search reads "restaurant ouvert demain" in the zone "Paris 8e Arrondissement"
- When the visitor types "restaurant ouvert demain dans le 8e"
- Then the search field offers the category "restaurants" open tomorrow, in "Paris 8e Arrondissement"

### Scenario: A word of a category stays a word of that category

- When the visitor types "boîte de nuit"
- Then the search field offers the category "nightclubs"

### Scenario: A word of another category is a moment

- When the visitor types "pharmacie de nuit"
- Then the search field offers the category "pharmacies" open today at "23:00"

### Scenario: A word left over names no category

- When the visitor types "boulangerie dimanche montmartre"
- Then the search field offers no category

## Rule: The criteria typed with a category choose its filters

### Scenario: The visitor asks for a terrace

- When the visitor types "café avec terrasse"
- Then the search field offers the category "cafes" with the filters "terrace"

### Scenario: The visitor asks for a terrace in English

- When the visitor types "bar with a terrace"
- Then the search field offers the category "bars" with the filters "terrace"

### Scenario: The « à » of « à emporter » names no place

- Given the zone search reads "café" in the unknown place "emporter"
- When the visitor types "café à emporter"
- Then the search field offers the category "cafes" with the filters "takeaway"

### Scenario: The visitor asks for several criteria

- When the visitor types "restaurant végétarien accessible en fauteuil"
- Then the search field offers the category "restaurants" with the filters "vegetarian, wheelchair"

### Scenario: The visitor asks for vegetarian places without a category

- When the visitor types "veggie"
- Then the search field offers the category "restaurants" with the filters "vegetarian"

### Scenario: The visitor asks for a wheelchair access

- When the visitor types "restaurant pmr"
- Then the search field offers the category "restaurants" with the filters "wheelchair"

## Rule: A cuisine, or vegan, names the restaurants that serve it

### Scenario: The visitor names a cuisine alone

- When the visitor types "italien"
- Then the search field offers the category "restaurants" serving "italian"

### Scenario: The visitor names restaurants and a cuisine

- When the visitor types "restaurants japonais"
- Then the search field offers the category "restaurants" serving "japanese"

### Scenario: The visitor asks for vegan restaurants

- When the visitor types "restaurant vegan"
- Then the search field offers the category "restaurants" serving "vegan"

### Scenario: The visitor asks for vegan restaurants with another word

- When the visitor types "végétalien"
- Then the search field offers the category "restaurants" serving "vegan"

### Scenario: A cuisine our places do not tell names nothing

- When the visitor types "sushi"
- Then the search field offers no category

### Scenario: A cuisine with another category names nothing

- When the visitor types "bar italien"
- Then the search field offers no category

## Rule: A category chosen from the search field lists its places with what was typed

### Background:

- Given these places, their cuisine, their terrace and their opening, around the map
  | name           | kind       | cuisine | terrace | opening |
  | -------------- | ---------- | ------- | ------- | ------- |
  | Trattoria Roma | restaurant | italian | yes     | open    |
  | Osteria Nera   | restaurant | italian | no      | closed  |
  | Bistrot Paul   | restaurant | french  | yes     | open    |
  | Café Soleil    | cafe       |         | yes     | open    |

### Scenario: The visitor chooses restaurants of a cuisine

- When the visitor chooses from the search field the category "restaurants" serving "italian"
- Then the places listed are "Trattoria Roma, Osteria Nera"

### Scenario: The visitor chooses restaurants open now

- When the visitor chooses from the search field the category "restaurants" open now
- Then the places listed are "Trattoria Roma, Bistrot Paul"

### Scenario: The visitor chooses restaurants with a terrace

- When the visitor chooses from the search field the category "restaurants" with the filters "terrace"
- Then the places listed are "Trattoria Roma, Bistrot Paul"
