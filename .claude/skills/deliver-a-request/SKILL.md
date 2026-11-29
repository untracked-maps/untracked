---

name: deliver-a-request
description: Take a request of the product owner from what a visitor wants to do to a merged pull request. Use when the product owner asks for a change of the app, in any words, before writing any scenario, test or code.
---

# Deliver a request

The product owner says what a visitor wants to do. Claude takes it to a merged pull request, and stops for the product owner only once: to validate the examples.

## Talking with the product owner

- Speak French with the product owner, and never about code: only what the visitor will be able to do, and the product questions.
- Handle commits, checks and failures alone. A technical choice goes in an issue, reviewed afterwards, and the work goes on.
- When going round in circles, or tempted to weaken a check to make it pass, stop and open an issue labelled `question`.

## 1. Examples, the only stop

1. Restate the request in one sentence: who, wants to do what, and why.
2. Propose concrete examples in French: a situation, what the visitor does, what they get. Cover the ordinary case, the limits and what is refused.
3. Wait for the product owner to validate or correct them. Nothing else waits for the product owner.

## 2. Scenarios

1. Write the validated examples as English Gherkin in the `.ability.md` of the ability, under its rules, reusing the existing steps. A gap in wording between the French and the English is accepted.
2. Business rules only: what a screen shows goes to its stories.
3. When the change removes or changes an existing scenario, tell the product owner in French what the visitor loses or gets instead, and wait for the validation; the product owner may decide to remove a feature.

## 3. Domain

Model the domain alone before coding: the value objects, the ports and the streams of the use case, following `AGENTS.md`. A product question goes to the product owner, a technical choice to an issue.

## 4. Code

1. One scenario at a time: the scenario fails, the minimal code makes it pass, then clean up.
2. Unit tests and stories follow the same cycle, as `AGENTS.md` says.
3. The hooks check each commit in a few seconds; CI runs everything else.

## 5. Review

Before opening the pull request:

1. Run the `reviewer` agent on the branch.
2. Counter-check each finding: read the code it points to and confirm or reject it against the rule it cites. Drop what does not hold.
3. Fix the confirmed findings in new commits.
4. Open the pull request, with the confirmed findings and their fixes, and the rejected ones with why, in its description.

The review does not block the merge, and CI holds no AI key: it runs in this session only.

## 6. Merge

Merge once every required check is green, as `CONTRIBUTING.md` says. There is no preview before the merge: tell the product owner in French what the visitor can now do, so that they try it on the published app.
