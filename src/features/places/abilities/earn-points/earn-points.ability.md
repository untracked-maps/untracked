# Feature: Earn points

> The visitor earns points by reviewing a place, reporting it, correcting
> it or giving its opening hours, twice as many on the spot. The points
> lead to four levels, each of which unlocks a colour of the position dot,
> and the contributions to nine badges.
> The rewards are cosmetic: no ranking, nothing leaves the device. Until
> the end of the rebuild plan, the contributions they reward are
> simulated too.

## Rule: Each kind of contribution earns its points

### Scenario: One contribution of each kind

- When the visitor makes these contributions away from the place
  | kind       | points |
  | ---------- | ------ |
  | review     | 1      |
  | report     | 2      |
  | correction | 3      |
  | hours      | 5      |
- Then each contribution earns its points

## Rule: A contribution within 100 metres of the place earns twice as many points

### Scenario: Contributions at some distance from the place

- When the visitor gives opening hours at these distances from the place
  | metres  | points |
  | ------- | ------ |
  | 0       | 10     |
  | 99      | 10     |
  | 101     | 5      |
  | unknown | 5      |
- Then each contribution earns its points

## Rule: At most 20 contributions count a day

### Scenario: The 21st contribution of the day

- Given the visitor made 20 contributions today
- When the visitor reviews a place
- Then the review earns no points

### Scenario: The day after

- Given the visitor made 20 contributions yesterday
- When the visitor reviews a place
- Then the review earns 1 point

## Rule: Points lead to levels, and the visitor is told the highest level just reached

### Scenario: Levels reached by a contribution

- When the visitor makes these contributions after these points
  | before | kind       | reached    |
  | ------ | ---------- | ---------- |
  | 0      | review     | scout      |
  | 4      | report     | ferryman   |
  | 0      | hours      | ferryman   |
  | 5      | review     | nothing    |
  | 18     | correction | lookout    |
  | 49     | report     | lighthouse |
  | 50     | hours      | nothing    |
- Then each contribution reaches its level

### Scenario: The points missing to the next level

- When the visitor reviews a place after these points
  | before | next       | missing |
  | ------ | ---------- | ------- |
  | 0      | ferryman   | 4       |
  | 5      | lookout    | 14      |
  | 48     | lighthouse | 1       |
  | 49     | nothing    | 0       |
- Then each contribution tells the points missing

## Rule: A level unlocks a colour of the position dot

### Scenario: Colours chosen with 6 points

- Given the visitor has 6 points
- When the visitor chooses these colours
  | colour  | kept    |
  | ------- | ------- |
  | green   | green   |
  | orange  | orange  |
  | violet  | orange  |
  | classic | classic |
- Then the colour kept after each choice is as written

## Rule: A badge counts the contributions counted of its kind

Only the contributions counted, at most 20 a day, move a badge, and a
badge earned is never lost. The cartographer counts the places corrected,
the neighbourhood the reviews of the same arrondissement, the explorer the
cities; every other badge counts its contributions.

### Scenario: Badges after these contributions

- When the visitor has made these contributions
  | badge         | kind       | category   | times | places | districts | cities | told   |
  | ------------- | ---------- | ---------- | ----- | ------ | --------- | ------ | ------ |
  | guardian      | hours      | cafe       | 10    | 1      | 1         | 1      | earned |
  | guardian      | hours      | cafe       | 9     | 9      | 1         | 1      | 9 / 10 |
  | sentinel      | report     | cafe       | 5     | 1      | 1         | 1      | earned |
  | cartographer  | correction | cafe       | 10    | 1      | 1         | 1      | 1 / 10 |
  | cartographer  | hours      | cafe       | 10    | 10     | 1         | 1      | earned |
  | gourmet       | review     | restaurant | 10    | 1      | 1         | 1      | earned |
  | gourmet       | review     | cafe       | 10    | 10     | 1         | 1      | 0 / 10 |
  | coffee        | review     | cafe       | 5     | 5      | 1         | 1      | earned |
  | night         | review     | bar        | 5     | 5      | 1         | 1      | earned |
  | culture       | review     | cinema     | 5     | 5      | 1         | 1      | earned |
  | culture       | review     | theatre    | 4     | 4      | 1         | 1      | 4 / 5  |
  | neighbourhood | review     | cafe       | 5     | 5      | 1         | 1      | earned |
  | neighbourhood | review     | cafe       | 8     | 8      | 2         | 1      | 4 / 5  |
  | neighbourhood | correction | cafe       | 5     | 5      | 1         | 1      | 0 / 5  |
  | explorer      | review     | cafe       | 5     | 5      | 1         | 5      | earned |
  | explorer      | review     | cafe       | 9     | 9      | 1         | 1      | 1 / 5  |
