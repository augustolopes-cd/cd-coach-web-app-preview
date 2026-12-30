# Next version

What changed in `web-app/` since the last version, in product language: it becomes the changelog when the version is approved, and
then this file starts empty again.

## web-v5 (unreleased)

**Bike fits and lab tests: a lighter page**
- The cards at the top of a fit's page and of a lab test's page are now one band under the title, from side to side, with a line between the facts.
  It takes less than half the height, and on phones everything is in view: there is nothing to swipe.
- The place and the date are always the last two. In a lab test the weight is before them.
- No small titles (Bike, Location, Date): the value says what it is. Screen readers still hear them.
- No picture of the bike's brand, neither the logo nor the letter. `assets/brands/` is gone with it.
- In Fits on this bike, the button of the fit being compared says what it does, Stop comparing ("Parar de comparar"). It said Comparing.
- Lab tests: the first fact no longer repeats the page's title: a sweat test says "60 minutes at 200 w", and with nothing to say it isn't there.
- Design System: Title bar > With the report's facts, new. Fact card is gone from Card. Avatar and Icons, with no brand logo.

**Fixed**
- Fitness on its separate page, in Portuguese: Days a week and Weeks in a row (Consistency) were in English. The app now has these texts too, and
  a text with bold in it that both have was left out (`assets/i18n.js`).
- Bike fits say "a week ago" and "a year ago", as the lab tests and the rest of the app. They said "1 week ago".
- A rider with no bike fits (Jason) who opens the address of a fit goes to the empty list. It showed another rider's bike.
- Lab tests: with larger browser text, the Stages table no longer goes past its card on a small desktop window. As on phones, the stage's number goes.
  On a narrow phone with the text at 200%, what doesn't fit goes to a second line.
- Fits on this bike, and the tests of a kind: under 720px (it was 640px) each row is as on phones, so no studio's name or result is cut.

**For the developer's notes**
- Bike fits: the studio is in the band of facts under the title (`page-facts`, Design System > Title bar), and no longer in Location. A lab test
  has the same band: the place and the date are always the last two.
- `passport.bikeFit.comparing` is gone from `locales/prototype/`; `stopComparing` is what the button says.
- The fact card, one of the two new kinds of Card, became `page-facts`.
- The Compare button is no longer a toggle: no `aria-pressed`. Its text changes to Stop comparing, so screen readers hear what it does next. With both,
  they would say "Stop comparing, pressed". The last column of `series-row` is wider (164px) for the longer text.
- The Stages card has the class `@container`, so its table (`data-table-5`) goes by the width of the card: Design System > Data table.
- **Web only for now:** the iOS app still has the cards and the brand's logo at the top of a bike fit. Nothing to change there yet.
- When this version is closed, four older notes in `DEVELOPER-NOTES.md` need this: the studio "in Location" and `comparing` (Bike fits), the place
  "in Location" (Lab tests), and the fact card (new in web-v1).
