# Next version

What changed in `web-app/` since the last version, in product language: it becomes the changelog when the version is approved, and
then this file starts empty again.

## web-v6 (unreleased)

**Loading**
- Opening a main tab (Overview, Calendar, Passport, Events, Coach), or the app, shows the loader for a moment: 600ms, then the page fades in. What stays:
  the header, the tab bar, the sidebar, the page's title, Events' row on phones and Coach's message field. Moving inside a tab (a Passport page, a race,
  a chat) shows nothing yet.
- A page's loader is always in the middle of the content area, on desktop, tablets and phones, whatever the page has in it. Before, it was in the middle
  of the parts that were loading. Design System > Loading.

**Prototype only**
- Admin tools: WIP features had 14 things of different kinds, and is now three lists, each for one question. Experiments, does it stay or not: Side
  navigation, Avatar borders, Chat groups, Serif chat text. WIP features, what is still being designed: What's new, Get started, Onboarding, Workout
  example, Notifications. Example states, how it looks when…: Lab tests, Upload a lab test, VO2 max scenarios, VO2 max question, Simulate loading.
  Nothing was added or taken out. Design System > Prototype > Admin tools.
- Admin tools > Experiments > Side navigation, off by default: on desktop (from 1024px), the main navigation goes from the top menu to a narrow
  sidebar with icons, and the page sits in a panel with a frame around it. In Events, the page's name is beside All and Favourites. It is a test:
  with the switch off, on phones and on tablets, nothing changes.

**For the developer's notes**
- The 600ms on the main tabs are the prototype's (`openPage` in `app.js`, `OPEN_MS`): in the app, the loader stays while the data arrives. The place of
  the loader is `pageSpot`. The loader's design is still a work in progress (Design System > Loading).
- When this version is closed, `DEVELOPER-NOTES.md` names five things by their old place, Admin tools > WIP features: VO2 max question, Lab tests, Upload a
  lab test and Simulate loading are now in Example states, and Chat groups in Experiments.
