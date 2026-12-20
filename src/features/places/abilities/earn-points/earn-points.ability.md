# Feature: Earn points

> The visitor earns points by reviewing a place, reporting it, correcting
> it or giving its opening hours, twice as many on the spot. The points
> lead to four levels, each of which unlocks a colour of the position dot.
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
