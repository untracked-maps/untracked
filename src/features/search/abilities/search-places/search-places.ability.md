# Feature: Search places

> The visitor types the name of a place, even with a typo or only its beginning.
> The best-known places that bear the name come first, the nearest when they are
> equally known. The visitor chooses one, and the map shows it at street level.

## Rule: A place is found by its name, even misspelt or cut short

### Background:

- Given these places to search
  | name            | fame |
  | --------------- | ---- |
  | Tour Eiffel     | 99   |
  | Grand Palais    | 90   |
  | Arc de Triomphe | 95   |
  | Musée d'Orsay   | 92   |
  | Musée du Louvre | 98   |

### Scenario: The visitor misspells a name

- When the visitor searches for "tour eifel"
- Then the first place found is "Tour Eiffel"

### Scenario: The visitor swaps two letters

- When the visitor searches for "tuor eiffel"
- Then the first place found is "Tour Eiffel"

### Scenario: The visitor types the beginning of a name

- When the visitor searches for "grnd palai"
- Then the first place found is "Grand Palais"

### Scenario: The visitor misspells the beginning of a name

- When the visitor searches for "arc de triomf"
- Then the first place found is "Arc de Triomphe"

### Scenario: The visitor types neither accents nor apostrophes

- When the visitor searches for "musee dorsay"
- Then the first place found is "Musée d'Orsay"

## Rule: A place is found by the usual abbreviations, in the name typed or in its own

### Background:

- Given these places to search
  | name                          | fame |
  | ----------------------------- | ---- |
  | Église Saint-Germain-des-Prés | 80   |
  | St Germain Café               | 0    |
  | Église Notre-Dame-de-Lorette  | 60   |
  | Porte de Saint-Cloud          | 0    |
  | Grand Palais                  | 90   |
  | La Grande Épicerie            | 50   |
  | Boulevard Voltaire Fleurs     | 0    |

### Scenario: The visitor abbreviates "saint"

- When the visitor searches for "st germain des pres"
- Then the first place found is "Église Saint-Germain-des-Prés"

### Scenario: The name itself is abbreviated

- When the visitor searches for "saint germain cafe"
- Then the first place found is "St Germain Café"

### Scenario: The visitor abbreviates "notre dame"

- When the visitor searches for "nd de lorette"
- Then the first place found is "Église Notre-Dame-de-Lorette"

### Scenario: The visitor abbreviates two words

- When the visitor searches for "pte de st cloud"
- Then the first place found is "Porte de Saint-Cloud"

### Scenario: The visitor abbreviates "grand"

- When the visitor searches for "gd palais"
- Then the first place found is "Grand Palais"

### Scenario: The visitor abbreviates "grande"

- When the visitor searches for "gde epicerie"
- Then the first place found is "La Grande Épicerie"

### Scenario: An abbreviation out of the list is not spelt out

- When the visitor searches for "bvd voltaire"
- Then the visitor is told that no place is named "bvd voltaire"

## Rule: A brand is found by its nickname

### Background:

- Given these places to search
  | name        |
  | ----------- |
  | McDonald's  |
  | Burger King |
  | Tour Eiffel |

### Scenario: The visitor types "mcdo"

- When the visitor searches for "mcdo"
- Then the first place found is "McDonald's"

### Scenario: The visitor types "macdo"

- When the visitor searches for "macdo"
- Then the first place found is "McDonald's"

### Scenario: The visitor types "mcdonalds"

- When the visitor searches for "mcdonalds"
- Then the first place found is "McDonald's"

### Scenario: The visitor types "bk"

- When the visitor searches for "bk"
- Then the first place found is "Burger King"

## Rule: A place is found by its other names, and shown by its own

### Background:

- Given these places to search
  | name            | other names                | fame |
  | --------------- | -------------------------- | ---- |
  | Centre Pompidou | Beaubourg                  | 0    |
  | Tour Eiffel     | Eiffel Tower, エッフェル塔 | 99   |
  | Musée du Louvre |                            | 98   |

### Scenario: The visitor types another name

- When the visitor searches for "beaubourg"
- Then the first place found is "Centre Pompidou"

### Scenario: The visitor types the name in another language

- When the visitor searches for "eiffel tower"
- Then the first place found is "Tour Eiffel"

### Scenario: A place bearing the name comes before a place bearing it as another name

