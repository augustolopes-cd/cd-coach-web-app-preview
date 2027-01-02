# Next version

What changed in `web-app/` since the last version, in product language: it becomes the changelog when the version is approved, and
then this file starts empty again.

## web-v6 (unreleased)

**Loading**
- Opening a main tab (Overview, Calendar, Passport, Events, Coach), or the app, shows the loader for a moment: 600ms, then the page fades in. What stays:
  the header, the tab bar, the sidebar, the page's title, Events' row on phones and Coach's message field.
- The pages inside a main tab do the same: the Passport's and their details (a metric, a bike fit, a lab test), Coach's New chat, Your memories and
  chats. So do the Profile's sections, in the page and in its window (the large loader, always in the same
  place, however much the section has), and going back to any of these pages. Map and List in Events on phones change at once.
- Events on desktop has two loaders when it opens: a small one in the list, in the sidebar, and the large one in the map. The tabs, the search and
  Category stay. All and Favourites load only the list: the map is already there. On phones the same in the list (large, as the list is the whole
  page), and on the map they change at once.
- A race in Events loads only in its panel: the map folds up as before, the race's name stays, and the loader is under it, in the middle of the rest. On
  phones the same, in the sheet, with its map and Close. Back to the map shows nothing: the map and the list are already there.
- The workout window does the same, when it opens and in each of its tabs (Summary, Ride data, Curves, Similar): 600ms, and not 1.3s. The header stays, with the route, the workout's
  name, the tabs, More and Close, and the loader is in the middle of the space under it. A climb opens its stretch of Ride data in the same way.
- Coach's chat list has a loader of its own, small, in the middle of its space in the sidebar, when Coach opens. New chat and Your memories stay. On
  phones the list is in the drawer, and is ready when that opens.
- A page's loader is always in the middle of the content area, on desktop, tablets and phones, whatever the page has in it. Before, it was in the middle
  of the parts that were loading. Design System > Loading.
- After any loader, the content only fades in. Before, it also rose 8px. The same in the workout window. The fade is 320ms with the Standard curve, not Enter: on phones
  the browser stops for a moment to draw the content, and with a fast start the fade was over by then. The same with reduced motion.

**Profile (new page)**
- Profile, in the account menu, has a design of its own (it went to Overview before). The content is the app's Profile: Personal details, Training settings,
  Apps, Notifications, Subscription, Account and Help.
- On desktop (from 1024px) it is a window over the page the rider is on, with the sections in a list on the left. The list is the Passport's sidebar: the same width
  and rows, on the window's own background. The window looks like the other modals (Background/Elevated, no border), with the workout window's cards in it
  (Background/Raised). On those cards, in Dark, Secondary and Delete buttons are a step lighter than the card, as on the other cards, with no outline, and so is
  a field's list. Its header is lower than the other modals': 64px with a 16px title, as Your memories, not 88px and 24px.
- On phones and tablets it is a page, with the sections in tabs. A window made wider or narrower (a tablet turned on its side) goes from one to the other.
- Personal details: the photo is the normal round avatar, 64px. The frame (squircle and ring) stays only in the Passport. Change photo and Delete are buttons beside the photo. On You and Power they stay in the photo's menu.
- Each card has one Edit, which opens a form (a sheet on phones). W/kg and the zones are worked out from the numbers.
- Training settings > Training zones: a card of its own. With a lactate test or a VO2 max test that gives zones, the rider chooses what the zones are
  based on: FTP and threshold heart rate, or one of the tests, each with its date, its two thresholds and a link to it. With no such test, only the
  zones are there. It is the same choice as in Power and in a lactate test's page: changing it in one place changes it in all.
- Zones can now come from a VO2 max test too, when it has VT1 and VT2: Z2 ends at VT1 and Z4 at VT2, the same rule as LT1 and LT2. Power > Your zones
  has it in Based on, and the texts in a lactate test's page, Scans & documents and Coach say which test is in use. VT1 and VT2 are close to LT1 and
  LT2, not the same: a coach has to check the rule before the app uses it.
