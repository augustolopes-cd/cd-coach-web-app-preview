// Profile: the rider's account and settings, opened from the account menu. One page with seven sections, each with its address
// (#profile/training; profile.html#training) and its place in the sidebar (tabs on phones). The content is the app's
// Profile; the way it is arranged is ours:
// - One Edit in each card's head, which opens a form (a sheet on phones). What is on or off (notifications, the plan) changes there.
// - Apps has only what brings or sends training data. How the rider signs in (email, password, Google, Apple) is in Account.
// - Help has the footer's links that help someone who already rides with CD Coach (the design has no footer). The account menu opens it.
// - What is connected comes first. Disconnecting asks first, and the last way to sign in can't be unlinked.
// The state is S, per demo profile, kept for the browser tab (sessionStorage "cd-profile-state"). Prototype only: a change
// here doesn't reach the other pages, except the apps, which Racing follows, and the personal details are made up.
(function () {
  var view = document.querySelector('[data-view="profile"]'), nav = document.querySelector('[data-profile-nav]');
  if (!view || !nav) return;
  var box = view.querySelector('[data-profile-content]'), modal = null; // what each section draws: in the page, or in the modal
  var root = document.documentElement, router = window.__cdRouter, WHO = window.CD_PROFILE || 'augusto', KEY = 'cd-profile-state';
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var pt = function () { return !!window.cdI18n && window.cdI18n.lang() === 'pt'; };
  var number = function (n, d) { return new Intl.NumberFormat(pt() ? 'pt-PT' : 'en-GB', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }).format(n); };
  var date = function /* i18n.js puts it in Portuguese */ (iso) { var p = iso.split('-'); return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(+p[0], p[1] - 1, +p[2])); };
  var dur = function (m) { var h = Math.floor(m / 60), r = m % 60; return (h ? h + 'h' : '') + (r ? (r < 10 ? '0' : '') + r + 'm' : h ? '' : '0m'); };
  var say = function (text) { if (window.cdDeleted) window.cdDeleted.announce(text); };

  var SECTIONS = [['details', 'Personal details', 'person'], ['training', 'Training settings', 'target'], ['apps', 'Apps', 'puzzle'],
    ['notifications', 'Notifications', 'bell'], ['subscription', 'Subscription', 'document'], ['account', 'Account', 'settings'], ['help', 'Help', 'help']];

  // ---------- The options of each question (the onboarding's) ----------
  var TENURE = [['lt_6m', 'Less than 6 months'], ['6m_2y', '6 months to 2 years'], ['2y_5y', '2 to 5 years'], ['gt_5y', 'More than 5 years']];
  var LEVEL = [['start', 'Just getting started'], ['back', 'Getting back into it'], ['fit', 'Fairly fit but inconsistent'], ['consistent', 'Consistently training'], ['competitive', 'Competitive level']];
  var HOURS = [['lt_2', 'Less than 2 h'], ['2_5', '2 h to 5 h'], ['5_10', '5 h to 10 h'], ['gt_10', '10 h to 14 h'], ['16', '16 h'], ['20', '20 h']];
  var DRIVE = [['joy', 'I ride for the joy of it (health and balance)'], ['challenge', 'I like a challenge, but keep it sustainable'], ['limits', 'I\'m competitive and like to test my limits'], ['goals', 'I have specific performance goals to hit']];
  var WHERE = [['indoor', 'Mostly indoors (gym or home)'], ['outdoor', 'Mostly outdoors'], ['mixed', 'A mix of both']];
  var ISSUES = [['none', 'No physical issues'], ['injury', 'A recent injury'], ['surgery', 'A recent surgery or medical procedure'], ['joints', 'Joint or knee problems'], ['back', 'Back pain or issues'], ['heart', 'Heart condition'], ['asthma', 'Asthma'], ['pregnancy', 'Pregnancy or postpartum']];
  var GOALS = [['race', 'Preparing for an important race'], ['ftp', 'Increasing FTP'], ['weight', 'Weight loss'], ['fitter', 'I just want to get fitter'], ['custom', 'Something else']];
  var SEX = [['female', 'Female'], ['male', 'Male'], ['other', 'Other / prefer not to say']];
  var DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  var label = function (list, v) { var x = list.filter(function (o) { return o[0] === v; })[0]; return x ? x[1] : ''; };

  // ---------- The apps ----------
  var APPS = [
    { id: 'intervals', name: 'Intervals.icu', manage: 'https://intervals.icu/settings', gives: ['Track your wellness and sleep', 'Export workouts directly to MyWhoosh, Zwift or Garmin', 'All your workouts and activities'], via: ['Garmin Health', 'Garmin Training', 'MyWhoosh', 'Strava'] },
    { id: 'strava', name: 'Strava', gives: ['All your workouts and activities'], ask: 'Disconnect Strava? Your synced activities will stay, but no new activities will import.' },
    { id: 'garmin', name: 'Garmin', gives: ['Your activities, sleep, HRV and wellness, straight from your Garmin'], ask: 'Disconnect Garmin? New activities and wellness data from Garmin will stop arriving.' },
    { id: 'wahoo', name: 'Wahoo', gives: ['Your planned rides for the next 7 days are sent to your ELEMNT, BOLT or ROAM automatically'], ask: 'Disconnect Wahoo? Planned rides will stop being sent to your device.' },
    { id: 'rouvy', name: 'Rouvy', gives: ['Your planned rides for the next 7 days are added to your Rouvy workouts automatically'], ask: 'Disconnect Rouvy? Planned rides will stop being sent to Rouvy.' },
    { id: 'withings', name: 'Withings', gives: ['Weight and body composition from your Withings scale'], ask: 'Disconnect Withings? Readings already synced stay in your Passport.' },
    { id: 'mywhooshinfo', name: 'MyWhooshInfo', gives: ['Your race results, matched to the right ride'], ask: 'Disconnect MyWhooshInfo? Your race results will stop arriving.' },
    { id: 'timing', name: CD_TIMING, beta: true, as: true, gives: ['Your outdoor race results, past and new, matched to the right ride'], ask: 'Disconnect ' + CD_TIMING + '? Your outdoor results and medals leave Racing. They come back if you connect it again.' }
  ];
  // The pages on the website. The prototype doesn't have their addresses, so they all open its first page: in the app they are the footer's
  var SITE = 'https://cyclingdistrict.coach', EMAIL = 'platform@cyclingdistrict.com';
  var GUIDES = ['Knowledge base', 'FAQ', 'How to talk to your Coach', 'Cycling terms explained', 'Menstrual cycle'];
  // Which channels each one has (the app has one switch for some: the channel is in its text)
  var NOTES = [
    ['workout', 'Workout debrief', 'After each workout, the coach sends you a short summary of how it went.', ['email', 'push']],
    ['weekly', 'Weekly summary', 'Sunday recap of last week\'s training and a peek at the next 7 days.', ['email']],
    ['plan', 'Plan check-ins', 'When your recovery, a big day or a missed session no longer matches the plan, the coach offers to rework the week.', ['email', 'push']],
    ['morning', 'Morning report', 'A short note each morning on how you are recovering and what that means for today\'s training, shown on your home page and sent to your phone. Off unless you turn it on; with it off, no report is written.', ['push']],
    ['updates', 'CD Coach updates', 'Occasional emails about new features and improvements. Separate from your training notifications.', ['email']]
  ];

  // ---------- The demo profiles (examples, not real data) ----------
  var ON = { workout: { email: true, push: true }, weekly: { email: true }, plan: { email: true, push: true }, morning: { push: true }, updates: { email: true } };
  var DATA = {
    augusto: { first: 'Augusto', last: 'Lopes', dob: '1982-03-15', sex: 'male', height: 175, weight: 60, country: 'Portugal', city: 'Lisbon', phone: '', email: 'augusto@example.com',
      ftp: 250, maxhr: 195, cp: 244, w: 18, lthr: 174, rest: 42, week: [90, 120, 120, 120, 90, 240, 240], goal: 'custom', prompt: 'I want to reach 5 w/kg next season', plan: true,
      tenure: '2y_5y', level: 'consistent', hours: 'gt_10', drive: 'limits', where: 'outdoor', issues: ['none'], other: '',
      calendar: false, google: true, apple: false, password: true, notes: ON, sub: { status: 'active', until: '2027-06-01' } },
    lucia: { first: 'Lucia', last: 'Caminos', dob: '1995-05-20', sex: 'female', height: 185, weight: 65.3, country: 'Portugal', city: 'Porto', phone: '', email: 'lucia@example.com',
      ftp: 352, maxhr: 191, cp: 345, w: 21, lthr: 171, rest: 52, week: [60, 90, 90, 90, 0, 180, 120], goal: 'ftp', prompt: '', plan: true,
      tenure: 'gt_5y', level: 'competitive', hours: 'gt_10', drive: 'goals', where: 'indoor', issues: ['none'], other: '',
      calendar: true, google: false, apple: true, password: true, notes: ON, sub: { status: 'active', until: '2027-03-02' } },
    new: { first: 'Jason', last: 'Duval', dob: '2000-12-12', sex: '', height: null, weight: null, country: '', city: '', phone: '', email: 'jason@example.com',
      ftp: 230, maxhr: null, cp: null, w: null, lthr: null, rest: null, week: [0, 60, 0, 60, 0, 120, 0], goal: 'fitter', prompt: '', plan: false,
      tenure: 'lt_6m', level: 'start', hours: '2_5', drive: 'joy', where: 'mixed', issues: ['none'], other: '',
      calendar: false, google: true, apple: false, password: false, notes: { workout: { email: true, push: false }, weekly: { email: true }, plan: { email: true, push: false }, morning: { push: false }, updates: { email: false } }, sub: { status: 'trial', until: '2027-01-15' } }
  };
  var S = JSON.parse(JSON.stringify(DATA[WHO] || DATA.augusto)), store = {};
  S.apps = window.cdApps(); // profiles.js
  try { store = JSON.parse(sessionStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
  if (store[WHO]) Object.keys(store[WHO]).forEach(function (k) { S[k] = store[WHO][k]; });
  function keep() { store[WHO] = S; try { sessionStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} document.dispatchEvent(new CustomEvent('cd-apps')); } // Racing looks at the apps

  // ---------- Parts ----------
  var NONE = '<span class="text-body-muted" translate="no">–</span>';
  var V = function (v, unit) { return v === null || v === '' ? NONE : '<span translate="no">' + esc(v) + (unit ? ' ' + unit : '') + '</span>'; };
  var button = function (act, text, kind, more) { return '<button class="btn btn-md btn-' + (kind || 'secondary') + '" type="button" data-pf="' + act + '"' + (more || '') + '>' + text + '</button>'; };
  // In the window a section's title is an h3 under Profile, so what is in it goes two levels down
  var H = function (n) { return 'h' + (n + (modal && modal.open ? 2 : 0)); };
  var card = function (title, action, body, cls) {
    var id = 'pf-' + title.toLowerCase().replace(/[^a-z]+/g, '-');
    return '<section class="card pf-card' + (cls ? ' ' + cls : '') + '" aria-labelledby="' + id + '"><div class="pf-head"><' + H(2) + ' class="font-title-4-mobile lg:font-title-4" id="' + id + '">' + title + '</' + H(2) + '>' + (action || '') + '</div>' + body + '</section>';
  };
  var edit = function (act, name) { return button(act, 'Edit', 'secondary', ' aria-haspopup="dialog" aria-label="' + name + '"'); };
  var facts = function (rows, cls) { return '<dl class="pf-facts' + (cls ? ' ' + cls : '') + '">' + rows.map(function (r) { return '<div><dt class="font-label text-body-muted">' + r[0] + '</dt><dd class="font-text-default">' + r[1] + '</dd></div>'; }).join('') + '</dl>'; };
  var row = function (o) { // a name, what it is, and its action at the end
    return '<li class="pf-row"><div class="pf-row-main"><p class="flex flex-wrap items-center gap-2"><span class="font-text-default-semibold"' + (o.brand ? ' translate="no"' : '') + '>' + o.name + '</span>' + (o.tag || '') + '</p>' + (o.text || '') + '</div>' + (o.end ? '<div class="pf-row-end">' + o.end + '</div>' : '') + '</li>';
  };
  var small = function (html) { return '<p class="font-text-small text-body-muted">' + html + '</p>'; };
  var site = function (text, cls, end) { return '<a' + (cls ? ' class="' + cls + '"' : '') + ' href="' + SITE + '" target="_blank" rel="noopener">' + text + (end || '') + '</a>'; }; // a page on the website, in a new tab
  var siteRow = function (text) { return '<li class="pf-row pf-site">' + site('<span>' + text + '</span>', 'font-text-default-semibold', CD_ICON('external', 'text-body-subtle')) + '</li>'; };
  var sw = function (id, on, name) { return '<button class="switch" type="button" role="switch" aria-checked="' + on + '" aria-label="' + name + '" data-pf-switch="' + id + '"><span></span></button>'; };
  var CONNECTED = '<span class="tag tag-success">Connected</span>', BETA = '<span class="tag tag-accent-soft whitespace-nowrap">Beta</span>'; // Beta: as in the Passport's sidebar

  // ---------- The sections ----------
  var DRAW = {
    details: function () {
      return card('About you', edit('details', 'Edit details'), facts([
        ['First name', V(S.first)], ['Last name', V(S.last)], ['Date of birth', S.dob ? date(S.dob) : NONE], ['Sex', S.sex ? label(SEX, S.sex) : NONE],
        ['Height', V(S.height, 'cm')], ['Weight', V(S.weight && number(S.weight, S.weight % 1 ? 1 : 0), 'kg')], ['Country', V(S.country)], ['City', V(S.city)], ['Phone number', V(S.phone)]]));
    },
    training: function () {
      var wkg = S.weight ? number(S.ftp / S.weight, 1) : null, total = S.week.reduce(function (a, b) { return a + b; }, 0), max = Math.max.apply(null, S.week.concat(60));
      return card('Training details', edit('training', 'Edit training settings'), facts([
          ['FTP', V(S.ftp, 'w')], ['W/kg', V(wkg)], ['Critical power', V(S.cp, 'w')], ['W\'', V(S.w && number(S.w, S.w % 1 ? 1 : 0), 'kJ')],
          ['Cycling max HR', V(S.maxhr, 'bpm')], ['Cycling LTHR', V(S.lthr, 'bpm')], ['Resting HR', V(S.rest, 'bpm')]], 'is-numbers')) + zonesCard() +
        card('Week availability', edit('week', 'Edit availability'), '<ul class="pf-week">' + S.week.map(function (m, i) {
          return '<li' + (m ? '' : ' class="is-off"') + '><span class="font-label text-body-muted"><span class="sr-only">' + DAYS[i] + '</span><span aria-hidden="true">' + DAYS[i].slice(0, 3) + '</span></span>' +
            '<span class="pf-bar" aria-hidden="true"><i style="height:' + Math.round(m / max * 100) + '%"></i></span>' + (m ? '<span class="font-text-default-semibold tabular-nums" translate="no">' + dur(m) + '</span>' : '<span class="font-text-default text-body-muted"><span class="sr-only">Rest</span><span aria-hidden="true">–</span></span>') + '</li>';
        }).join('') + '</ul><div class="hdivider" role="presentation"></div><p class="flex items-baseline justify-between gap-4"><span class="font-label text-body-muted">Total hours a week</span><span class="font-title-4-mobile lg:font-title-4" translate="no">' + dur(total) + '</span></p>') +
        card('Your goal', edit('goal', 'Edit goal'), facts([['Primary goal', S.goal === 'custom' && S.prompt ? '<span translate="no">“' + esc(S.prompt) + '”</span>' : label(GOALS, S.goal)]].concat(S.goal !== 'custom' && S.prompt ? [['In your words', '<span translate="no">“' + esc(S.prompt) + '”</span>']] : []), 'is-wide') +
          '<div class="hdivider" role="presentation"></div><div class="flex items-start justify-between gap-4"><div class="flex min-w-0 flex-col gap-1"><p class="font-text-default-semibold" id="pf-plan">Let CD Coach build my plan</p>' +
          small('We\'ll generate weekly workouts from your goal, availability and recent training, and sync them to your calendar. Turn off anytime.') + '</div>' + sw('plan', S.plan, 'Let CD Coach build my plan') + '</div>') +
        card('Cycling background', edit('background', 'Edit background'), facts([
          ['How long have you been cycling?', label(TENURE, S.tenure)], ['How would you describe your current cycling level?', label(LEVEL, S.level)],
          ['How many hours per week do you currently train?', label(HOURS, S.hours)], ['What drives your training?', label(DRIVE, S.drive)],
          ['Where do you train most?', label(WHERE, S.where)], ['I\'m currently managing...', S.issues.map(function (x) { return '<span class="block">' + label(ISSUES, x) + '</span>'; }).join('') + (S.other ? '<span class="block" translate="no">' + esc(S.other) + '</span>' : '')]], 'is-pairs'));
    },
    apps: function () {
      var on = APPS.filter(function (a) { return S.apps.indexOf(a.id) >= 0; }), off = APPS.filter(function (a) { return S.apps.indexOf(a.id) < 0; });
      var gives = function (a) { return '<ul class="pf-gives">' + a.gives.map(function (g) { return '<li>' + g + '</li>'; }).join('') + '</ul>'; };
      var guide = site('Apps & devices', 'btn btn-md btn-ghost btn-icon-end', CD_ICON('external')); // beside the apps still to connect, or the connected ones when there are no more
      return (on.length ? card('Connected apps', off.length ? '' : guide, '<ul class="pf-list">' + on.map(function (a) {
          return row({ name: a.name, brand: 1, tag: (a.beta ? BETA : '') + CONNECTED, text: gives(a) + (a.as ? small('Linked as ' + esc(S.first + ' ' + S.last)) : '') + (a.via ? '<p class="mt-2 font-label text-body-muted">Also syncing via Intervals.icu</p><p class="flex flex-wrap gap-1" translate="no">' + a.via.map(function (v) { return '<span class="tag tag-neutral">' + v + '</span>'; }).join('') + '</p>' : ''),
            end: a.manage ? '<a class="btn btn-md btn-secondary" href="' + a.manage + '" target="_blank" rel="noopener">Manage</a>' : button('disconnect:' + a.id, 'Disconnect', 'ghost', ' aria-label="Disconnect ' + a.name + '"') });
        }).join('') + '</ul>') : '') +
        (off.length ? card('Connect more apps', guide, '<ul class="pf-list">' + off.map(function (a) { return row({ name: a.name, brand: 1, tag: a.beta ? BETA : '', text: gives(a), end: button('connect:' + a.id, 'Connect', 'secondary', ' aria-label="Connect ' + a.name + '"') }); }).join('') + '</ul>') : '') +
        card('Calendar subscription', S.calendar ? '<span class="tag tag-success">On</span>' : button('calendar-on', 'Connect', 'secondary', ' aria-label="Connect your calendar"'),
          small('See your workouts and races in your Google, Apple or Outlook calendar') + (S.calendar ? '<div class="field"><label class="field-label" for="pf-cal">Paste this link into your calendar</label><div class="flex flex-wrap gap-2"><input class="input min-w-0 flex-[1_1_180px]" id="pf-cal" readonly translate="no" value="https://example.com/calendar/' + WHO + '.ics">' + button('copy', 'Copy') + '</div></div>' +
            small('Anyone with this link can see your training plan.') + '<div class="flex justify-end">' + button('calendar-off', 'Turn off', 'ghost') + '</div>' : ''));
    },
    notifications: function () {
      var cell = function (n, ch, name) { return '<div class="pf-cell' + (n[3].indexOf(ch) >= 0 ? '' : ' is-none') + '">' + (n[3].indexOf(ch) >= 0 ? '<span class="pf-channel font-label text-body-muted" aria-hidden="true">' + name + '</span>' + sw(n[0] + '.' + ch, S.notes[n[0]][ch], n[1] + ': ' + name) : '<span class="text-body-subtle" aria-hidden="true">–</span>') + '</div>'; };
      return '<section class="card pf-card" aria-label="Notifications">' + small('Choose how the coach reaches you for each event. You can change these any time.') +
        '<div class="pf-notes"><div class="pf-note pf-note-head font-label text-body-muted" aria-hidden="true"><span></span><span class="pf-cell">Email</span><span class="pf-cell">Push</span></div>' +
        NOTES.map(function (n) { return '<div class="pf-note" role="group" aria-label="' + n[1] + '"><div class="flex min-w-0 flex-col gap-1"><p class="font-text-default-semibold">' + n[1] + '</p>' + small(n[2]) + '</div>' + cell(n, 'email', 'Email') + cell(n, 'push', 'Push') + '</div>'; }).join('') + '</div></section>';
    },
    subscription: function () {
      var trial = S.sub.status === 'trial';
      return card('Your plan', trial ? button('subscribe', 'View plans', 'primary') : button('manage', 'Manage subscription'), facts([
          ['Status', '<span class="tag ' + (trial ? 'tag-info' : 'tag-success') + '">' + (trial ? 'Trial' : 'Active') + '</span>']].concat(trial ? [] : [['Plan', 'Yearly']], [[trial ? 'Trial ends' : 'Renews', date(S.sub.until)]])) +
          '<p class="font-text-small text-body-muted" role="status" data-pf-note hidden></p>') +
        card('Redeem a code', '', small('Got a coupon? Enter it below to add free weeks to your subscription. Discount codes are applied at checkout.') +
          '<form class="field" data-pf-code novalidate><label class="field-label" for="pf-code">Code</label><div class="flex flex-wrap gap-2"><input class="input min-w-0 flex-[1_1_180px]" id="pf-code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Enter your code" aria-describedby="pf-code-out"><button class="btn btn-lg btn-secondary" disabled>Apply</button></div><p id="pf-code-out" role="status"></p></form>');
    },
    account: function () {
      var only = [S.password, S.google, S.apple].filter(Boolean).length < 2;
      var login = function (id, name) {
        var stuck = S[id] && only;
        return row({ name: name, brand: 1, tag: S[id] ? CONNECTED : '', text: small(stuck ? 'Cannot unlink - set a password first so you keep a way to sign in.' : S[id] ? 'You can sign in with ' + name + '.' : 'Link your ' + name + ' account for faster sign-in.'),
          end: S[id] ? (stuck ? '' : button('unlink:' + id, 'Unlink account', 'ghost', ' aria-label="Unlink ' + name + '"')) : button('link:' + id, 'Link ' + name + ' account') });
      };
      return card('How you sign in', '', '<ul class="pf-list is-stack">' +
          row({ name: 'Email', text: '<p class="font-text-default text-body-muted [overflow-wrap:anywhere]" translate="no">' + esc(S.email) + '</p>' + (S.newEmail ? small('We sent a confirmation link to ' + esc(S.newEmail) + '. Open it within 24 hours to finish the change.') : ''), end: button('email', 'Change email', 'secondary', ' aria-haspopup="dialog"') }) +
          row({ name: 'Password', text: small(S.password ? 'Password is set.' : 'Your account has no password yet.'), end: button('password', S.password ? 'Change password' : 'Set a password', 'secondary', ' aria-haspopup="dialog"') }) +
          login('google', 'Google') + login('apple', 'Apple') + '</ul>') +
        card('Language and theme', '', '<div class="pf-two">' + ['language', 'theme'].map(function (k) {
          return '<div class="field"><span class="field-label" id="pf-' + k + '-label">' + (k === 'theme' ? 'Theme' : 'Language') + '</span><button class="input field-date" id="pf-' + k + '" type="button" aria-labelledby="pf-' + k + '-label pf-' + k + '-value"><span id="pf-' + k + '-value" data-select-value></span>' + CD_ICON('chevron-down', 'text-body-subtle') + '</button></div>';
        }).join('') + '</div>') +
        card('Delete account', button('delete', 'Delete account', 'delete', ' aria-haspopup="dialog"'), small('Permanently deletes your account and all of your data. This cannot be undone.') +
          '<p class="font-text-small text-body-muted" data-pf-note hidden></p>');
    },
    help: function () {
      return card('Guides', '', '<ul class="pf-list">' + GUIDES.map(siteRow).join('') + '</ul>') +
        card('Contact', '', '<div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3"><p class="font-text-default-semibold" translate="no">' + EMAIL + '</p><a class="btn btn-md btn-secondary" href="mailto:' + EMAIL + '">Send an email</a></div>') +
        card('Mobile app', '', '<ul class="pf-list">' + ['Download for iOS', 'Download for Android'].map(siteRow).join('') + '</ul>') +
        '<p class="pf-legal font-text-small">' + site('Terms') + site('Privacy') + '</p>';
    }
  };

  // Zones: where they come from is the rider's choice, the same one as in Power and in a lactate test's page (zones.js). With
  // no test that gives zones there is nothing to choose: only the zones. The FTP and LTHR are the ones changed here
  var Z = window.cdZones, L = window.cdLab;
  function sources() { // the latest test of each kind, and the one in use when it is an older one
    var used = Z.inUse(), out = [];
    ['lactate', 'vo2'].forEach(function (k) { [L.offered(k), used && used.kind === k ? used : null].forEach(function (t) { if (t && out.indexOf(t) < 0) out.push(t); }); });
    return out;
  }
  function zonesCard() {
    var tests = sources(), used = Z.inUse(), u = used && L.limits(used), vt = used && used.kind === 'vo2';
    var opt = function (id, name, text, note, href) {
      return '<div class="pf-from"><label><input class="radio" type="radio" name="pf-from" value="' + id + '"' + ((used ? used.id : 'ftp') === id ? ' checked' : '') + '><span class="flex min-w-0 flex-col gap-1"><span class="font-text-default-semibold" id="pf-from-' + id + '">' + name + '</span><span class="font-text-small text-body-muted">' + text + '</span>' + (note ? small(note).replace(/^<p/, '<span').replace(/p>$/, 'span>') : '') + '</span></label>' +
        (href ? '<a class="btn btn-md btn-ghost" href="' + href + '" id="pf-see-' + id + '" aria-labelledby="pf-see-' + id + ' pf-from-' + id + '">See test</a>' : '') + '</div>';
    };
    var choice = !tests.length ? '' : '<fieldset class="pf-froms"><legend class="font-label text-body-muted">Based on</legend>' +
      opt('ftp', 'FTP and threshold heart rate', '<span translate="no">' + S.ftp + ' w' + (S.lthr ? ' · ' + S.lthr + ' bpm' : '') + '</span>') +
      tests.map(function (t) {
        var x = L.limits(t), a = L.threshold(t, 'lt1'), b = L.threshold(t, 'lt2'), n = t.kind === 'vo2' ? 'VT' : 'LT', due = L.due(t), val = function (l) { return x.power ? l.at + ' w' : l.hr + ' bpm'; };
        return opt(t.id, t.kind === 'vo2' ? 'VO2 max test' : 'Lactate test', '<span>' + L.date(t.date) + '</span><span translate="no"> · ' + (n + '1 ' + val(a)).replace(/ /g, '\u00a0') + ' · ' + (n + '2 ' + val(b)).replace(/ /g, '\u00a0') + '</span>',
          due && due.over ? 'It is ' + due.months + ' months old: time to test again.' : '', location.pathname.indexOf('profile.html') < 0 ? '#lab-test/' + t.id : 'lab-test.html?test=' + t.id);
      }).join('') + '</fieldset>';
    var say = !u ? ['Each zone is a share of your FTP or of your threshold heart rate.'] : [vt ? 'Z2 ends at VT1 and Z4 at VT2.' : 'Z2 ends at LT1 and Z4 at LT2.',
      u.power && u.heart ? 'For power, Z5 and up still come from your FTP.' : u.heart ? 'Your power zones still come from your FTP.' : 'Your heart rate zones still come from your threshold heart rate.'];
    return card('Training zones', '', choice + small(say.map(function (x) { return '<span>' + x + '</span>'; }).join(' ')) + (choice ? '<div class="hdivider" role="presentation"></div>' : '') +
      '<div class="pf-zones">' + zones('Power zones', u && u.power ? '' : 'Coggan 7-zone', Z.power(S.ftp), 'w') + zones('HR zones', u && u.heart ? '' : 'Coggan 5-zone', (u && u.heart) || S.lthr ? Z.heart(S.lthr) : null, 'bpm') + '</div>');
  }
  var COLORS = ['--color-zone-gray', '--color-zone-blue', '--color-zone-emerald', '--color-zone-amber', '--color-zone-orange', '--color-zone-red', '--color-chart-power'];
  function zones(title, model, rows, unit) {
    return '<div class="flex min-w-0 flex-col gap-2"><' + H(3) + ' class="flex flex-wrap items-baseline gap-x-2 font-text-default-semibold"><span>' + title + '</span>' + (model ? ' <span class="font-text-small text-body-muted">' + model + '</span>' : '') + '</' + H(3) + '>' +
      (rows ? '<ul class="pf-zone-rows">' + rows.map(function (z, i) {
        return '<li><i style="background:var(' + COLORS[i] + ')"></i><span class="font-text-small-semibold text-body-muted" translate="no">Z' + (i + 1) + '</span><span class="font-text-small text-body-muted" translate="no">' + z.share.replace('<', '&lt;') + '</span><span class="font-text-small-semibold tabular-nums" translate="no">' + z.from + (z.to === null ? '+' : '–' + z.to) + ' ' + unit + '</span></li>';
      }).join('') + '</ul>' : small('Set LTHR above to see absolute bpm.')) + '</div>';
  }

  // ---------- A form in a modal ----------
  var uid = 0;
  var field = function (f) { // k, label, type (text, number, select, date, area), unit, options, error
    var id = 'pf-f-' + f.k, v = f.value === null || f.value === undefined ? '' : f.value, err = f.error ? '<p class="field-error" id="' + id + '-error" hidden>' + f.error + '</p>' : '', input;
    if (f.type === 'select') return '<div class="field"><span class="field-label" id="' + id + '-label">' + f.label + '</span><button class="input field-date" id="' + id + '" type="button" aria-labelledby="' + id + '-label ' + id + '-value"><span id="' + id + '-value" data-select-value></span>' + CD_ICON('chevron-down', 'text-body-subtle') + '</button></div>';
    if (f.type === 'area') input = '<textarea class="input" id="' + id + '" rows="3" maxlength="500" placeholder="' + (f.hint || '') + '">' + esc(v) + '</textarea>';
    else input = '<input class="input" id="' + id + '" type="' + (f.type === 'password' || f.type === 'email' || f.type === 'tel' ? f.type : 'text') + '" autocomplete="' + (f.auto || 'off') + '"' + (f.type === 'number' ? '' : ' value="' + esc(v) + '"') + (f.hint ? ' placeholder="' + f.hint + '"' : '') + (f.type === 'date' ? ' inputmode="numeric" maxlength="10"' : '') + '>';
    return '<div class="field"><label class="field-label" for="' + id + '">' + f.label + '</label>' + (f.unit ? '<span class="field-unit">' + input + '<span translate="no" aria-hidden="true">' + f.unit + '</span></span>' : input) + err + '</div>';
  };
  // o: title, intro, fields, html, two (columns), save (the button), wide, ready(dialog), check(values, dialog): what is wrong as [key], done(values)
  function form(o, opener) {
    var d = document.createElement('dialog'), id = 'pf-modal-' + ++uid, get = {};
    d.className = 'modal pf-modal ' + (o.wide ? 'modal-check' : 'modal-form'); d.setAttribute('aria-labelledby', id);
    d.innerHTML = '<div class="modal-header"><h2 class="heading-l" id="' + id + '">' + o.title + '</h2><button class="icon-btn modal-close ml-auto" type="button" data-close aria-label="Close">' + CD_ICON('close', 'text-body-subtle') + '</button></div><div class="hdivider" role="presentation"></div>' +
      '<form class="flex flex-col gap-4" novalidate>' + (o.intro || '') + '<div class="' + (o.two ? 'pf-two' : 'flex flex-col gap-4') + '">' + (o.fields || []).map(field).join('') + '</div>' + (o.html || '') +
      '<div class="' + (o.wide ? 'modal-foot ' : '') + 'flex justify-end gap-2"><button class="btn btn-lg btn-ghost" type="button" data-close>Cancel</button><button class="btn btn-lg btn-primary" type="submit">' + (o.save || 'Save') + '</button></div></form>';
    document.body.appendChild(d);
    (o.fields || []).forEach(function (f) {
      var el = d.querySelector('#pf-f-' + f.k);
      if (f.type === 'select') { var s = window.cdSelect(el, { title: f.label, value: f.value || f.options[0][0], options: f.options.map(function (x) { return { value: x[0], label: x[1] }; }), onPick: function () { if (o.change) o.change(d, get); } }); get[f.k] = function () { return s.value(); }; return; }
      if (f.type === 'number') { var n = window.cdNumberField(el, { decimals: f.decimals || 0, digits: 3 }); if (f.value !== null) { el.value = number(f.value, f.value % 1 ? 1 : 0); el.dispatchEvent(new Event('input')); } get[f.k] = function () { return n.value(); }; }
      else get[f.k] = function () { return el.value.trim(); };
      if (f.type === 'date') el.addEventListener('input', function () { // 12/12/2000, the slashes on their own
        if (el.selectionStart !== el.value.length) return;
        var x = el.value.replace(/\D/g, '').slice(0, 8);
        el.value = [x.slice(0, 2), x.slice(2, 4), x.slice(4)].filter(Boolean).join('/');
      });
      el.addEventListener('input', function () { wrong(f.k, false); });
    });
    function wrong(k, bad) {
      var el = d.querySelector('#pf-f-' + k), p = d.querySelector('#pf-f-' + k + '-error');
      if (p) p.hidden = !bad;
      if (!el) return;
      el.classList.toggle('is-error', bad);
      if (bad) { el.setAttribute('aria-invalid', 'true'); if (p) el.setAttribute('aria-describedby', p.id); } else { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); }
    }
    var saved = null;
    d.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = {}; Object.keys(get).forEach(function (k) { v[k] = get[k](); });
      var bad = o.check ? o.check(v, d) : [];
      (o.fields || []).forEach(function (f) { if (f.type !== 'select') wrong(f.k, bad.indexOf(f.k) >= 0); });
      if (bad.length) { var first = d.querySelector('#pf-f-' + bad[0]) || d.querySelector('[data-first]'); if (first) first.focus(); return; }
      saved = v;
      window.cdCloseDialog(d);
    });
    d.addEventListener('close', function () { if (saved) { o.done(saved, d); keep(); draw(opener && opener.dataset.pf); say(o.said || 'Changes saved.'); if (o.after) o.after(); } setTimeout(function () { d.remove(); }, 0); });
    if (o.ready) o.ready(d);
    if (o.change) o.change(d, get);
    window.cdOpenDialog(d, opener);
  }
  // A question before something stops
  function ask(title, text, yes, opener, then) {
    var d = document.createElement('dialog'), id = 'pf-ask-' + ++uid, sure = false;
    d.className = 'modal coach-confirm wo-confirm'; d.setAttribute('aria-labelledby', id);
    d.innerHTML = '<div class="modal-header"><h2 class="heading-l" id="' + id + '">' + title + '</h2><button class="icon-btn modal-close ml-auto" type="button" data-close aria-label="Close">' + CD_ICON('close', 'text-body-subtle') + '</button></div><div class="hdivider" role="presentation"></div>' +
      '<p class="font-text-default text-body-muted">' + text + '</p><div class="flex justify-end gap-2"><button class="btn btn-lg btn-ghost" type="button" data-close>Cancel</button><button class="btn btn-lg btn-delete" type="button" data-coach-del-confirm data-pf-yes>' + yes + '</button></div>';
    document.body.appendChild(d);
    d.querySelector('[data-pf-yes]').addEventListener('click', function () { sure = true; window.cdCloseDialog(d); });
    d.addEventListener('close', function () { if (sure) { then(); keep(); draw(); heading().focus({ preventScroll: true }); } setTimeout(function () { d.remove(); }, 0); });
    window.cdOpenDialog(d, opener);
  }
  // The race timing, from its row here or from Racing. The rider signs in and allows it on its own page, so CD Coach never has the password; that page
  // is theirs, and here a note stands in for it. Then their races are looked for: with the first medals, or none under that account
  function timing(opener) {
    var d = document.createElement('dialog'), id = 'pf-link-' + ++uid, go = false, wait, T = CD_TIMING;
    d.className = 'modal modal-form pf-link'; d.setAttribute('aria-labelledby', id);
    document.body.appendChild(d);
    var step = function (title, html, buttons) {
      d.innerHTML = '<div class="modal-header"><h2 class="heading-l" id="' + id + '" tabindex="-1">' + title + '</h2><button class="icon-btn modal-close ml-auto" type="button" data-close aria-label="Close">' + CD_ICON('close', 'text-body-subtle') + '</button></div><div class="hdivider" role="presentation"></div>' +
        html + (buttons ? '<div class="flex flex-wrap justify-end gap-2">' + buttons.map(function (b) { return '<button class="btn btn-lg btn-' + b[2] + '" type="button" ' + (b[0] === 'close' ? 'data-close' : 'data-step="' + b[0] + '"') + '>' + b[1] + '</button>'; }).join('') + '</div>' : '');
      if (d.open) d.querySelector('h2').focus({ preventScroll: true });
    };
    var text = function (t) { return '<p class="font-text-default text-body-muted">' + t + '</p>'; };
    var STEP = {
      theirs: function () {
        step('Now on ' + T + '\'s page', text('You sign in there and allow CD Coach to read your results. You only do it once, and CD Coach never sees your password.') + small('This is a prototype: in the app, this step is ' + T + '\'s own page.'), [['close', 'Don\'t allow', 'ghost'], ['look', 'Allow', 'primary']]);
      },
      look: function () {
        if (S.apps.indexOf('timing') < 0) S.apps.push('timing');
        step('Connecting ' + T + '…', '<p class="pf-looking font-text-default text-body-muted" role="status"><i class="spinner" aria-hidden="true"></i><span>Looking for your races</span></p>');
        wait = setTimeout(STEP.found, 1600);
      },
      found: function () {
        var o = window.cdOutdoor ? window.cdOutdoor() : { count: 0 };
        if (!o.count) step('No races found', text('There are no results for ' + esc(S.first + ' ' + S.last) + ' yet. The next ones arrive on their own.') + text('Do you enter races with another account? Connect that one.'), [['theirs', 'Use another account', 'ghost'], ['close', 'Done', 'primary']]);
        else step(o.count + (o.count === 1 ? ' race found' : ' races found'), '<div class="pf-medals">' + o.medals.join('') + '</div>' + text('From ' + o.from + ' to ' + o.to + ', and ' + o.rides + ' are matched to their ride.'), [['close', 'Done', 'ghost'], ['medals', 'See your medals', 'primary']]);
      },
      medals: function () { go = true; window.cdCloseDialog(d); }
    };
    d.addEventListener('click', function (e) { var b = e.target.closest('[data-step]'); if (b) STEP[b.dataset.step](); });
    d.addEventListener('close', function () {
      clearTimeout(wait);
      if (S.apps.indexOf('timing') >= 0) {
        keep(); say('Connected');
        if (current) draw();
        if (go) { if (modal && modal.open) modal.close(); location.href = router ? '#racing/palmares' : 'racing.html#palmares'; }
        else if (opener.isConnected === false) { var h = modal && modal.open ? heading() : document.querySelector('[data-view]:not([hidden]) h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
      }
      setTimeout(function () { d.remove(); }, 0);
    });
    STEP.theirs();
    window.cdOpenDialog(d, opener);
  }
  document.addEventListener('click', function (e) { // Racing's button: over the page it is on, not in Profile
    var a = e.target.closest && e.target.closest('[data-pf-connect]'); if (!a) return;
    e.preventDefault(); e.stopImmediatePropagation(); timing(a);
  }, true);
  var radios = function (name, title, list, value, type) {
    return '<fieldset class="pf-options"><legend class="font-text-default-semibold">' + title + '</legend><div>' + list.map(function (x) {
      return '<div class="goal"><label class="goal-row"><input class="' + (type || 'radio') + '" type="' + (type || 'radio') + '" name="' + name + '" value="' + x[0] + '"' + ((type ? value.indexOf(x[0]) >= 0 : value === x[0]) ? ' checked' : '') + '><span class="font-text-default">' + x[1] + '</span></label></div>';
    }).join('') + '</div></fieldset>';
  };
  var picked = function (d, name) { return [].map.call(d.querySelectorAll('input[name="' + name + '"]:checked'), function (x) { return x.value; }); };
  var dobIso = function (s) { var m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s); if (!m) return null; var t = new Date(+m[3], m[2] - 1, +m[1]); return t.getDate() === +m[1] && t.getMonth() === m[2] - 1 && +m[3] >= 1900 && t < new Date() ? m[3] + '-' + m[2] + '-' + m[1] : null; };
  var take = function (v) { Object.keys(v).forEach(function (k) { S[k] = v[k]; }); };
  var out = function (v, lo, hi) { return v !== null && (v < lo || v > hi); };

  var ACT = {
    details: function (b) {
      form({ title: 'Edit details', two: true, wide: true, fields: [
        { k: 'first', label: 'First name', value: S.first, auto: 'given-name', error: 'Enter your first name' }, { k: 'last', label: 'Last name', value: S.last, auto: 'family-name', error: 'Enter your last name' },
        { k: 'dob', label: 'Date of birth', type: 'date', value: S.dob.split('-').reverse().join('/'), hint: 'DD/MM/YYYY', error: 'Enter a valid date, as DD/MM/YYYY' }, { k: 'sex', label: 'Sex', type: 'select', value: S.sex || 'other', options: SEX },
        { k: 'height', label: 'Height', type: 'number', unit: 'cm', value: S.height, error: 'Enter a height between 100 and 230' }, { k: 'weight', label: 'Weight', type: 'number', decimals: 1, unit: 'kg', value: S.weight, error: 'Enter a weight between 30 and 200' },
        { k: 'country', label: 'Country', value: S.country, auto: 'country-name' }, { k: 'city', label: 'City', value: S.city, auto: 'address-level2' }, { k: 'phone', label: 'Phone number', type: 'tel', value: S.phone, auto: 'tel' }],
        check: function (v) { return [!v.first && 'first', !v.last && 'last', !dobIso(v.dob) && 'dob', out(v.height, 100, 230) && 'height', out(v.weight, 30, 200) && 'weight'].filter(Boolean); },
        done: function (v) { v.dob = dobIso(v.dob); take(v); } }, b);
    },
    training: function (b) {
      var bpm = 'Enter a value between 25 and 240';
      form({ title: 'Edit training settings', two: true, wide: true, intro: small('W/kg and your zones are worked out from these numbers.'), fields: [
        { k: 'ftp', label: 'FTP', type: 'number', unit: 'w', value: S.ftp, error: 'Enter an FTP between 50 and 600' }, { k: 'maxhr', label: 'Cycling max HR', type: 'number', unit: 'bpm', value: S.maxhr, error: bpm },
        { k: 'cp', label: 'Critical power', type: 'number', unit: 'w', value: S.cp, error: 'Enter a value between 50 and 600' }, { k: 'lthr', label: 'Cycling LTHR', type: 'number', unit: 'bpm', value: S.lthr, error: bpm },
        { k: 'w', label: 'W\'', type: 'number', decimals: 1, unit: 'kJ', value: S.w, error: 'Enter a value between 1 and 100' }, { k: 'rest', label: 'Resting HR', type: 'number', unit: 'bpm', value: S.rest, error: bpm }],
        check: function (v) { return [(!v.ftp || out(v.ftp, 50, 600)) && 'ftp', out(v.cp, 50, 600) && 'cp', out(v.w, 1, 100) && 'w'].concat(['maxhr', 'lthr', 'rest'].map(function (k) { return out(v[k], 25, 240) && k; })).filter(Boolean); }, done: take }, b);
    },
    week: function (b) {
      var week = S.week.map(function (m) { return { on: m > 0, min: m || 60 }; });
      form({ title: 'Edit availability', wide: true, intro: small('Turn on the days you could train and set how long. The others are rest days.'),
        html: '<div class="onb-box pf-days">' + DAYS.map(function (n, i) {
          return '<div class="onb-day" data-i="' + i + '"><span class="flex min-w-0 flex-1 items-center gap-2"><button class="switch-sm" id="pf-day-' + i + '" type="button" role="switch" aria-labelledby="pf-day-' + i + '-l"><span></span></button><label class="flex-1 cursor-pointer py-2 font-text-default" for="pf-day-' + i + '" id="pf-day-' + i + '-l">' + n + '</label></span><span class="font-text-small text-body-muted" data-rest>Rest</span>' +
            '<span class="flex items-center gap-1" role="group" aria-labelledby="pf-day-' + i + '-l" data-time><button class="icon-btn" type="button" data-m="-30" aria-label="30 minutes less">' + CD_ICON('minus') + '</button><span class="min-w-16 text-center font-text-default-semibold tabular-nums" aria-live="polite" translate="no" data-value></span><button class="icon-btn" type="button" data-m="30" aria-label="30 minutes more">' + CD_ICON('plus') + '</button></span></div>';
        }).join('') + '</div><p class="flex items-baseline justify-between gap-4"><span class="font-label text-body-muted">Total hours a week</span><span class="font-title-4-mobile lg:font-title-4" role="status" translate="no" data-total></span></p>',
        ready: function (d) {
          var show = function () {
            week.forEach(function (x, i) {
              var r = d.querySelector('[data-i="' + i + '"]');
              r.classList.toggle('is-off', !x.on); r.querySelector('[role="switch"]').setAttribute('aria-checked', String(x.on));
              r.querySelector('[data-rest]').hidden = x.on; r.querySelector('[data-time]').hidden = !x.on; r.querySelector('[data-value]').textContent = dur(x.min);
              r.querySelectorAll('[data-m]').forEach(function (m) { var to = x.min + +m.dataset.m; if (to < 30 || to > 480) m.setAttribute('aria-disabled', 'true'); else m.removeAttribute('aria-disabled'); });
            });
            d.querySelector('[data-total]').textContent = dur(week.reduce(function (t, x) { return t + (x.on ? x.min : 0); }, 0));
          };
          d.addEventListener('click', function (e) {
            var r = e.target.closest('[data-i]'), s = e.target.closest('[role="switch"]'), m = e.target.closest('[data-m]'); if (!r) return;
            var x = week[+r.dataset.i];
            if (s) x.on = !x.on; else if (m && !m.hasAttribute('aria-disabled')) x.min += +m.dataset.m; else return;
            show();
          });
          show();
        }, done: function () { S.week = week.map(function (x) { return x.on ? x.min : 0; }); } }, b);
    },
    goal: function (b) {
      form({ title: 'Edit goal', wide: true, intro: radios('pf-goal', 'Primary goal', GOALS, S.goal), fields: [{ k: 'prompt', label: 'In your words', type: 'area', value: S.prompt, hint: 'Describe your personal goal', error: 'Describe your personal goal' }],
        check: function (v, d) { return picked(d, 'pf-goal')[0] === 'custom' && !v.prompt ? ['prompt'] : []; }, done: function (v, d) { S.goal = picked(d, 'pf-goal')[0]; S.prompt = v.prompt; } }, b);
    },
    background: function (b) {
      form({ title: 'Edit background', wide: true, fields: [['tenure', 'How long have you been cycling?', TENURE], ['level', 'How would you describe your current cycling level?', LEVEL], ['hours', 'How many hours per week do you currently train?', HOURS], ['drive', 'What drives your training?', DRIVE], ['where', 'Where do you train most?', WHERE]]
          .map(function (f) { return { k: f[0], label: f[1], type: 'select', options: f[2], value: S[f[0]] }; }),
        html: radios('pf-issue', 'I\'m currently managing...', ISSUES, S.issues, 'checkbox') + '<p class="field-error" id="pf-issue-error" hidden>Tick at least one option to continue, or "No physical issues" if nothing applies.</p>' + field({ k: 'other', label: 'Other', type: 'area', value: S.other, hint: 'Anything else the Coach should know? Just type it here.' }),
        ready: function (d) {
          var all = d.querySelectorAll('[name="pf-issue"]'); all[0].dataset.first = '';
          all.forEach(function (c) { c.addEventListener('change', function () { if (c.checked) all.forEach(function (x) { if (x !== c && (c.value === 'none' || x.value === 'none')) x.checked = false; }); d.querySelector('#pf-issue-error').hidden = true; }); });
        },
        check: function (v, d) { var none = !picked(d, 'pf-issue').length; d.querySelector('#pf-issue-error').hidden = !none; return none ? ['issue'] : []; },
        done: function (v, d) { take(v); S.issues = picked(d, 'pf-issue'); S.other = d.querySelector('#pf-f-other').value.trim(); } }, b);
    },
    email: function (b) {
      form({ title: 'Change email', save: 'Send confirmation link', said: 'Confirmation link sent.', intro: small('Your account uses ' + esc(S.email) + '. We\'ll send a confirmation link to the new address. Your email changes only after you click it.'),
        fields: [{ k: 'email', label: 'New email', type: 'email', auto: 'email', error: 'Enter a valid email address' }].concat(S.password ? [{ k: 'pass', label: 'Current password', type: 'password', auto: 'current-password', error: 'Enter your current password' }] : []),
        check: function (v) { return [!/^\S+@\S+\.\S+$/.test(v.email) && 'email', S.password && !v.pass && 'pass'].filter(Boolean); }, done: function (v) { S.newEmail = v.email; } }, b);
    },
    password: function (b) {
      form({ title: S.password ? 'Change password' : 'Set a password', fields: (S.password ? [{ k: 'now', label: 'Current password', type: 'password', auto: 'current-password', error: 'Enter your current password' }] : []).concat([{ k: 'next', label: 'New password', type: 'password', auto: 'new-password', hint: '8+ characters', error: 'Use 8 characters or more' }]),
        check: function (v) { return [S.password && !v.now && 'now', v.next.length < 8 && 'next'].filter(Boolean); }, done: function () { S.password = true; } }, b); // what is typed is never kept
    },
    delete: function (b) {
      form({ title: 'Delete account', save: 'Delete my account', said: 'This is a prototype: nothing was deleted.', intro: '<p class="font-text-default text-body-muted">This permanently deletes your account and everything in it: your activities, wellness history, training plans and coach conversations. It cannot be undone and we cannot recover it afterwards.</p>' +
          (S.sub.status === 'active' ? '<p class="font-text-default text-body-muted">Your subscription will be cancelled straight away and you won\'t be charged again.</p>' : ''),
        fields: [{ k: 'sure', label: 'Type DELETE to confirm.', error: 'Type DELETE to confirm.' }], ready: function (d) { d.querySelector('[type="submit"]').className = 'btn btn-lg btn-delete'; },
        check: function (v) { return v.sure === 'DELETE' ? [] : ['sure']; }, done: function () {}, after: function () { note('This is a prototype: nothing was deleted.'); } }, b);
    },
    connect: function (b, id) { if (id === 'timing') { timing(b); return; } S.apps.push(id); keep(); draw(); heading().focus({ preventScroll: true }); say('Connected'); },
    disconnect: function (b, id) { var a = APPS.filter(function (x) { return x.id === id; })[0], i = a.ask.indexOf('?') + 1; ask(a.ask.slice(0, i), a.ask.slice(i + 1), 'Disconnect', b, function () { S.apps = S.apps.filter(function (x) { return x !== id; }); }); },
    link: function (b, id) { S[id] = true; keep(); draw('unlink:' + id); say('Connected'); },
    unlink: function (b, id) { var n = id === 'google' ? 'Google' : 'Apple'; ask('Unlink ' + n + '?', 'You will no longer be able to sign in with ' + n + '.', 'Unlink account', b, function () { S[id] = false; }); },
    'calendar-on': function () { S.calendar = true; keep(); draw('copy'); },
    'calendar-off': function (b) { ask('Turn off the calendar subscription?', 'Calendars subscribed to it will stop updating.', 'Turn off', b, function () { S.calendar = false; }); },
    copy: function (b) { var i = box.querySelector('#pf-cal'); i.select(); if (navigator.clipboard) navigator.clipboard.writeText(i.value).catch(function () {}); b.textContent = 'Copied'; say('Copied'); setTimeout(function () { b.textContent = 'Copy'; }, 2000); },
    manage: function () { note('In the app, this opens the payment page.'); }, subscribe: function () { note('In the app, this opens the payment page.'); }
  };
  function note(text) { var p = box.querySelector('[data-pf-note]'); p.textContent = text; p.hidden = false; } // under what was pressed

  // ---------- Drawing ----------
  var body = box.querySelector('[data-profile-body]'), title = view.querySelector('h1'), who = box.querySelector('[data-profile-who]'), current = '';
  function heading() { return modal && modal.open ? modal.querySelector('[data-pf-title]') : title; }
  function draw(focus) {
    var at = !focus && body.contains(document.activeElement) && document.activeElement.id; // drawn again (another language): the focus stays in its field
    body.innerHTML = DRAW[current]();
    who.hidden = current !== 'details';
    who.querySelector('[data-profile-name]').textContent = S.first + ' ' + S.last;
    who.querySelector('[data-profile-email]').textContent = S.email;
    if (current === 'account') ['language', 'theme'].forEach(function (k) {
      var sel = document.getElementById(k + '-select');
      window.cdSelect(body.querySelector('#pf-' + k), { title: k === 'theme' ? 'Theme' : 'Language', value: sel.value, options: [].map.call(sel.options, function (o) { return { value: o.value, label: o.dataset.en || o.textContent }; }),
        onPick: function (v) { sel.value = typeof v === 'object' ? v.value : v; sel.dispatchEvent(new Event('change', { bubbles: true })); } });
    });
    if (focus) { var b = body.querySelector('[data-pf="' + focus + '"]'); if (b) b.focus({ preventScroll: true }); }
    if (at && document.getElementById(at)) document.getElementById(at).focus({ preventScroll: true });
  }
  box.addEventListener('click', function (e) {
    var s = e.target.closest('[data-pf-switch]'), b = e.target.closest('[data-pf]');
    if (s) {
      var on = s.getAttribute('aria-checked') !== 'true', k = s.dataset.pfSwitch.split('.');
      s.setAttribute('aria-checked', String(on));
      if (k.length > 1) S.notes[k[0]][k[1]] = on; else S[k[0]] = on;
      keep();
    } else if (b) { var a = b.dataset.pf.split(':'); ACT[a[0]](b, a[1]); }
  });
  // Where the zones come from. The choice can also change elsewhere (Power, the test's page), and so can the tests
  box.addEventListener('change', function (e) { if (e.target.name === 'pf-from') Z.use(e.target.value); });
  ['cd-zones', 'cd-lab', 'cd-deleted'].forEach(function (n) {
    document.addEventListener(n, function () {
      if (current !== 'training') return;
      var had = document.activeElement && document.activeElement.name === 'pf-from';
      draw();
      if (had) { var r = body.querySelector('[name="pf-from"]:checked'); if (r) r.focus({ preventScroll: true }); }
    });
  });
  // The code: RIDE4 adds four weeks, any other isn't known (prototype)
  box.addEventListener('input', function (e) { if (e.target.id === 'pf-code') { e.target.form.querySelector('button').disabled = !e.target.value.trim(); e.target.classList.remove('is-error'); box.querySelector('#pf-code-out').textContent = ''; } });
  box.addEventListener('submit', function (e) {
    e.preventDefault();
    var i = box.querySelector('#pf-code'), good = i.value.trim().toUpperCase() === 'RIDE4';
    if (good) { var t = new Date(S.sub.until + 'T12:00:00'); t.setDate(t.getDate() + 28); S.sub.until = t.toISOString().slice(0, 10); keep(); draw(); i = box.querySelector('#pf-code'); }
    var p = box.querySelector('#pf-code-out');
    p.className = good ? 'font-text-small text-good' : 'field-error';
    p.textContent = good ? (S.sub.status === 'trial' ? 'Done - your trial now ends on ' : 'Done - your next renewal is now ') + date(S.sub.until) + '.' : 'We don\'t recognise that code.';
    if (!good) i.classList.add('is-error');
    i.focus();
  });

  function show(key) {
    if (modalOn()) { fromAddress(key); return; }
    var s = SECTIONS.filter(function (x) { return x[0] === key; })[0] || SECTIONS[0], moved = current && current !== s[0];
    current = s[0];
    title.dataset.titleIcon = ''; // the title and its icon on one line (prototype.css)
    title.innerHTML = CD_ICON(s[2], 'title-icon') + '<span>' + s[1] + '</span>';
    title.tabIndex = -1;
    nav.querySelectorAll('a').forEach(function (a) { if (a.dataset.section === current) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.title = s[1] + ' · Profile - CD Coach';
    draw();
    var bar = nav.closest('[data-sidebar]'), cur = nav.querySelector('[aria-current]');
    if (bar && bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: Math.max(0, cur.offsetLeft - bar.offsetLeft - (bar.clientWidth - cur.offsetWidth) / 2), behavior: moved && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
  }
  nav.querySelectorAll('a').forEach(function (a) {
    var s = SECTIONS.filter(function (x) { return x[0] === a.dataset.section; })[0];
    if (s) a.insertAdjacentHTML('afterbegin', CD_ICON(s[2], 'side-tab-icon'));
  });

  // ---------- On desktop, a window ----------
  // From 1024px, in the artifact (the separate profile.html is always a page): the sections in a list on the left, the same content on the right, over the page the rider
  // is on. The address stays that page's. The content is the page's own, moved here while the modal is open.
  var wide = window.matchMedia('(min-width: 1024px)');
  var busy = 0;
  function modalOn() { return !!router && wide.matches; }
  function build() {
    modal = document.createElement('dialog');
    modal.className = 'modal pf-dialog';
    modal.setAttribute('aria-labelledby', 'pf-dialog-title');
    modal.innerHTML = '<div class="pf-dialog-head"><h2 class="font-text-large-semibold" id="pf-dialog-title">Profile</h2><button class="icon-btn modal-close ml-auto" type="button" data-close aria-label="Close">' + CD_ICON('close', 'text-body-subtle') + '</button></div>' +
      '<div class="pf-dialog-cols"><nav class="pf-dialog-side" aria-label="Settings sections"><ul class="sidebar-list">' + SECTIONS.map(function (s) {
        return '<li><button class="tab" type="button" data-section="' + s[0] + '">' + CD_ICON(s[2], 'side-tab-icon') + s[1] + '</button></li>';
      }).join('') + '</ul></nav><div class="pf-dialog-main"><h3 class="font-title-3-mobile lg:font-title-3" tabindex="-1" data-pf-title></h3></div></div>';
    document.body.appendChild(modal);
    modal.querySelector('nav').addEventListener('click', function (e) { var b = e.target.closest('[data-section]'); if (b && b.dataset.section !== current) pick(b.dataset.section); });
    modal.addEventListener('click', function (e) { if (e.target.closest('a[href^="#"]')) window.cdCloseDialog(modal); }); // a link to a test: the page under it
    modal.addEventListener('close', function () { clearTimeout(busy); window.cdBusy(box, false, { now: true }); view.appendChild(box); });
  }
  function pick(key) {
    var s = SECTIONS.filter(function (x) { return x[0] === key; })[0] || SECTIONS[0], main = modal.querySelector('.pf-dialog-main');
    current = s[0];
    modal.querySelector('[data-pf-title]').textContent = s[1];
    modal.querySelectorAll('nav [data-section]').forEach(function (b) { if (b.dataset.section === current) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    clearTimeout(busy); window.cdBusy(box, false, { now: true }); // from one section to another before it was ready
    draw();
    main.scrollTop = 0;
    // each section loads for a moment, as in the page (openPage in app.js): the large loader, in the middle of the space under
    // the title, whatever the section has in it. offset*, as the window can still be opening (scaled)
    var name = modal.querySelector('[data-pf-title]'), top = name.offsetTop + name.offsetHeight, end = main.offsetTop + main.clientHeight;
    window.cdBusy(box, true, { mode: 'page', delay: 0, keep: '[data-busy-keep]', at: { x: box.offsetWidth / 2, y: (top + end) / 2 - box.offsetTop } });
    busy = setTimeout(function () { window.cdBusy(box, false); }, 600);
  }
  function openModal(key, opener) {
    if (!modal) build();
    if (modal.open) return;
    modal.querySelector('.pf-dialog-main').appendChild(box);
    window.cdOpenDialog(modal, opener);
    pick(key);
  }
  // Any link to Profile opens it over the page (captured: the account menu keeps its clicks to itself), once the menu has closed
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#profile"]');
    if (!a || !modalOn() || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    setTimeout(function () { openModal(a.getAttribute('href').split('/')[1], a); }, 0);
  }, true);
  // Its own address (a link from elsewhere): over Overview
  function fromAddress(key) {
    history.replaceState(history.state, '', '#overview');
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    openModal(key);
  }
  // A browser window made narrower goes to the page, and made wider to the window (a tablet turned on its side), unless a form is open
  wide.addEventListener('change', function () {
    if (!wide.matches) { if (modal && modal.open) { modal.close(); location.hash = '#profile/' + current; } }
    else if (router && !view.hidden && !document.querySelector('dialog[open]')) fromAddress(current);
  });

  // Numbers and dates follow the language
  new MutationObserver(function () { if (current && !document.querySelector('dialog[open]:not(.pf-dialog)')) draw(); }).observe(root, { attributes: true, attributeFilter: ['lang'] });

  // The separate page follows its own address; in the artifact, the router calls __profileRender
  window.__profileRender = show;
  if (!router) {
    window.addEventListener('hashchange', function () { show(location.hash.slice(1)); window.scrollTo(0, 0); });
    show(location.hash.slice(1));
  }
})();