- Given these places to search
  | name            | other names | fame |
  | --------------- | ----------- | ---- |
  | Centre Pompidou | Beaubourg   | 0    |
  | Beaubourg       |             | 0    |
- When the visitor searches for "beaubourg"
- Then the first place found is "Beaubourg"

### Scenario: Enter lists the places of another name too

- Given these places to search
  | name            | other names | longitude | latitude |
  | --------------- | ----------- | --------- | -------- |
  | Centre Pompidou | Beaubourg   | 2.3522    | 48.8606  |
  | Beaubourg       |             | 2.36      | 48.83    |
  | Beaubourk       |             | 2.30      | 48.85    |
- When the visitor enters "beaubourg"
- Then "Beaubourg, Centre Pompidou" are listed under "beaubourg"

## Rule: Joined letters are written in full

### Background:

- Given these places to search
  | name             |
  | ---------------- |
  | Weißbier Stube   |
  | Smørrebrød Kafé  |
  | Le Bœuf Couronné |
  | Łódź Bistro      |

### Scenario: The visitor writes ß in full

- When the visitor searches for "weissbier"
- Then the first place found is "Weißbier Stube"

### Scenario: The visitor writes ø in full

- When the visitor searches for "smorrebrod"
- Then the first place found is "Smørrebrød Kafé"

### Scenario: The visitor writes œ in full

- When the visitor searches for "boeuf couronne"
- Then the first place found is "Le Bœuf Couronné"

### Scenario: The visitor writes ł in full

- When the visitor searches for "lodz"
- Then the first place found is "Łódź Bistro"

### Scenario: The visitor types the joined letter

- When the visitor searches for "weißbier"
- Then the first place found is "Weißbier Stube"

## Rule: A famous place comes before a lesser-known namesake

### Background:

- Given these places to search
  | name                | fame |
  | ------------------- | ---- |
  | Élysée Beauté       | 0    |
  | Palais de l'Élysée  | 96   |
  | Parking Tour Eiffel | 0    |
  | Tour Eiffel         | 99   |

### Scenario: A beauty salon is named after the Élysée

- When the visitor searches for "elysee"
- Then the first place found is "Palais de l'Élysée"

### Scenario: A car park is named after the Eiffel Tower

- When the visitor searches for "tour eiffel"
- Then the place found after it is "Parking Tour Eiffel"

## Rule: Among namesakes, the nearest to the centre of the map comes first

### Background:

- Given these places to search
  | name               | house number | street                | postal code | longitude | latitude |
  | ------------------ | ------------ | --------------------- | ----------- | --------- | -------- |
  | Boulangerie Garcia | 12           | Rue de Tolbiac        | 75013       | 2.36      | 48.83    |
  | Boulangerie Garcia | 97           | Rue de Paris          | 75019       | 2.44      | 48.90    |
  | Boulangerie Garcia | 8            | Passage Saint-Jacques | 75004       | 2.25      | 48.87    |

### Scenario: Three bakeries bear the same name

- Given the visitor looks at the map around longitude 2.45 and latitude 48.91
- When the visitor searches for "boulangerie garcia"
- Then the first place found stands in "Rue de Paris"

### Scenario: The visitor looks from the other side of Paris

- Given the visitor looks at the map around longitude 2.24 and latitude 48.87
- When the visitor searches for "boulangerie garcia"
- Then the first place found stands in "Passage Saint-Jacques"

## Rule: Every word typed must match

### Scenario: No place bears every word

- Given these places to search
  | name            |
  | --------------- |
  | Musée du Louvre |
  | Tour Eiffel     |
- When the visitor searches for "musee eiffel"
- Then the visitor is told that no place is named "musee eiffel"

## Rule: The visitor sees at most seven places

### Scenario: Many places bear the name

- Given 9 places to search named "Pharmacie du Marché"
- When the visitor searches for "pharmacie"
- Then 7 places are found

## Rule: Enter with no line chosen lists every place of that name

### Background:

- Given these places to search
  | name               | longitude | latitude |
  | ------------------ | --------- | -------- |
  | Boulangerie Garcia | 2.36      | 48.83    |
  | Boulangerie Garcia | 2.44      | 48.90    |
  | Boulangerie Garcia | 2.25      | 48.87    |
  | Boulangerie Garcio | 2.30      | 48.85    |
  | Musée d'Orsay      | 2.3266    | 48.86    |

### Scenario: Three bakeries bear the name

