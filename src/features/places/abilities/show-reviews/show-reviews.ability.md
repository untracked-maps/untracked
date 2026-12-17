# Feature: Show the reviews of a place

> The sheet of a place shows what visitors thought of it: the average of
> their ratings, out of 5, how many reviews it has, then every review, the
> newest first, with its rating, its text, its author's nickname, its month
> and its photos. The review service gives the reviews of a place, the
> average and the count: the app makes up none of them.

## Rule: The rating is the service's

### Scenario: A place with four reviews

- Given a place whose reviews average 4.25 out of 4 reviews
- And its reviews
  | rating | published |
  | 5 | 2026-11-02 |
  | 4 | 2026-10-14 |
  | 4 | 2026-09-30 |
  | 4 | 2026-06-01 |
- When the visitor opens its reviews
- Then its rating is 4.25 out of 4 reviews

### Scenario: A place with one review

- Given a place whose reviews average 5 out of 1 review
- And its reviews
  | rating | published |
  | 5 | 2026-11-02 |
- When the visitor opens its reviews
- Then its rating is 5 out of 1 review

## Rule: The newest review comes first

### Scenario: Reviews given in any order

- Given a place whose reviews average 3 out of 3 reviews
- And its reviews
  | rating | published |
  | 2 | 2026-03-01 |
  | 4 | 2026-11-02 |
  | 3 | 2026-07-14 |
- When the visitor opens its reviews
- Then its reviews are rated
  | 4 |
  | 3 |
  | 2 |

## Rule: A place without reviews shows none

### Scenario: The service knows no review of the place

- Given a place whose reviews average 0 out of 0 reviews
- When the visitor opens its reviews
- Then it shows no review

### Scenario: The service does not answer

- Given the review service does not answer
- When the visitor opens its reviews
- Then it shows no review

### Scenario: The sheet closes

- Given a place whose reviews average 5 out of 1 review
- And its reviews
  | rating | published |
  | 5 | 2026-11-02 |
- When the visitor opens its reviews, then closes the sheet
- Then it shows no review

## Rule: Below 3 reviews, the rating ranks no place

> No list sorts nor singles out a place on a rating given by fewer than
> 3 reviews.

### Scenario: Two reviews do not rank a place

- Given a place whose reviews average 5 out of 2 reviews
- And its reviews
  | rating | published |
  | 5 | 2026-11-02 |
  | 5 | 2026-10-02 |
- When the visitor opens its reviews
- Then its rating may not rank it

### Scenario: Three reviews rank a place

- Given a place whose reviews average 4 out of 3 reviews
- And its reviews
  | rating | published |
  | 5 | 2026-11-02 |
  | 4 | 2026-10-02 |
  | 3 | 2026-09-02 |
- When the visitor opens its reviews
- Then its rating may rank it
