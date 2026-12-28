# Feature: Customise the categories

> The visitor chooses which categories the row under the search field shows,
> in which order and under which name. The choice is kept on this device. Only
> the categories the visitor added leave it, in the transfer or the backup they
> make.

## Rule: At first, the row shows the categories of the former app

### Scenario: The visitor comes for the first time

- Given no choice of categories on this device
- Then the row of categories is "my-places, restaurants, cafes, metro, pharmacies"

### Scenario: Every other category waits among the hidden ones

- Given no choice of categories on this device
- Then the hidden categories start with "bars, fast-food, bakeries"

### Scenario: The Métro waits among the means of getting around

- Given no choice of categories on this device
- When the visitor hides the category "metro"
- Then the hidden categories start with "metro, bars, fast-food"

## Rule: Mes lieux comes first, unless the visitor moves it or hides it

### Scenario: The visitor hides Mes lieux

- Given no choice of categories on this device
- When the visitor hides the category "my-places"
- Then the row of categories is "restaurants, cafes, metro, pharmacies"

### Scenario: Mes lieux hidden goes to the top of the hidden ones

- Given no choice of categories on this device
- When the visitor hides the category "my-places"
- Then the hidden categories start with "my-places, bars, fast-food"

### Scenario: Hiding a whole group hides Mes lieux with it

- Given no choice of categories on this device
- When the visitor hides every category of "getting-around"
- Then the row of categories is "restaurants, cafes, pharmacies"

### Scenario: The visitor moves Mes lieux

- Given no choice of categories on this device
- When the visitor moves the category "my-places" down
- Then the row of categories is "restaurants, my-places, cafes, metro, pharmacies"

### Scenario: A choice kept before Mes lieux gets it first

- Given the categories "pharmacies, bakeries" shown on this device
- Then the row of categories is "my-places, pharmacies, bakeries"

### Scenario: Mes lieux kept hidden stays hidden

- Given the categories "pharmacies" shown on this device, and "my-places" hidden
- Then the row of categories is "pharmacies"

## Rule: A category shown joins the end of the row

### Scenario: The visitor shows a hidden category

- Given no choice of categories on this device
- When the visitor shows the category "bakeries"
- Then the row of categories is "my-places, restaurants, cafes, metro, pharmacies, bakeries"

### Scenario: The visitor hides a category of the row

- Given no choice of categories on this device
- When the visitor hides the category "cafes"
- Then the row of categories is "my-places, restaurants, metro, pharmacies"

### Scenario: A category hidden goes to the top of the hidden ones

- Given no choice of categories on this device
- When the visitor hides the category "cafes"
- Then the hidden categories start with "cafes, bars"

### Scenario: The visitor hides every category but Mes lieux

- Given no choice of categories on this device
- When the visitor hides the category "restaurants"
- And the visitor hides the category "cafes"
- And the visitor hides the category "metro"
- And the visitor hides the category "pharmacies"
- Then the row of categories is "my-places"

## Rule: The visitor sets the order of the row

### Scenario: The visitor moves a category up

- Given no choice of categories on this device
- When the visitor moves the category "pharmacies" up
- Then the row of categories is "my-places, restaurants, cafes, pharmacies, metro"

### Scenario: The visitor moves a category down

- Given no choice of categories on this device
- When the visitor moves the category "restaurants" down
- Then the row of categories is "my-places, cafes, restaurants, metro, pharmacies"

### Scenario: The first category goes no higher

- Given no choice of categories on this device
- When the visitor moves the category "my-places" up
- Then the row of categories is "my-places, restaurants, cafes, metro, pharmacies"

### Scenario: A hidden category does not move

- Given no choice of categories on this device
- When the visitor moves the category "bakeries" up
- Then the row of categories is "my-places, restaurants, cafes, metro, pharmacies"

### Scenario: The last category goes no lower

- Given no choice of categories on this device
- When the visitor moves the category "pharmacies" down
- Then the row of categories is "my-places, restaurants, cafes, metro, pharmacies"

## Rule: The visitor gives a category a name of their own

### Scenario: The visitor renames a category

- Given no choice of categories on this device
- When the visitor names the category "cafes" "Mes cafés"
- Then the category "cafes" is named "Mes cafés"

### Scenario: The spaces around a name are left out

- Given no choice of categories on this device
- When the visitor names the category "cafes" " Mes cafés "
- Then the category "cafes" is named "Mes cafés"

### Scenario: An emptied name gives back the original one

- Given no choice of categories on this device
- When the visitor names the category "cafes" "Mes cafés"
- And the visitor names the category "cafes" " "
- Then the category "cafes" has no name of its own

### Scenario: A name keeps its first 20 characters

- Given no choice of categories on this device
- When the visitor names the category "cafes" "Les cafés de mon quartier"
- Then the category "cafes" is named "Les cafés de mon qua"

### Scenario: A hidden category keeps the name it was given

- Given no choice of categories on this device
- When the visitor names the category "cafes" "Mes cafés"
- And the visitor hides the category "cafes"
- Then the category "cafes" is named "Mes cafés"

## Rule: A whole group is shown or hidden at once, and it can be taken back

### Scenario: The visitor shows a whole group

- Given no choice of categories on this device
- When the visitor shows every category of "health-and-animals"
- Then the row of categories is "my-places, restaurants, cafes, metro, pharmacies, doctors, hospitals, vets, pet-shops"