- When the visitor enters "boulangerie garcia"
- Then 3 places named "Boulangerie Garcia" are listed under "boulangerie garcia"

### Scenario: The visitor presses Enter before the suggestions show

- When the visitor types "boulangerie garcia" and enters it at once
- Then 3 places named "Boulangerie Garcia" are listed under "boulangerie garcia"

### Scenario: Only the places bearing every word typed are listed

- When the visitor enters "garcia"
- Then 3 places named "Boulangerie Garcia" are listed under "garcia"

### Scenario: The visitor enters a name and a zone

- Given the zone search reads "boulangerie garcia" in a zone centred at longitude 2.40 and latitude 48.87
- When the visitor enters "boulangerie garcia 11e"
- Then 2 places named "Boulangerie Garcia" are listed under "boulangerie garcia 11e"
- And the list starts from the centre of the zone

### Scenario: A single place of that name stands in the zone

- Given the zone search reads "boulangerie garcia" in a zone centred at longitude 2.22 and latitude 48.87
- When the visitor enters "boulangerie garcia 15e"
- Then "Boulangerie Garcia" opens

## Rule: A name borne by shops of one kind far apart offers to show them all

### Background:

- Given these places to search
  | name            | kind             | longitude | latitude |
  | --------------- | ---------------- | --------- | -------- |
  | Fournil du Coin | bakery           | 2.30      | 48.85    |
  | Fournil du Coin | bakery           | 2.35      | 48.86    |
  | FOURNIL DU COIN | bakery           | 2.40      | 48.87    |
  | Le Central      | bar              | 2.30      | 48.83    |
  | Le Central      | bar              | 2.38      | 48.84    |
  | Le Central      | bakery           | 2.33      | 48.88    |
  | Le Voisin       | bar              | 2.300     | 48.85    |
  | Le Voisin       | bar              | 2.305     | 48.85    |
  | Le Mélange      | bar              | 2.31      | 48.86    |
  | Le Mélange      | bakery           | 2.39      | 48.86    |
  | Saint-Joseph    | place-of-worship | 2.30      | 48.85    |
  | Saint-Joseph    | place-of-worship | 2.35      | 48.86    |
  | Saint-Joseph    | place-of-worship | 2.40      | 48.87    |
  | Comète City     | supermarket      | 2.30      | 48.85    |
  | Comète Market   | supermarket      | 2.40      | 48.87    |
  | Le Solitaire    | bar              | 2.30      | 48.85    |

### Scenario: Three bakeries of a chain stand apart

- When the visitor searches for "fournil du coin"
- Then the visitor is offered to show the places named "Fournil du Coin"

### Scenario: The kind of most of the places is enough

- When the visitor searches for "le central"
- Then the visitor is offered to show the places named "Le Central"

### Scenario: No kind gathers most of the places

- When the visitor searches for "le melange"
- Then the visitor is not offered to show the places of a name

### Scenario: The places stand within 500 metres of each other

- When the visitor searches for "le voisin"
- Then the visitor is not offered to show the places of a name

### Scenario: The places are places of worship

- When the visitor searches for "saint joseph"
- Then the visitor is not offered to show the places of a name

### Scenario: Names that only begin alike are not grouped

- When the visitor searches for "comete"
- Then the visitor is not offered to show the places of a name

### Scenario: A single place bears the name

- When the visitor searches for "le solitaire"
- Then the visitor is not offered to show the places of a name

### Scenario: The first suggestion is an address

- Given the first suggestion for "fournil du coin" is the address "12 Rue du Fournil"
- When the visitor searches for "fournil du coin"
- Then the visitor is not offered to show the places of a name

### Scenario: The text names a category

- Given the text "fournil du coin" names the category "bakeries"
- When the visitor searches for "fournil du coin"
- Then the visitor is not offered to show the places of a name

## Rule: A place found by a typo alone stays listed when a single place bears every word

### Scenario: One bakery bears the name, another is found by a typo

- Given these places to search
  | name               |
  | ------------------ |
  | Boulangerie Garcia |
  | Boulangerie Garcio |
- When the visitor enters "garcia"
- Then 2 places are listed under "garcia"

## Rule: Enter opens a category, an address or a single place instead of a list

### Background:

- Given these places to search
  | name               | longitude | latitude |
  | ------------------ | --------- | -------- |
  | Boulangerie Garcia | 2.36      | 48.83    |
  | Boulangerie Garcia | 2.44      | 48.90    |
  | Musée d'Orsay      | 2.3266    | 48.86    |

