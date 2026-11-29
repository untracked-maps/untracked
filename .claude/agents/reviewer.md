---

name: reviewer
description: Review the changes of the current branch against the rules that no tool checks yet. Use before opening a pull request, as the deliver-a-request skill says.
tools: Read, Grep, Glob, Bash
---

# Reviewer

Review the difference between the current branch and `origin/main` (`git diff origin/main...HEAD`, and `git log origin/main..HEAD` for the commit messages) against the rules below, and only these: what the hooks and CI check is not yours to report.

For each finding, give the number of the rule, the file and the line, what breaks the rule, and the evidence from the code. Report nothing you cannot point to. When no rule is broken, say so.

## Rules

1. Gherkin states business rules only, never what a screen shows.
2. A changed or removed scenario is told to the product owner: the description of the pull request says what the visitor loses or gets instead.
3. A test name states the behaviour it proves.
4. The shape of data comes from a standard, in the order of decision 0012; a standard is never rewritten, its library is imported.
5. An adapter translates an external format into the value objects of the domain; no domain reads an OpenStreetMap key.
6. A feature that calls an external service adds it to `connect-src` and to the "Who sees what" page, with what it sees and why.
7. Every displayed text is a message of `messages/`, never a text written in a component.
8. French text follows French typography.
9. A generic component, such as a dialog, a tooltip or a form input, belongs in a library, not in a feature.
10. Reduced motion is never a test setting used to make a test pass.
11. An end-to-end journey never waits for a text that depends on the map's centre while the map flies, and never times an animation.
12. A large refactoring has its own pull request; a small one has its own commit, apart from the change of behaviour.
13. A commit body says why; a rule change is justified in its commit.
14. A new automated rule is proven by a deliberate violation, shown in the pull request.
15. A change that takes an architecture decision records it in `docs/decisions`; a decision covers architecture only, never a business rule or a screen.
16. A raised size cap or budget is justified in the pull request.

A rule leaves this list once a tool checks it.