### Scenario: The visitor hides a whole group

- Given no choice of categories on this device
- When the visitor hides every category of "food-and-drink"
- Then the row of categories is "my-places, metro, pharmacies"

### Scenario: The visitor takes a whole group back

- Given no choice of categories on this device
- When the visitor moves the category "pharmacies" up
- And the visitor hides every category of "food-and-drink"
- And the visitor takes the last change back
- Then the row of categories is "my-places, restaurants, cafes, pharmacies, metro"

### Scenario: Only the last whole change is taken back

- Given no choice of categories on this device
- When the visitor shows every category of "health-and-animals"
- And the visitor takes the last change back
- And the visitor takes the last change back
- Then the row of categories is "my-places, restaurants, cafes, metro, pharmacies"

### Scenario: A change made since cannot be lost by taking a whole group back

- Given no choice of categories on this device
- When the visitor shows every category of "health-and-animals"
- And the visitor hides the category "cafes"
- And the visitor takes the last change back
- Then the row of categories is "my-places, restaurants, metro, pharmacies, doctors, hospitals, vets, pet-shops"

## Rule: The visitor goes back to the original categories, and can take it back

### Scenario: The visitor goes back to the original categories

- Given no choice of categories on this device
- When the visitor shows the category "bakeries"
- And the visitor hides the category "cafes"
- And the visitor goes back to the original categories
- Then the row of categories is "my-places, restaurants, cafes, metro, pharmacies"

### Scenario: Going back to the original categories erases the names given

- Given no choice of categories on this device
- When the visitor names the category "cafes" "Mes cafés"
- And the visitor goes back to the original categories
- Then the category "cafes" has no name of its own

### Scenario: The visitor takes the original categories back

- Given no choice of categories on this device
- When the visitor names the category "cafes" "Mes cafés"
- And the visitor goes back to the original categories
- And the visitor takes the last change back
- Then the category "cafes" is named "Mes cafés"

## Rule: The categories the visitor added travel with their places

### Scenario: Only the categories added are sent

- Given no choice of categories on this device
- When the visitor shows the category "bakeries"
- And the visitor names the category "bakeries" "Du pain"
- And the visitor hides the category "cafes"
- And the visitor names the category "metro" "Mon métro"
- Then the categories sent to another device are "bakeries as Du pain"

### Scenario: The categories received join the end of the row

- Given the categories "my-places, pharmacies, parks" shown on this device
- When the visitor receives the categories "bakeries as Du pain, parks, toilets"
- Then the row of categories is "my-places, pharmacies, parks, bakeries, toilets"
- And the category "bakeries" is named "Du pain"

### Scenario: A name given on this device stays

- Given no choice of categories on this device
- When the visitor names the category "bakeries" "Mon pain"
- And the visitor receives the categories "bakeries as Du pain"
- Then the row of categories is "my-places, restaurants, cafes, metro, pharmacies, bakeries"
- And the category "bakeries" is named "Mon pain"

### Scenario: A category received that this version does not know is left out

- Given no choice of categories on this device
- When the visitor receives the categories "cinemas-drive-in, bakeries, bakeries"
- Then the row of categories is "my-places, restaurants, cafes, metro, pharmacies, bakeries"

## Rule: The choice is kept on this device

### Scenario: The visitor comes back later

- Given no choice of categories on this device
- When the visitor shows the category "bakeries"
- And the visitor names the category "cafes" "Mes cafés"
- And the visitor comes back to the categories later
- Then the row of categories is "my-places, restaurants, cafes, metro, pharmacies, bakeries"

### Scenario: A choice kept by an earlier visit is read back

- Given the categories "pharmacies, my-places, bakeries" shown on this device
- Then the row of categories is "pharmacies, my-places, bakeries"

### Scenario: A category unknown to this version is left out

- Given the categories "my-places, pharmacies, cinemas-drive-in, bakeries" shown on this device
- Then the row of categories is "my-places, pharmacies, bakeries"

### Scenario: A category kept twice is read once

- Given the categories "my-places, pharmacies, bakeries, pharmacies" shown on this device
- Then the row of categories is "my-places, pharmacies, bakeries"

### Scenario: A category of the row added by a later version joins its end

- Given the categories "my-places, bakeries" shown on this device, and no other
- Then the row of categories is "my-places, bakeries, restaurants, cafes, metro, pharmacies"

### Scenario: A choice kept before the Métro could be chosen gets it at the end of its row

- Given the categories "my-places, bakeries, pharmacies" shown on this device, and no other
- Then the row of categories is "my-places, bakeries, pharmacies, restaurants, cafes, metro"

### Scenario: The Métro kept by a choice is read back

- Given the categories "my-places, metro, bakeries" shown on this device
- Then the row of categories is "my-places, metro, bakeries"

### Scenario: A name kept too long keeps its first 20 characters

- Given the category "cafes" named "Les cafés de mon quartier" on this device
- Then the category "cafes" is named "Les cafés de mon qua"

### Scenario: A device that cannot keep the choice keeps it for the visit

- Given a device that cannot keep a choice of categories
- When the visitor shows the category "bakeries"
- Then the row of categories is "my-places, restaurants, cafes, metro, pharmacies, bakeries"