### Scenario: The text names a category

- Given the text "pharmacie" names the category "pharmacies"
- When the visitor enters "pharmacie"
- Then the category "pharmacies" opens

### Scenario: The first suggestion is an address that no two places bear

- Given the first suggestion for "12 rue de tolbiac" is the address "12 Rue de Tolbiac"
- When the visitor enters "12 rue de tolbiac"
- Then "12 Rue de Tolbiac" opens

### Scenario: A single place bears the name

- When the visitor enters "musee dorsay"
- Then "Musée d'Orsay" opens

### Scenario: No place bears the name

- When the visitor enters "xyzzy"
- Then nothing happens on Enter

## Rule: Enter takes the first place found when the visitor chooses an end of a trip

### Background:

- Given these places to search
  | name               | longitude | latitude |
  | ------------------ | --------- | -------- |
  | Boulangerie Garcia | 2.36      | 48.85    |
  | Boulangerie Garcia | 2.44      | 48.90    |
  | Musée d'Orsay      | 2.3266    | 48.86    |

### Scenario: Several places bear the name

- When the visitor takes the first place for "boulangerie garcia"
- Then "Boulangerie Garcia" at longitude 2.36 is taken

### Scenario: The visitor presses Enter before the places are found

- When the visitor types "musee dorsay" and takes the first place at once
- Then "Musée d'Orsay" at longitude 2.3266 is taken

### Scenario: No place is found

- When the visitor takes the first place for "xyzzy"
- Then no place is taken

## Rule: The visitor knows how the search goes

### Background:

- Given these places to search
  | name            |
  | --------------- |
  | Musée du Louvre |
  | Tour Eiffel     |

### Scenario: The query is too short

- When the visitor searches for "t"
- Then nothing is searched

### Scenario: The places have not arrived yet

- Given the places to search are on their way
- When the visitor searches for "louvre"
- Then the visitor is told that the search is on its way

### Scenario: The places cannot be loaded

- Given the places to search cannot be loaded
- When the visitor searches for "louvre"
- Then the visitor is told that the search is unavailable

### Scenario: The places missed are asked again for the next text

- Given the places to search cannot be loaded for the first text
- When the visitor searches for "louvre" then for "eiffel"
- Then the first place found is "Tour Eiffel"

## Rule: The places found online join the places the app knows

### Background:

- Given these places to search
  | name             | kind    | longitude | latitude |
  | ---------------- | ------- | --------- | -------- |
  | Grand Palais     | museum  | 2.3125    | 48.8661  |
  | Vivienne Fleurs  | florist | 2.3390    | 48.8670  |
  | Galerie Vivianne | clothes | 2.3500    | 48.8600  |

### Scenario: A place the app knows is shown once

- Given the online search knows these places
  | name         | kind   | longitude | latitude |
  | ------------ | ------ | --------- | -------- |
  | Grand Palais | museum | 2.3127    | 48.8662  |
- When the visitor searches for "grand palais"
- Then the places found are "Grand Palais"

### Scenario: A namesake far from the place the app knows is shown too

- Given the online search knows these places
  | name         | kind   | longitude | latitude |
  | ------------ | ------ | --------- | -------- |
  | Grand Palais | museum | 2.3300    | 48.8661  |
- When the visitor searches for "grand palais"
- Then the places found are "Grand Palais, Grand Palais"

### Scenario: The places found online come after the places of the app that bear every word

- Given the online search knows these places
  | name             | kind       | longitude | latitude |
  | ---------------- | ---------- | --------- | -------- |
  | Galerie Vivienne | attraction | 2.3392    | 48.8665  |
- When the visitor searches for "vivienne"
- Then the places found are "Vivienne Fleurs, Galerie Vivianne, Galerie Vivienne"

### Scenario: The places found online come first when the app finds the name only misspelt

- Given the online search knows these places
  | name             | kind       | longitude | latitude |
  | ---------------- | ---------- | --------- | -------- |
  | Galerie Vivienne | attraction | 2.3392    | 48.8665  |
- When the visitor searches for "galerie vivienne"
- Then the places found are "Galerie Vivienne, Galerie Vivianne"

### Scenario: The visitor sees at most seven places