- Training settings: the week is shown as a bar a day. Let CD Coach build my plan is a switch on the page, beside the goal.
- Apps: the connected ones come first, then the ones to connect. Disconnecting asks first and says what stops.
- Notifications: a column for Email and one for Push. On the narrowest phones, or with a larger browser text, the switches go under the text, each with its channel's name. The app doesn't say the channel of Weekly summary, Morning report and CD Coach updates: here it
  is email, push and email, from their texts. To be confirmed.
- Account puts together what the app has in Profile (email), Apps (Google, Apple), Password (with Delete account) and Language, and adds the theme. The last way to
  sign in can't be unlinked. Delete account asks to type DELETE.
- Forms say what is wrong with a value: the date of birth has to be a real date, critical power goes from 50 to 600 w and W' from 1 to 100 kJ.
- Help has what helped in the footer, which the design no longer has: the guides (Knowledge base, FAQ, How to talk to your Coach, Cycling terms explained,
  Menstrual cycle), the contact email, the mobile app's downloads, and Terms and Privacy at the end. The account menu has a new line, Help, that
  opens it, on phones too. Apps & devices is in Apps, beside the apps to connect.
- The footer's other links stay on the website only: Training Plans, For Already Coached Athletes, CD Coach vs Others, CD Coach & MyWhooshInfo Collab, Our
  Community and About Cycling District. Route Planner is a feature, not help: its place in the app is still to be decided.
- The prototype doesn't have those pages' addresses, so every link opens the website's first page, in a new tab. In the app, use the footer's. The titles are in
  sentence case, as all the app's texts.
- New icon: help (Design System > Icons).

**Racing (new page, Beta)**
- Passport > Racing, the last of the first group in the sidebar, under Body, with a Beta tag: the rider's races, indoor and outdoor, a season (a year) at a
  time. The season is chosen in the title's row. In Portuguese: Provas, Época.
- Results: the season's totals, then a card a race, by month, or a list; the choice is remembered. All, Indoor or Outdoor choose which races,
  and the totals change with them: a virtual podium and one on the road are never added up. Each race has the icon and the colour it has in Events. Indoor leads with the position,
  outdoor with the time. A podium has the trophy: indoor beside the position; outdoor in a line under it that says what it is (Bronze · Masters B), as the position is of
  everyone and the podium can be of the age group. On phones, the list has only the time outdoor. When a line doesn't fit, the place is cut, never the distance.
- Palmarès: a medal for each outdoor race finished, over the whole career, with its name, how far, its climbs, and a year on the rim for each edition. It has the
  category's colour; gold, silver and bronze only for the first three, of all or of the age group.
- The medals are in 3D: heavy metal, with the climbs in layers of enamel and the time of each edition on the back. They spin in and lean to the pointer or,
  on phones, with the scroll. On its race's page a medal turns by dragging, and a tap shows its back. Without WebGL, a flat medal.
- A race has a page of its own: its facts, the result and the rider's effort and, outdoor, the medal and the other editions.
- Where the races come from: MyWhooshInfo for the indoor ones and, new, a race timing service for the outdoor ones, both in Profile > Apps. "OutRacing" is a made-up
  name that stands in for it. A rider with no races sees an offer to connect them. Without the race timing, the indoor results stay, and Outdoor and Palmarès say what it brings, with the button to connect it.
- Connecting the race timing: the rider signs in and allows it on the service's own page, once, so CD Coach never has the password. Then CD Coach looks for their
  races and shows how many it found, how many are matched to a ride, and the first medals. With none under that account, it offers to use another one. In
  Profile > Apps the row has the Beta tag, connected or not, and says whose account it is. Disconnecting takes the outdoor results and the medals out of Racing; connecting again brings them back. When one of those races is open, its page gives way to Racing.
- A result from a day without a ride in CD Coach is shown too, without the effort.
- Body composition is now called Body (Corpo), in the sidebar and as the page's title.
- Design System: Race > Medal, the medals' colours in Colors, Tabs > Views of a page, and the trophy in Icons. Modal > Profile has the Profile's window.

**Workout window (Workout example in Admin tools, still being designed)**
- It now has everything today's window has, in the new design: the workout's type, the race result, Noteworthy, the rider's notes, how it
  felt with the app's own words, every stream with zoom, the map by zone, zones, curves, best power with its medals, all the intervals, similar rides, and View on Strava.
