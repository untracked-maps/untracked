---
status: proposed
date: 2026-12-23
decision-makers:
  - oertio
---

# The shared screens measured at each size in the real app

## Context and Problem Statement

The last step of the rebuild plan (#482, #46) asks that nothing overflow, that no button be off the screen or half hidden, that every target measure 24 pixels and that no name be cut, on 9 screens at 18 sizes, and that 8 of these screens be accessible in light and in dark.

A survey of the app found 15 such defects, and none had made a test fail. The stories ([0026](0026-tests-without-mocks-each-suite-proving-one-thing.md)) show a page or a slot alone: a message that pushes the buttons of the map out of the screen, or a compass that lands on a field, appears only once every feature is on the page. The four journeys of that decision say what a visitor manages to do, not whether each screen holds at each size, and it allows no other end-to-end test.

Where are the shared screens checked, without bringing back one end-to-end test for each screen?

## Decision Drivers

- The defects come from features meeting on the page: only the whole app shows them.
- Each suite proves one thing.
- A failure says what is wrong, on which screen, at which size.
- A pull request waits no longer than for its slowest check today.

## Considered Options

- A suite of its own, which measures the real app
- Stories of the whole page at each size
- More steps in the four journeys
- Screenshots compared with a reference

## Decision Outcome

Chosen option: « A suite of its own, which measures the real app », because the whole app is the only place where the features meet, and a measure says what is wrong, where a journey or a picture would only say that something changed.

It completes [0026](0026-tests-without-mocks-each-suite-proving-one-thing.md), whose rules stay: the journeys remain four, the stories keep the behaviours and the accessibility of each component, and no screenshot is compared.

- **One thing proven**: what floats on the map is whole or absent, no name is cut, a target can be touched, the page never exceeds the screen, and the colours can be read. The suite tests no behaviour: a rule goes to a scenario, a display to a story.
- **One general measure**: the same measure applies to every element of every screen. A screen has no measure and no exception of its own.
- **What is accepted**: what is reached by scrolling, what an open sheet, list or window covers, and a shortened text whose button opens the whole of it. What a sheet covers by half is refused.
- **The landmark in front**: what tells that a screen is there can be reached at each size. A sheet left open over the screen just asked for is refused, even when it covers it whole.
- **A screen opened once, then resized**: opening the app is what takes time. At each size, the measure waits for the screen to be there and the animations to end, and repeats until it reads twice the same.
- **A closed list of screens and sizes**: those of the plan. A new screen joins the list when it is shared by several features, not because it exists.
- **It blocks**: it runs in the job of the journeys, on the same build, once they have passed: run together, the screens slow a journey past its time. The external services are refused or answered with an empty map.

### Consequences

- Good, because a feature that pushes or covers another fails its pull request.
- Good, because the message names the element, the screen and the size.
- Good, because dark, which stories check on a few components only, is checked on the screens most seen.
- Bad, because the job of the journeys lasts about three minutes longer in CI, and becomes one of the slowest.
- Bad, because the measure is code to maintain, and can be wrong in both directions.
- Bad, because a state outside these screens is not measured: the first visit, the basemap out of order, the turned map, the sheet fully open, the guidance.
- Neutral, because only Chromium is measured: neither Safari, nor a real phone, nor the largest fonts of the system.

### Confirmation

Run on the app as it was before the corrections, the suite fails on the page taller than the screen, the buttons half hidden, the cut tab, the targets under 24 pixels and the pale button in dark. It also fails on a page too wide, a shortened address, a choice too small and a row that runs out, each introduced on purpose.

## Pros and Cons of the Options

### Stories of the whole page at each size

- Good, because the stories already run accessibility checks.
- Bad, because a story of the page fills its slots with stand-ins: the features would not meet, and that is where the defects were.

### More steps in the four journeys

- Good, because no suite is added.
- Bad, because a journey says what a visitor manages to do and has ten steps at most: eighteen sizes do not fit in it.

### Screenshots compared with a reference

- Good, because any change of the display is seen.
- Bad, because an intended change fails as much as a defect, and the reference is regenerated without being read.

## More Information

- [The checks of the screens](../../tests/screens/)
- [Target size in WCAG 2.2](https://www.w3.org/TR/WCAG22/#target-size-minimum)
- [Playwright](https://playwright.dev/)
- [axe-core](https://github.com/dequelabs/axe-core)

### History

- 2026-12-23, oertio: first writing.
- 2026-12-26, oertio: the directions to a spot join the screens, and the landmark of each screen is in front (#697).