- Given 5 places to search named "Pharmacie du Marché"
- And the online search knows 4 places named "Pharmacie de la Gare"
- When the visitor searches for "pharmacie"
- Then 7 places are found

### Scenario: A place found online very far away is left out when the app finds the name

- Given the online search knows these places
  | name         | kind   | longitude | latitude |
  | ------------ | ------ | --------- | -------- |
  | Grand Palais | museum | -71.2100  | 46.8100  |
- When the visitor searches for "grand palais"
- Then the places found are "Grand Palais"

### Scenario: A place found online very far away is kept when the app has no data there

- Given the app has no data around the centre of the map
- And the online search knows these places
  | name         | kind   | longitude | latitude |
  | ------------ | ------ | --------- | -------- |
  | Grand Palais | museum | -71.2100  | 46.8100  |
- When the visitor searches for "grand palais"
- Then the places found are "Grand Palais, Grand Palais"

### Scenario: A place found online very far away is kept when the app does not find the name

- Given the online search knows these places
  | name            | kind       | longitude | latitude |
  | --------------- | ---------- | --------- | -------- |
  | Petit Champlain | attraction | -71.2030  | 46.8120  |
- When the visitor searches for "petit champlain"
- Then the places found are "Petit Champlain"

## Rule: Nothing is asked online for a category or a zone

### Background:

- Given these places to search
  | name                | kind     |
  | ------------------- | -------- |
  | Pharmacie du Marché | pharmacy |
- And the online search knows these places
  | name                 | kind     | longitude | latitude |
  | -------------------- | -------- | --------- | -------- |
  | Pharmacie de la Gare | pharmacy | 2.3700    | 48.8400  |

### Scenario: The text names a category

- Given the text "pharmacie" names the category "pharmacies"
- When the visitor searches for "pharmacie"
- Then the places found are "Pharmacie du Marché"

### Scenario: The text names a zone

- Given the zone search reads "pharmacie" in a zone centred at longitude 2.40 and latitude 48.87
- When the visitor searches for "pharmacie 11e"
- Then the visitor is told that 1 place is found in the zone

## Rule: The visitor is told how many places Enter finds in the zone

### Background:

- Given these places to search
  | name               | longitude | latitude |
  | ------------------ | --------- | -------- |
  | Boulangerie Garcia | 2.36      | 48.83    |
  | Boulangerie Garcia | 2.44      | 48.90    |
  | Boulangerie Garcia | 2.25      | 48.87    |

### Scenario: Two places of that name stand in the zone

- Given the zone search reads "boulangerie garcia" in a zone centred at longitude 2.40 and latitude 48.87
- When the visitor searches for "boulangerie garcia 11e"
- Then the visitor is told that 2 places are found in the zone

### Scenario: A single place of that name stands in the zone searched

- Given the zone search reads "boulangerie garcia" in a zone centred at longitude 2.22 and latitude 48.87
- When the visitor searches for "boulangerie garcia 15e"
- Then the visitor is told that 1 place is found in the zone

### Scenario: No place of that name stands in the zone

- Given the zone search reads "boulangerie garcia" in a zone centred at longitude 2.10 and latitude 48.87
- When the visitor searches for "boulangerie garcia 16e"
- Then the visitor is told that no place is named "boulangerie garcia 16e"

## Rule: The visitor waits only while no place is shown

### Background:

- Given these places to search
  | name         |
  | ------------ |
  | Grand Palais |

### Scenario: The app finds the name before the online search answers

- Given the online search answers in 2 seconds
- When the visitor searches for "grand palais"
- Then until the online answer, the places found are "Grand Palais"

### Scenario: The app does not find the name

- Given the online search answers in 2 seconds
- When the visitor searches for "petit palais"
- Then until the online answer, the visitor is told that the search is on its way

## Rule: The online search is given up after 4 seconds where the app has data, 10 seconds elsewhere

### Background:

- Given these places to search
  | name         |
  | ------------ |
  | Grand Palais |
- And the online search knows these places
  | name         | kind   | longitude | latitude |
  | ------------ | ------ | --------- | -------- |
  | Petit Palais | museum | 2.3140    | 48.8660  |

### Scenario: The online search does not answer in 4 seconds

- Given the online search answers in 5 seconds
- When the visitor searches for "palais"
- Then the places found are "Grand Palais"
- And the visitor is told that the online search is unavailable

### Scenario: The online search refuses the search