- Coach's word comes first in every workout: Coach's note, or the instructions when it is planned. It looks like Coach's message in the Passport: Coach's mark and the words, with no title.
  Its button (Read full note, Modify or Talk to Coach) is at the end of the words, and under them on phones. The score out of 10 is only in the full note.
- The workout's type is only shown: the rider can't change it, as they can in today's window.
- Six examples instead of one: a ride that was done, a mountain ride, one that is planned, one that was missed, an indoor race and a ride without power.
- Time in the power zones and in the heart rate zones is in the Summary, right after the numbers and How did it feel?, side by side (one under the other on phones). Before, it was in the third tab.
- Zones over time (and Steps, in a planned workout): the bars are glass, as Training volume's columns, each in the colours of its zone. There is always 1px between two bars, and the shortest
  ones are 2px wide, so in a long ride on a phone some are a few pixels away from their exact time.
- Climbs: the climbs of the ride, found in the ride itself, on its profile and then one by one, with the length, the gradient, the time, the power in w and w/kg, and the heart rate. A tap on one
  opens that stretch in Ride data, on the map and in the charts. Without climbs, the card is not there.
- Weather: temperature, feels like, wind, how much of the ride was against it, and humidity. Not in an indoor ride.
- Weekly training load: what this ride adds to its week, and how far that is from the rider's usual week.
- Planned: everything today's window has, on one page instead of two tabs. Coach's instructions and Modify come first, then the type with the time in each zone, the numbers
  (average power and work too), the steps, in a chart and as a list, and the riding platforms. What the rider asks Coach changes the workout in the window behind. Deleting it can also
  regenerate the plan.
- Riding platforms: one list. First the ones that already have the workout (Garmin and MyWhoosh, through Intervals.icu), with what to do there, then the ones to connect (Wahoo, Rouvy, Zwift),
  then Download .zwo. Connect and Manage apps open Profile > Apps, and what is connected there shows here at once.
- Missed: Coach's word, with a way to answer, then what the workout was. The distance target shows under the duration, only when the workout has one.
- Only the zones the workout uses are listed, in Planned and Missed.
- Indoor race: its position and the time to the winner, with a link to the race's page in Racing. There is no map, so the chart of the ride takes its place at the top.
- Without power: heart rate takes the place of power everywhere, and it says that the training load comes from heart rate.
- Summary: how the workout went, and nothing else. It is about half as tall: the details, the hard efforts and the intervals are in Ride data.
- The same numbers everywhere (the average heart rate and the cadence were not the same in two tabs).
- A workout can't be renamed: its name is the one it comes with. More (…) has only Delete workout.
- The map is always in the header: in every tab, and also when the header folds on scrolling, where it gets smaller with it, to the left of More and Close. A workout without a route keeps its icon there.
- Ride data: its own map shows the route in the colour of each zone, with zoom and a larger size. Dragging over the charts
  (two fingers on phones) looks closer at a stretch: its numbers change beside the map, and the rest of the route fades. The charts go by time or by distance, and the temperature is one of them.
- Ride details, in Ride data, under the charts: Effort, Body response, Weather, Training context, with Fitness and Fatigue, and Weekly training load. The ride's own numbers are only
  beside the map (Whole ride), with what they are compared with. Then Hard efforts, the first six, and Detected intervals, which opens the whole table. A tap on a hard effort opens its
  stretch on the map and in the charts, and marks it there.
- Curves (before, Zones & power): 90 days, 1 year or All-time is one choice for both curves and the table. Power is shown in w or in w/kg.
- Similar: what Coach says about the comparison comes first, then the rides.
- The VO2 max 5×4 in Coach's note opens that workout, with a way back.
- Cards, tabs, buttons and names are the ones in the rest of the app.

**Scans & documents**
- One list instead of a card for each file: a document doesn't open, and the cards looked as if they did. A row has the file's name, its kind, when it
  was uploaded, Download and More. The name comes first now, and the page is about half as tall.