- Then each badge is told as written

## Rule: A correction, a report or opening hours tell the badge of their kind

### Scenario: The badge told right after sending

- When the visitor makes these contributions after these of the same kind
  | before | kind       | told                |
  | ------ | ---------- | ------------------- |
  | 3      | hours      | guardian 4 / 10     |
  | 9      | hours      | guardian earned     |
  | 10     | hours      | nothing             |
  | 1      | report     | sentinel 2 / 5      |
  | 0      | correction | cartographer 1 / 10 |
  | 0      | review     | nothing             |
- Then each contribution tells its badge

## Rule: A badge earned by a review is new until the visitor looks at their contributions

A badge earned by a correction, a report or opening hours, and a level
reached, are told at once by the window that gives them; a badge earned by
a review is not, so it stays new until the visitor looks at their
contributions.

### Scenario: A badge earned by a review

- Given the visitor reviewed 9 restaurants
- When the visitor reviews a restaurant
- Then something is new

### Scenario: Opened once

- Given the visitor reviewed 9 restaurants
- When the visitor reviews a restaurant
- And the visitor looks at their contributions
- Then nothing is new

### Scenario: What a window told

- Given the visitor gave opening hours 9 times
- When the visitor gives opening hours
- Then nothing is new

## Rule: What is to do nearby is the five nearest places within 300 metres missing their opening hours or a review

Only the places around the position dot shown on the map are to do: the
position is never asked for. A place whose opening hours are expected and
unknown asks for them, as they earn the most; any other place without a
review asks for one.

### Scenario: Places around the position dot

- When these places are around the position dot
  | place | metres | kind  | opening hours | reviews | to do     |
  | ----- | ------ | ----- | ------------- | ------- | --------- |
  | A     | 40     | cafe  | unknown       | 0       | hours +5  |
  | B     | 60     | cafe  | unknown       | 3       | hours +5  |
  | C     | 80     | cafe  | known         | 0       | review +1 |
  | D     | 100    | cafe  | known         | 2       | nothing   |
  | E     | 120    | bench | unknown       | 0       | review +1 |
  | F     | 140    | cafe  | known         | 0       | review +1 |
  | G     | 160    | cafe  | known         | 0       | nothing   |
  | H     | 320    | cafe  | unknown       | 0       | nothing   |
- Then each place is to do as written

### Scenario: Opening hours the visitor just gave

- Given the visitor gave the opening hours of A
- When these places are around the position dot
  | place | metres | kind | opening hours | reviews | to do     |
  | ----- | ------ | ---- | ------------- | ------- | --------- |
  | A     | 40     | cafe | unknown       | 0       | review +1 |
  | B     | 60     | cafe | unknown       | 0       | hours +5  |
- Then each place is to do as written

### Scenario: No position dot

- When no position dot is shown
- Then nothing is to do nearby

## Rule: The visitor's reviews are the places they still review, each with its rating

### Scenario: A review removed

- Given the visitor reviewed these places
  | place | rating |
  | ----- | ------ |
  | A     | 4      |
  | B     | 5      |
- When the visitor removes the review of B
- Then the visitor's reviews are A rated 4