- Given the online search refuses every search
- When the visitor searches for "palais"
- Then the places found are "Grand Palais"
- And the visitor is told that the online search is unavailable

### Scenario: The online search fails and the app finds nothing

- Given the online search refuses every search
- When the visitor searches for "louvre"
- Then the visitor is told that no place is named "louvre", and that the online search is unavailable

### Scenario: Where the app has no data, the online search is given 10 seconds

- Given the app has no data around the centre of the map
- And the online search answers in 5 seconds
- When the visitor searches for "palais"
- Then the places found are "Grand Palais, Petit Palais"

### Scenario: Where the app has no data, the online search is given up after 10 seconds

- Given the app has no data around the centre of the map
- And the online search answers in 11 seconds
- When the visitor searches for "palais"
- Then the visitor is told that the online search is unavailable

### Scenario: The next search asks online again

- Given the online search refuses "palais"
- When the visitor searches for "palais" then for "petit palais"
- Then the places found are "Petit Palais"

## Rule: Enter lists the places found online too

### Scenario: A namesake found online is listed

- Given these places to search
  | name               | longitude | latitude |
  | ------------------ | --------- | -------- |
  | Boulangerie Garcia | 2.3500    | 48.8600  |
  | Boulangerie Garcia | 2.3600    | 48.8700  |
- And the online search knows these places
  | name               | kind   | longitude | latitude |
  | ------------------ | ------ | --------- | -------- |
  | Boulangerie Garcia | bakery | 2.3000    | 48.8400  |
- When the visitor enters "boulangerie garcia"
- Then 3 places named "Boulangerie Garcia" are listed under "boulangerie garcia"

## Rule: My places that bear the name come first, three at most, each telling one of its lists

### Background:

- Given these places to search
  | name             | kind       | fame | longitude | latitude |
  | ---------------- | ---------- | ---- | --------- | -------- |
  | Le Comptoir      | restaurant | 50   | 2.3400    | 48.8600  |
  | Comptoir Général | bar        | 10   | 2.3650    | 48.8710  |
  | Café de Flore    | cafe       | 60   | 2.3326    | 48.8540  |
  | Café Kitsuné     | cafe       | 10   | 2.3370    | 48.8630  |

### Scenario: A saved place comes before a better-known one, and only once

- Given the visitor saved "Comptoir Général" in "Favoris"
- When the visitor searches for "comptoir"
- Then the places found are "Comptoir Général, Le Comptoir"

### Scenario: A saved place is found misspelt

- Given the visitor saved "Comptoir Général" in "Favoris"
- When the visitor searches for "comptoir general"
- Then the first place found is "Comptoir Général"

### Scenario: A saved place tells the list it is in

- Given the visitor saved "Café Kitsuné" in "Restos"
- When the visitor searches for "café"
- Then "Café Kitsuné" is said to be in "Restos"

### Scenario: A place that is not saved tells no list

- Given the visitor saved "Café Kitsuné" in "Restos"
- When the visitor searches for "café"
- Then "Café de Flore" is said to be in no list

### Scenario: A saved place that does not bear the name is not shown

- Given the visitor saved "Café Kitsuné" in "Restos"
- When the visitor searches for "comptoir"
- Then the places found are "Le Comptoir, Comptoir Général"

### Scenario: A shared position is found by the name it was saved under

- Given the visitor saved the shared position "Chez Gladines" in Favoris at longitude 2.3500 and latitude 48.8270
- When the visitor searches for "gladines"
- Then the places found are "Chez Gladines"

### Scenario: A shared position found tells the list it is in

- Given the visitor saved the shared position "Chez Gladines" in Favoris at longitude 2.3500 and latitude 48.8270
- When the visitor searches for "gladines"
- Then "Chez Gladines" is said to be in "Favoris"

### Scenario: Enter opens the shared position that bears the name

- Given the visitor saved the shared position "Chez Gladines" in Favoris at longitude 2.3500 and latitude 48.8270
- When the visitor enters "gladines"
- Then "Chez Gladines" opens

### Scenario: Enter opens the shared position found by the start of its name

- Given the visitor saved the shared position "Chez Gladines" in Favoris at longitude 2.3500 and latitude 48.8270
- When the visitor enters "gladin"
- Then "Chez Gladines" opens

### Scenario: A shared position does not hide the place of the same name