- Download is a Secondary button, not Primary: it repeats in every row, and the page's main action is Upload document.
- Totals at the top, as in Racing: how many documents, and how many InBody scans, bike fits and lab tests. Only from five documents: with fewer, the
  list already says it. A kind the rider doesn't have isn't shown.
- The list shows the latest 15, and Show N more opens the rest, as a metric's History. It hides them only when they are three or more, so with 16 or 17 all
  are shown.
- On tablets and phones the kind and the date are under the name. On phones Download is in More, as before.
- A lab test's report without its values keeps its message and its button, under the name. Design System > Card > List of files.

**Fixes**
- Upload document and Upload scan: cancelling the choice of a file closed the whole window. Now only the file picker closes. The same for Change photo
  in the Profile window.
- Dropdowns: Background/Raised in all of them, as the tooltips, the calendar and a field's list. In Dark they had the cards' colour, and were lost over a
  card (the menus in Scans & documents, the photo's in Power). In Light nothing changes. Design System > Dropdown.
- iPhone and iPad (iOS and iPadOS 26), with the app on the Home Screen: what had scrolled away showed behind the clock, in the status bar. Now that
  strip has the header's colour, or the frame's with Side navigation on.
- Back in the browser with a window open closes the window, and the page stays. Before, the page behind it changed and the window stayed open. With one
  window over another, it closes one at a time. The same for the sheets on phones. A form that asks before closing still asks. Design System > Modal > Behaviour.
- The tab of the browser has the race's name on a race's page, and in Portuguese Racing is Provas there too.
- A field's list that fits neither under nor over its field now scrolls (before, its last options were off the screen). Design System > Dropdown.
- Switches: 40 × 40 to tap on touch screens, the large ones too. They look the same.
- Portuguese: "Email", "aplicação" and "prova" are written the same way in all of the Profile, some of them in the app's own texts (`locales/wording.json`).
- Coach, New chat: a rider with no data no longer has a line of text under the greeting. It is the same page for everyone.
- Events: in Dark, Train with Coach has no outline. It is a step lighter than the grey behind it, like the buttons on the other cards.

**Studio setup (new, in Bike fits)**
- The settings of an indoor bike, typed in by the rider and edited at any time. It is not a bike fit: there is no report. A bike fit of an indoor bike, with its PDF,
  is still a bike fit, whatever the bike.
- Bike fits has a second section, Studio setup, under the fits and only when there is one. It is separated as More data is in Body, and its cards are the fits' cards:
  Indoor bike, when it was last edited, the bike's name, and Added by you.
- Upload bike fit is now Add, with two choices, as Add VO2 max has: Upload bike fit, and Add studio setup.
- Saddle height, saddle setback, handlebar height, handlebar reach and crank length. Each is written as it is on the bike, a number or a letter, and one is enough. The
  Wattbike Atom's crank is always 170 mm, so that field is filled in and can't be changed.
- Three bikes have a drawing of their own, from their makers' photos: Wahoo KICKR BIKE, Wattbike Atom and Zwift Ride. Another bike has a name to fill in and a general
  drawing. The drawings are not to scale with the values.
- The window to add and to edit has the drawing beside the fields on desktop (880px, `modal-split`, Design System > Modal). On phones and tablets it is a sheet, with
  one over the other. The setting of the field in use is lit in the drawing. It keeps its height when the bike changes: the name of another bike goes beside the bike, and
  the text under the drawing has the same room for every bike.
- A setup has a page of its own (`#studio-setup/<id>`), built as a bike fit's: the drawing with the rider pedalling and Show rider, a marker on each setting, the card of the one picked and the
  list. It adds Edit, and has Delete in More. Editing replaces the values: there is no history.
- On that page the bike is drawn in one riding position, whatever the values, so the rider has no knee angle there.

**Bike fits: the drawings**
- Each kind of bike has its own detailed drawing, in the style of the Studio setup's: road, aero road, gravel, mountain and time trial. Before, they all shared one simple outline.
- The drawing still follows the fit's numbers: the saddle, the handlebar, the stem, the spacers, the frame and the crank move with them. The part behind the chosen measurement is now filled, not only outlined.
- The bikes have a chain, gears, brakes and pedals. When the rider pedals, the crank and the wheels turn. The bike on the time trial fits has two deep wheels with spokes, no longer a disc at the back.
- The rider is new, on the fits and on the setups: made of parts with a circle on each joint, in an outline lighter than the bike's, which shows through the whole body. The leg on the
  other side is lighter still. The foot has its real length, so the knee angle can be up to 2° more than before, and the angle is drawn behind the knee, where it is measured.
- A bike fit of an indoor bike uses the Studio setup's drawing of that bike.
- Compare shows the earlier position of the saddle, the handlebar and the stem as a dashed outline of the same drawing.

**Prototype only**
- Admin tools: WIP features had 14 things of different kinds, and is now three lists, each for one question. Experiments, does it stay or not: Side
  navigation, Avatar borders, Chat groups, Serif chat text. WIP features, what is still being designed: What's new, Get started, Onboarding, Workout
  example, Notifications. Example states, how it looks when…: Lab tests, Upload a lab test, VO2 max scenarios, VO2 max question.
  Simulate loading was taken out: the pages always show their loader now. What only it showed opens at once: a chart's range, the notifications, the weekly recap.
  Design System > Prototype > Admin tools.
- Admin tools > Experiments > Side navigation, off by default: on desktop (from 1024px), the main navigation goes from the top menu to a narrow
  sidebar with icons, and the page sits in a panel with a frame around it. In Events, the page's name is beside All and Favourites. It is a test:
  with the switch off, on phones and on tablets, nothing changes.

**For the developer's notes**
- Studio setup (`assets/studio-setup.js`): the three setups are examples, and what is added stays only in the browser tab. Augusto's Wattbike Atom was a bike fit in the example, with a PDF, and is now
  a setup. The values are text, not millimetres: a letter has no length. To confirm with the bike: the Zwift Ride's marks for the saddle setback.
- Bike fits' drawings (`assets/bike-drawings.js`, before `bike-fit.js` and `studio-setup.js`): one per kind of bike, without brands. `art` on each fit says which one (`road`, `aero`, `gravel`, `mtb`, `tt`),
  and `studio` which indoor bike. The page of a fit and the page of a studio setup are the same code (`cdBikePage` in `bike-fit.js`): a setup gives its settings in place of the measurements. `bike-fit.js` bends the parts to the fit's measurements, so a fit needs no drawing of its own. Augusto's Scott Foil RC is a new example, to show the aero road bike: the fit,
  its numbers and its PDF are made up.
- Workout window (`assets/workout.js`): the rides, their streams, Coach's words and the comparisons are examples, made so that every number agrees with the others: the averages,
  the zones, the curves and the intervals all come from the same stream. The map is a drawing. In the app, a tap on a similar ride should open it. Not designed here yet: runs (splits by km and
  pace zones), and a race that was not finished, disqualified or annulled, or with sprint and KOM classifications. They keep the app's words. It opens from `cdWorkout.open(id)` or from any button with `data-workout`.
- The mountain ride: the places are real, the road's height, the ride and every number are made up. `climbsOf` finds the climbs in the height and the distance: at least 500 m long, 3% on average, and
  length (m) × gradient (%) from 8000. In the app, take them from the ride's own file, not from another service's segments.
- Weather: the values are examples. The app needs a source for the wind, the feels like and the humidity by place and time. Headwind is worked out from the route and the wind's direction. The
  temperature can come from the bike computer.
- Weekly training load: Monday to Sunday, up to this ride. The usual week (450–560) is an example: the middle of the rider's last 3 months of weeks.
- With no power, the cards and tabs that need it are not shown empty: they are not there.
- Riding platforms: what is connected comes from Profile > Apps (`cdApps` in `assets/profiles.js`). Zwift's Connect goes to Intervals.icu's settings, as in the app. The 40 km distance
  target of the missed workout is an example. A planned workout's work is its average power times its duration.
- Modify: the answers are written beforehand. In the app, it is the Modify it already has, in this window's conversation.
- Racing (`assets/racing.js`, `#racing`, `#racing/palmares`, `#race/<day>`): the events, routes, days, towns, distances and climbing are real, except Tavira's climbing,
  which is not published. The rider's results, how many raced and the shape of the climbs on the medals are examples: in the app the shape comes from the
  ride. Only Augusto's profile has races. The season is the calendar year.
- Racing's names for a result are the app's own (`activityModal.race`), but in Portuguese Race result is "Resultado da prova" here, in the workout window too, and "Resultado da corrida" in the
  app: the rest of the app says "prova" (`locales/wording.json`). The app also has "Go to Body composition" (`passport.bodyScan.empty.metricCta`), with the page's old name.
- The race timing (`timing` in `assets/profile.js`, `CD_TIMING` in `assets/profiles.js`): the match is by account, never by name, as names repeat. To confirm with the service:
  a page where the rider allows it (as Strava's), and results that carry the athlete's account. The first step of the window stands in for that page. It is connected in
  Augusto's profile; the others have no races. The climbs on a medal come from the ride; when there is no ride
  that day, from the race's official route, if the service has it.
- The medals in 3D (`assets/medal-3d.js`, about 800 KB, 210 KB compressed) are made with three.js from `medal-3d/`. The file is only loaded when Racing opens (or
  Design System > Race). To change them: `npm install three@0.188.0 esbuild@0.28.2`, edit `medal-3d/`, then `python3 build.py`. What is on the back is also on
  the page, as text. Each medal is drawn once and stays still: nothing is drawn while nothing moves.
- Five colours to add to the theme: `--color-medal-*` (gold, silver, bronze, MTB, ultra distance), in `tailwind.css`.
- The 600ms on the pages are the prototype's (`openPage` in `app.js`, `OPEN_MS`): in the app, the loader stays while the data arrives. The place of
  the loader is `pageSpot`. The loader's design is still a work in progress (Design System > Loading).
- Profile (`assets/profile.js`): the personal details, critical power, W', dates, connected apps and answers are examples. A change is kept for the browser tab and
  doesn't reach the other pages (the FTP in the header, Power). The code RIDE4 adds four weeks. Payments, connecting an app, passwords, emails and
  deleting the account are not real.
- The status bar's strip: with the app on the Home Screen, iOS and iPadOS 26 put the page under the status bar and show there what scrolled away.
  `top: 0` is below that strip, and `env(safe-area-inset-top)` is 0. The system fills it with the header's colour only sometimes (on iPad it stopped
  after Side navigation was turned on), so the header goes on upwards, 100px above the window, and covers it: `.menu::before`, and `.page-edge` with
  Side navigation. The header also lost its `backdrop-filter`, which never showed because it is opaque: with one, the system doesn't fill the strip.
- Profile's window (`pf-dialog`): the address stays the page's under it. In the prototype it is only in the single-page version (the preview page); the separate `profile.html` is always
  the page. The window's sections are the page's, moved into it while it is open, so their titles go two levels down (`H` in `profile.js`).
- Back with a window open (`cdOnTop` and the block under `closeModal` in `app.js`): each address has a number in `history.state` (`cdAt`), so any `replaceState` keeps
  the state it finds. In the app, the router can do the same.
- The medals' packages (`three`, `esbuild`) are looked for in `node_modules` beside `build.py`, or one folder up.
- When this version is closed, in `DEVELOPER-NOTES.md`:
  - Admin tools > WIP features is the old place of VO2 max question (line 78), Lab tests (198) and Upload a lab test (277), now in Example states, of Chat groups (511), now
    in Experiments, and of Simulate loading (489), which is gone.
  - 568 and 773-777: `dropdown` also asks the theme for Background/Raised, not only for a minimum width.
  - 162: the sidebar's order (Racing, and Body for Body composition).
  - 174-190, 238-239 and 257: the training zones. "Only a lactate test" sets them is no longer true: the FTP, a lactate test or a VO2 max test, chosen by the rider.
  - 925: the document card is a list now.
- In the same way, `README.md`: `zones.js` (line 39), and its tables need `profile.html`, `racing.html`, `race.html`, `profile.js`, `racing.js` and `medal-3d/`. `.gitignore` needs `node_modules/`.