- Given the visitor saved the shared position "Le Comptoir" in Favoris at longitude 2.3400 and latitude 48.8600
- When the visitor searches for "le comptoir"
- Then the places found are "Le Comptoir, Le Comptoir, Comptoir Général"

### Scenario: Three saved places at most come first, the nearest first

- Given the visitor saved these places found online
  | name       | kind | list    | longitude | latitude |
  | ---------- | ---- | ------- | --------- | -------- |
  | Café Rouge | cafe | Favoris | 2.3530    | 48.8570  |
  | Café Bleu  | cafe | Favoris | 2.3540    | 48.8580  |
  | Café Vert  | cafe | Favoris | 2.3550    | 48.8590  |
  | Café Jaune | cafe | Favoris | 2.4500    | 48.9000  |
- When the visitor searches for "café"
- Then the places found are "Café Rouge, Café Bleu, Café Vert, Café de Flore, Café Kitsuné"

### Scenario: A fourth saved place keeps its rank and tells its list

- Given the visitor saved these places found online
  | name       | kind | list    | longitude | latitude |
  | ---------- | ---- | ------- | --------- | -------- |
  | Café Rouge | cafe | Favoris | 2.3530    | 48.8570  |
  | Café Bleu  | cafe | Favoris | 2.3540    | 48.8580  |
  | Café Vert  | cafe | Favoris | 2.3550    | 48.8590  |
- And the visitor saved "Café de Flore" in "Restos"
- When the visitor searches for "café"
- Then "Café de Flore" is said to be in "Restos"

### Scenario: A place saved from the online search is found when the online search fails

- Given the visitor saved these places found online
  | name             | kind       | list    | longitude | latitude |
  | ---------------- | ---------- | ------- | --------- | -------- |
  | Galerie Vivienne | attraction | Favoris | 2.3392    | 48.8665  |
- And the online search refuses every search
- When the visitor searches for "galerie vivienne"
- Then the places found are "Galerie Vivienne"

### Scenario: A saved place found online again is shown once

- Given the visitor saved these places found online
  | name             | kind       | list    | longitude | latitude |
  | ---------------- | ---------- | ------- | --------- | -------- |
  | Galerie Vivienne | attraction | Favoris | 2.3392    | 48.8665  |
- And the online search knows these places
  | name             | kind       | longitude | latitude |
  | ---------------- | ---------- | --------- | -------- |
  | Galerie Vivienne | attraction | 2.3394    | 48.8666  |
- When the visitor searches for "galerie vivienne"
- Then the places found are "Galerie Vivienne"

## Rule: The map is told where an address chosen stands, the sheet of a place or of a district telling it for the others

### Scenario: An address is chosen

- When the visitor chooses an address at 48.8585, 2.3262
- Then the map is told to show an address at 48.8585, 2.3262

### Scenario: A street is chosen

- When the visitor chooses a street at 48.8585, 2.3262
- Then the map is told to show an address at 48.8585, 2.3262

### Scenario: A district is chosen

- When the visitor chooses a district at 48.854, 2.333
- Then the map is told nothing by the search

### Scenario: A place is chosen

- When the visitor chooses a museum at 48.86061, 2.33764
- Then the map is told nothing by the search

## Rule: A result chosen opens the card of its spot, the sheet of its district or the sheet of its place

### Scenario: An address chosen opens the card of its spot, with its address

- When the visitor picks the result of kind "address" from the search
- Then the card of the spot at 48.8585, 2.3262 opens, at "75007 Paris"

### Scenario: A street chosen opens the card of its spot, with its address

- When the visitor picks the result of kind "street" from the search
- Then the card of the spot at 48.8585, 2.3262 opens, at "75007 Paris"

### Scenario: A district chosen opens its sheet

- When the visitor picks the result of kind "district" from the search
- Then the sheet of the district "Saint-Germain" opens, in "75007 Paris"

### Scenario: A shared position chosen opens its card, with its name

- When the visitor picks the result of kind "shared-spot" from the search
- Then the card of the shared position "Saint-Germain" opens at 48.8585, 2.3262

### Scenario: A place chosen opens its sheet, telling where it was chosen

- When the visitor picks the result of kind "museum" from the kind list
- Then the sheet of the place "chosen" opens, chosen from the "kind list"

### Scenario: A place chosen tells its sheet what the search knows of it

- When the visitor picks the result of kind "museum" from the search
- Then the sheet is told the place is "Saint-Germain", of kind "museum"
