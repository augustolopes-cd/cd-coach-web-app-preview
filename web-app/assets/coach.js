// Coach (chat): talk to the AI coach, in the Passport layout. The sidebar lists the chats (New chat and Your
// memories on top); the main column is one chat: its title, the messages and the composer pinned at the bottom.
// Phones and tablets: the Chats button (beside the composer) opens the list in a drawer from the left.
// The list: New chat and Your memories, then Recent, with a dot on the chats Coach opened that are not read and a "…" on
// each (Rename, Delete). How many are new is on Coach in the navigation too (app.js).
// Your memories is a page of its own (#coach/memories), opened from the sidebar and the drawer.
// Groups of chats: a prototype switch, off by default (Admin tools > WIP features > Chat groups). On, the list has the
// rider's groups and From Coach over Recent, and a chat moves by dragging it or from its menu.
// Prototype: the answers are written in advance. Starters and follow-up suggestions have real answers; anything else
// gets a short reply that says so. A new user (no rides yet) gets the empty-profile answer.
// Routes: #coach (new chat) and #coach/<chat> in the artifact; coach.html#<chat> in the multi-page prototype.
(function () {
  var view = document.querySelector('[data-view="coach"]');
  if (!view) return;
  var router = !!window.__cdRouter;
  var P = window.CD_P, PROFILE = window.CD_PROFILE || 'augusto', EMPTY = !!(P && P.empty);
  var FIRST = ((P && P.name) || 'Augusto Lopes').split(' ')[0];
  var link = function (page) { return router ? '#' + page : page + '.html'; };
  var href = function (id) { return router ? '#coach' + (id ? '/' + id : '') : '#' + (id || 'new'); };
  var currentId = function () { return (router ? location.hash.split('/')[1] : location.hash.slice(1)) || ''; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  // ---------- Answers ----------
  // A message is a list of blocks: p (HTML), h (heading), ul (HTML items), acts (activity rows), stats (number tiles),
  // metrics (Passport metric cards), cta (a link button). suggest: follow-up questions shown under the last answer.
  var A = {
    'what did you think of my last workout?': { blocks: [
      { p: 'Yesterday’s <strong>2 × 20 min at threshold</strong> was one of your best sessions this block. You held <strong>246 w and 248 w</strong>, 98–99% of your FTP, and your heart rate drifted only 3 bpm between the two efforts.' },
      { acts: [{ name: '2 × 20 min threshold', meta: 'Yesterday · 48.6 km · 1h32m · 198 w' }] },
      { ul: ['<strong>Pacing:</strong> even, both efforts within 1% of the target.', '<strong>Cadence:</strong> 92 rpm on average, a little higher than last month, which suits long climbs.', '<strong>Recovery:</strong> your HRV is back to normal this morning, so the load was right.'] },
      { p: 'Next time, ride the last 5 minutes of the second effort at 253 w. You’re ready for it.' }
    ], suggest: ['How am I recovering right now?', 'What should I focus on this week?'] },
    'compare this week with last week': { blocks: [
      { p: 'This week you’re on track for a bigger load, still well balanced:' },
      { stats: [{ label: 'Time', value: '11h20m', note: '+2h15m', tone: 'good' }, { label: 'Training load', value: '612 TSS', note: '+124', tone: 'good' }, { label: 'Distance', value: '318 km', note: '+46 km', tone: 'good' }, { label: 'Elevation', value: '5,840 m', note: '+1,210 m', tone: 'good' }] },
      { p: 'Most of the extra time was <strong>endurance in zone 2</strong>, which is what we wanted before the climbing block. The intensity didn’t change: two hard days, like last week.' },
      { p: 'Keep Sunday easy. Your load went up 25%, the most I’d add in a single week.' }
    ], suggest: ['How is my form trending?', 'What should I focus on this week?'] },
    'how am i recovering right now?': { blocks: [
      { p: 'You’re <strong>well recovered</strong> and ready for a hard session today.' },
      { stats: [{ label: 'Readiness', value: '82', note: 'Good', tone: 'good' }, { label: 'HRV', value: '94 ms', note: '+6 vs 7-day avg', tone: 'good' }, { label: 'Resting HR', value: '41 bpm', note: 'Normal' }, { label: 'Sleep', value: '7h48m', note: '+35m', tone: 'good' }] },
      { ul: ['Your HRV has been above your baseline for 3 days in a row.', 'Sleep was long and steady, with 1h50m of deep sleep.', 'Yesterday’s threshold work is already absorbed, so your legs should feel fresh.'] },
      { p: 'Go ahead with today’s plan: <strong>3 × 12 min sweet spot</strong> on the climb.' }
    ], suggest: ['What did you think of my last workout?', 'Compare this week with last week'] },
    'what should i focus on this week?': { blocks: [
      { p: 'This week is about <strong>long climbs at threshold</strong>, your strongest area, to get ready for the Serra da Estrela camp.' },
      { ul: ['<strong>Tuesday:</strong> 3 × 15 min at 238–250 w, seated, low cadence on the last one.', '<strong>Thursday:</strong> 4h endurance with two long climbs at tempo.', '<strong>Saturday:</strong> group ride, hard but with no structured efforts.', '<strong>Every ride over 2 hours:</strong> 90 g of carbs per hour.'] },
      { p: 'Keep the other days easy or off. Your form should peak next weekend.' }
    ], suggest: ['How is my form trending?', 'How am I recovering right now?'] },
    'how is my form trending?': { blocks: [
      { p: 'Your form is <strong>improving steadily</strong>. Your FTP is up 12 w since August and your VO2 max is the highest it’s been this season.' },
      { metrics: ['ftp', 'vo2'] },
      { stats: [{ label: 'Fitness', value: '98', note: '+7 in 6 weeks', tone: 'good' }, { label: 'Fatigue', value: '104', note: 'High' }, { label: 'Form', value: '−6', note: 'Productive', tone: 'good' }] },
      { p: 'Fatigue is a little above fitness, which is normal in a build block. After next week’s easier days your form should turn positive, right on time for the camp.' }
    ], suggest: ['What’s my biggest strength as a rider?', 'What should I focus on this week?'] },
    'what’s my biggest strength as a rider?': { blocks: [
      { p: 'Your biggest strength is <strong>sustained power on climbs</strong>. Your Passport has you as a <strong>Climber, with a 96% match</strong>.' },
      { ul: ['<strong>20 min power:</strong> 263 w, or 4.4 w/kg. That’s in the Competitive band.', '<strong>Power-to-weight:</strong> at 60 kg, every watt counts uphill.', '<strong>Repeatability:</strong> you lose less than 3% between long efforts.'] },
      { p: 'Your relative weakness is the sprint: your 5-second power is the lowest part of your profile. One short sprint session a week would help in race finales.' },
      { cta: { label: 'See your power profile', href: link('power-profile') } }
    ], suggest: ['How is my form trending?'] },
    'which race was my best?': { blocks: [
      { p: 'Your best race was <strong>stage 4 of the Volta ao Algarve</strong>. On the final climb to Malhão you held <strong>4.3 w/kg for 24 minutes</strong>, your best 20-minute power this year.' },
      { acts: [{ name: 'Volta ao Algarve · Stage 4', meta: '21 Feb · 162 km · 4h02m · 187 w' }] },
      { p: 'It was also your hardest race by training load: 312 TSS in 4 hours.' }
    ], suggest: ['Compare with last season'] },
    'compare with last season': { blocks: [
      { p: 'A clear step up from 2025:' },
      { stats: [{ label: 'Races', value: '7', note: '+2', tone: 'good' }, { label: 'Race distance', value: '1,284 km', note: '+310 km', tone: 'good' }, { label: 'Best 20 min', value: '263 w', note: '+11 w', tone: 'good' }, { label: 'Avg race power', value: '187 w', note: '+7 w', tone: 'good' }] },
      { p: 'The biggest difference is on long climbs: you finished every mountain stage with the front group this year.' }
    ], suggest: ['Which race was my best?'] }
  };
  // Questions in the starters and suggestions use a typographic apostrophe; typed ones may not
  var key = function (q) { return q.trim().toLowerCase().replace(/'/g, '’'); };
  var STARTERS = [
    { q: 'What did you think of my last workout?' },
    { q: 'Compare this week with last week' },
    { q: 'How am I recovering right now?' },
    { q: 'What should I focus on this week?' },
    { q: 'How is my form trending?' },
    { q: 'What’s my biggest strength as a rider?' }
  ];
  var NO_DATA = { blocks: [
    { p: 'I don’t have any rides from you yet, so I can’t answer that properly. Once you connect a device or upload a ride, I’ll look at your power, heart rate and recovery for you.' },
    { p: 'For now I know your starting FTP: <strong>' + esc((P && P.ftp) || '') + ' w</strong>, from when you signed up.' },
    { cta: { label: 'Connect a device', href: '#' } }
  ] };
  var FALLBACK = { blocks: [
    { p: 'In this prototype I can only answer the suggested questions. In the app, I’d look at your rides, your Passport and your plan to answer this.' }
  ], suggest: STARTERS.slice(0, 3).map(function (s) { return s.q; }) };
  var answerFor = function (q) { return EMPTY ? NO_DATA : A[key(q)] || FALLBACK; };

  // ---------- Chats and memories, per profile ----------
  var RACES = { blocks: [
    { p: 'You’ve completed <strong>7 races</strong> in 2026: 4 on the road, 1 virtual crit and 2 multi-day events.' },
    { h: 'Road & virtual races' },
    { acts: [
      { name: 'Zwift Crit Racing Club · Duchy Estate', meta: '8 Jan · 21.0 km · 31m · 231 w' },
      { name: 'Volta ao Algarve · Stage 4', meta: '21 Feb · 162 km · 4h02m · 187 w' },
      { name: 'Clássica da Arrábida', meta: '15 Mar · 178 km · 4h31m · 177 w' },
      { name: 'Cycling District Community Race', meta: '6 Jun · 24.2 km · 38m · 229 w' }] },
    { h: 'Multi-day challenges' },
    { acts: [
      { name: 'Rota Norte · 3 days', meta: '2–4 May · 512 km · 19h40m · 154 w' },
      { name: 'HSW’26 · 4 stages', meta: '12–15 Jun · 846 km · 31h05m · 146 w' }] },
    { p: 'Your strongest day was the Algarve stage: 4.3 w/kg for 24 minutes on the final climb.' }
  ], suggest: ['Which race was my best?', 'Compare with last season'] };
  var ftpValue = P && P.metrics && P.metrics.ftp ? P.metrics.ftp.value : '250 w';
  var DATA = {
    augusto: {
      groups: [{ id: 'race-prep', name: 'Race prep', chats: ['fuelling'] }], // one made by the rider, to try
      chats: [
        { id: 'wellness-1-dec', title: 'Wellness report 1 Dec', msgs: [
          { role: 'coach', msg: { blocks: [
            { p: 'Train as planned today: your body is ready for <strong>Threshold 3\u00d712</strong>. Seven hours fifty of sleep and a strong recovery signal overnight put you in a good place to absorb the work, despite a touch of fatigue from the weekend.' },
            { p: 'Because you missed yesterday\u2019s easy spin, the rest of the week needs a small reshuffle to stay balanced.' },
            { action: { icon: 'rotate', title: 'Regenerate plan?', text: 'I\u2019ll rebuild the rest of the week around today\u2019s session.', yes: 'Regenerate plan', no: 'Not now',
              busy: 'Updating your plan\u2026',
              done: { title: 'Plan updated', text: 'Thursday\u2019s tempo moves to Friday and Saturday\u2019s ride is 20 minutes shorter, so the week\u2019s load stays the same.' },
              skipped: { title: 'Plan unchanged', text: 'No problem, your plan stays as it is. Ask me any time if you change your mind.' } } }
          ] } }
        ] },
        { id: 'missed-z2', title: 'Missed workout: Z2 endurance', msgs: [
          { role: 'coach', msg: { blocks: [
            { p: 'Looks like yesterday\u2019s <strong>Z2 endurance</strong> didn\u2019t happen. That\u2019s fine. If you want, I can adjust your plan to keep the week balanced.' },
            { action: { icon: 'rotate', title: 'Regenerate plan?', text: 'I\u2019ll rebuild the rest of this week around the missed ride.', yes: 'Regenerate plan', no: 'Not now',
              busy: 'Updating your plan\u2026',
              done: { title: 'Plan updated', text: 'Z2 endurance moved to Saturday, and Sunday\u2019s long ride is 30 minutes shorter, so the week\u2019s load stays the same.' },
              skipped: { title: 'Plan unchanged', text: 'No problem, your plan stays as it is. Ask me any time if you change your mind.' } } }
          ] } }
        ] },
        { id: 'ftp-change', title: 'Change my FTP to 258 w', msgs: [
          { role: 'user', text: 'Can you change my FTP to 258 w? I did a 20-minute test on the trainer this morning and averaged 272 w.' },
          { role: 'coach', msg: { blocks: [
            { p: 'Good test. 95% of <strong>272 w</strong> is <strong>258 w</strong>: 8 w more than your FTP now, and 4.3 w/kg.' },
            { p: 'It fits your last two threshold sessions too, which you finished with a steady heart rate.' },
            { action: { icon: 'settings', title: 'Save these changes to your settings?', changes: [['FTP', '250 w', '258 w']], yes: 'Save', no: 'Not now',
              busy: 'Saving your settings\u2026',
              done: { title: 'Settings saved', text: 'Your FTP is now 258 w. Your power zones and the targets of your next workouts are updated to match.' },
              // With the power zones from a lactate test, a new FTP doesn't change them: Coach asks (zones.js)
              fromTest: { done: { title: 'Settings saved', text: 'Your FTP is now 258 w. Your zones didn\u2019t change: they come from your lactate test.' },
                ask: { icon: 'settings', title: 'Use zones from your new FTP?', text: '', yes: 'Use FTP zones', no: 'Keep test zones',
                  busy: 'Saving your settings\u2026', zones: 'ftp',
                  done: { title: 'Settings saved', text: 'Your zones come from your FTP again.' },
                  skipped: { title: 'Settings unchanged', text: 'Your zones still come from your lactate test.' } } },
              skipped: { title: 'Settings unchanged', text: 'Your FTP stays at 250 w. Ask me any time if you change your mind.' } } }
          ] } }
        ] },
        { id: 'more-hours', title: 'More training hours a week', msgs: [
          { role: 'user', text: 'I\u2019ll have more time from January. Can I train more each week?' },
          { role: 'coach', msg: { blocks: [
            { p: 'Yes, you\u2019re ready for it. Your plan is built for <strong>5 h to 10 h a week</strong>, with a target of <strong>10 h</strong>, and you\u2019ve handled it well: your fitness is going up and your fatigue stays in check.' },
            { p: 'How many hours a week can you give it?' }
          ] } },
          { role: 'user', text: 'About 12 hours' },
          { role: 'coach', msg: { blocks: [
            { p: '12 hours works. I\u2019ll add the time gradually, about 1 hour a week, so the load goes up safely.' },
            { action: { icon: 'settings', title: 'Save these changes to your settings?',
              changes: [['Hours you train per week', '5 h to 10 h', 'More than 10 h'], ['Weekly training target', '10 h', '12 h']], yes: 'Save', no: 'Not now',
              busy: 'Saving your settings\u2026',
              done: { title: 'Settings saved', text: 'From January your plan builds up to 12 h. The extra time goes to Sunday\u2019s long ride and two zone 2 rides midweek.' },
              skipped: { title: 'Settings unchanged', text: 'Your plan stays at 10 h a week. Ask me any time if you change your mind.' } } }
          ] } }
        ] },
        { id: 'wellness-26-nov', title: 'Wellness report 26 Nov', q: 'How am I recovering right now?' },
        { id: 'ftp-up', title: 'New FTP: 250 w', msgs: [
          { role: 'coach', msg: { blocks: [
            { p: 'Your FTP went up to <strong>250 w</strong> (4.2 w/kg), auto-detected from Sunday\u2019s ride: 2 w more than in October.' },
            { metrics: ['ftp'] },
            { p: 'Your power zones are updated to match. You are now 20 w from Pro, and the next threshold blocks will bring you closer.' }
          ] } }
        ] },
        { id: 'ftp', title: 'Is my FTP still improving?', q: 'Is my FTP still improving?', a: { blocks: [
          { p: 'Yes. Your FTP went from <strong>238 w</strong> in August to <strong>250 w</strong> three weeks ago, and your recent threshold sessions say there’s more to come.' },
          { metrics: ['ftp'] },
          { p: 'The biggest jump came after the altitude block in September. Your 20-minute efforts are now at 98–99% of FTP with a steady heart rate, so a new test in two weeks should land around <strong>254 w</strong>.' }
        ], suggest: ['How is my form trending?'] } },
        { id: 'races-2026', title: 'Races completed this year', q: 'Which races did I complete this year?', a: RACES },
        { id: 'fuelling', title: 'Fuelling for long climbs', q: 'How should I fuel a 3-hour climbing day?', a: { blocks: [
          { p: 'For 3 hours with long climbs, aim for <strong>80–90 g of carbs per hour</strong>, starting in the first 20 minutes.' },
          { ul: ['<strong>Before:</strong> a carb-rich breakfast 3 hours before, around 2 g per kg (120 g for you).', '<strong>On the bike:</strong> a gel or half a bar every 20–25 minutes, and eat before each climb, not on it.', '<strong>Drink:</strong> 500–750 ml an hour, with electrolytes if it’s hot.', '<strong>After:</strong> carbs and 25–30 g of protein within an hour.'] },
          { p: 'Try it in training first, so your stomach gets used to the amount.' }
        ] } },
        { id: 'saddle', title: 'Bike fit after saddle change', q: 'I changed my saddle. Do I need a new bike fit?', a: { blocks: [
          { p: 'Not a full one, but check two things. A new saddle can change your <strong>saddle height</strong> by a few millimetres and move your <strong>setback</strong>, which changes your knee angle.' },
          { p: 'Measure the height from the centre of the bottom bracket to the top of the saddle and match your last fit: <strong>74.2 cm</strong>. If you feel pressure or rock on the saddle after a week, book a fit.' },
          { cta: { label: 'Open your bike fit', href: link('bike-fit') } }
        ] } }
      ],
      // A memory: what Coach keeps, its category, its status (confirmed: used in chats; proposed: waiting for the rider;
      // rejected: not used) and the date of that status
      memories: [
        { text: 'Doesn’t like indoor sessions longer than 90 minutes.', cat: 'Preferences', status: 'proposed', date: '27 Nov' },
        { text: 'Felt a knee niggle after long climbs in October.', cat: 'Health', status: 'proposed', date: '29 Nov' },
        { text: 'Next goal: the Serra da Estrela training camp in December.', cat: 'Goals', status: 'confirmed', date: '18 Nov' },
        { text: 'Rides 172.5 mm cranks with a power meter on both sides.', cat: 'Equipment', status: 'confirmed', date: '22 Oct' },
        { text: 'Prefers to train in the morning, before 9:00.', cat: 'Preferences', status: 'confirmed', date: '3 Oct' },
        { text: 'Races as an amateur, mostly gran fondos and stage races with long climbs.', cat: 'Racing', status: 'confirmed', date: '12 Sep' },
        { text: 'Trains mostly indoors.', cat: 'Training', status: 'rejected', date: '14 Nov' }
      ]
    },
    lucia: {
      chats: [
        { id: 'zwift-warm-up', title: 'Warm-up for a Zwift race', q: 'How should I warm up for tonight’s Zwift race?', a: { blocks: [
          { p: 'For a short, fast race like tonight’s, a <strong>20-minute warm-up</strong> works best:' },
          { ul: ['<strong>10 min</strong> building from easy to tempo.', '<strong>3 × 1 min</strong> at race pace with 1 min easy between.', '<strong>2 × 10 s</strong> sprints, then 3 min easy before the start.'] },
          { p: 'Finish 5 minutes before the pen opens, so you start warm but fresh.' }
        ] } },
        { id: 'ftp', title: 'Is my FTP still improving?', q: 'Is my FTP still improving?', a: { blocks: [
          { p: 'Yes, slowly but steadily. Your FTP is <strong>' + esc(ftpValue) + '</strong> now, and your last three threshold sessions were all within 2% of it.' },
          { metrics: ['ftp'] },
          { p: 'To keep it moving, add one longer sweet spot session a week, 2 × 30 minutes at 88–92% of FTP.' }
        ] } }
      ],
      memories: [
        { text: 'Wants to try an outdoor gran fondo next summer.', cat: 'Goals', status: 'proposed', date: '25 Nov' },
        { text: 'Trains almost only indoors, on Zwift.', cat: 'Training', status: 'confirmed', date: '2 Nov' },
        { text: 'Races in a Zwift league on Tuesday evenings.', cat: 'Racing', status: 'confirmed', date: '20 Oct' },
        { text: 'Works full time and trains about 8 hours a week.', cat: 'Life', status: 'confirmed', date: '20 Oct' }
      ]
    },
    'new': { chats: [], memories: [] }
  };
  var D = DATA[PROFILE] || DATA.augusto;
  var chats = D.chats.map(function (c) {
    if (c.msgs) return { id: c.id, title: c.title, msgs: c.msgs }; // a chat Coach started (no question first)
    return { id: c.id, title: c.title, msgs: [{ role: 'user', text: c.q }, { role: 'coach', msg: c.a || answerFor(c.q) }] };
  });
  // Send times, as in the iOS app: each demo chat in the morning (Augusto trains before 9:00), a minute between messages
  var today = new Date(); today.setHours(0, 0, 0, 0);
  chats.forEach(function (c, i) {
    var start = today.getTime() + (7 * 60 + (i * 47) % 150) * 60000;
    c.msgs.forEach(function (m, k) { if (!m.at) m.at = new Date(start + k * 60000); });
  });
  // The ride's Coach's note (workout.js): the conversation started in the ride window, continued here. Same messages
  // as the modal (one list), and the ride itself one click away from the top of the chat
  var RIDE = !EMPTY && D === DATA.augusto && window.CD_RIDE_CHAT; // Augusto's ride
  if (RIDE) chats.unshift({ id: RIDE.id, title: RIDE.title, msgs: RIDE.msgs, ride: true });
  var memories = D.memories.map(function (m) { return Object.assign({}, m); }), memoryFilter = 'all';
  var find = function (id) { return chats.filter(function (c) { return c.id === id; })[0]; };

  // ---------- Rendering ----------
  var thread = view.querySelector('[data-coach-thread]'), titleEl = view.querySelector('[data-coach-title]');
  var moreBtn = view.querySelector('.coach-title-btn');
  var form = view.querySelector('[data-coach-form]'), input = form.querySelector('textarea'), sendBtn = form.querySelector('[data-coach-send]');

  function blockHTML(b) {
    if (b.p) return '<p>' + b.p + '</p>';
    if (b.h) return '<h3>' + esc(b.h) + '</h3>';
    if (b.ul) return '<ul>' + b.ul.map(function (li) { return '<li>' + li + '</li>'; }).join('') + '</ul>';
    if (b.acts) return '<div class="card coach-acts">' + b.acts.map(function (a) {
      return '<a class="coach-act" href="#"><span class="coach-act-icon">' + CD_ICON('bike', 'text-accent-ink') + '</span>' +
        '<span class="min-w-0 flex-1"><span class="block truncate font-text-default-semibold">' + esc(a.name) + '</span>' +
        '<span class="block font-caption-default text-body-subtle">' + esc(a.meta) + '</span></span>' + CD_ICON('chevron-right', 'text-body-subtle') + '</a>';
    }).join('') + '</div>';
    if (b.stats) return '<div class="card coach-stats" data-cols="' + Math.min(b.stats.length, 4) + '" style="--cols:' + Math.min(b.stats.length, 4) + '">' + b.stats.map(function (s) {
      return '<div class="coach-stat"><span class="font-label text-body-muted">' + esc(s.label) + '</span>' +
        '<span class="font-title-4-mobile lg:font-title-4">' + esc(s.value) + '</span>' +
        '<span class="font-caption-default-semibold ' + (s.tone === 'good' ? 'text-good' : 'text-body-subtle') + '">' + esc(s.note) + '</span></div>';
    }).join('') + '</div>';
    if (b.metrics) return '<div class="coach-metrics grid grid-cols-1 gap-4 sm:grid-cols-2">' + b.metrics.map(function (k) { return window.cdMetricCard ? window.cdMetricCard(k) : ''; }).join('') + '</div>';
    if (b.action) return actionHTML(b.action);
    if (b.cta) return '<div><a class="btn btn-md btn-secondary btn-icon-end" href="' + esc(b.cta.href) + '">' + esc(b.cta.label) + ' ' + CD_ICON('chevron-right') + '</a></div>';
    return '';
  }
  // Action card: Coach proposes something and the rider decides in the chat (Regenerate plan? Regenerate plan / Not
  // now). Its icon beside the question carries the state: white (Text/Primary) to decide, the spinner while it works, green when
  // done, grey when unchanged (Augusto, 2026-12-15: a 40px purple tile before). After a choice the card keeps the
  // outcome instead of the buttons.
  function actionHTML(a) {
    var st = a.state ? a[a.state] : null, busy = a.state === 'busy';
    var icon = a.state === 'done' ? 'check' : a.icon, text = busy ? '' : st ? st.text : a.text;
    return '<div class="coach-action"' + (a.state ? ' data-state="' + a.state + '"' : '') + ' data-action-card>' +
      '<div class="coach-action-head"><span class="coach-action-icon">' + (busy ? '<i class="spinner" aria-hidden="true"></i>' : CD_ICON(icon)) + '</span>' +
        '<p class="coach-action-title">' + esc(busy ? a.busy : st ? st.title : a.title) + '</p></div>' +
      (text ? '<p class="coach-action-text">' + esc(text) + '</p>' : '') +
      (a.changes && !a.state ? changesHTML(a.changes) : '') +
      (a.state ? '' : '<div class="coach-action-btns"><button class="btn btn-md btn-primary" type="button" data-action="yes">' + esc(a.yes) + '</button>' +
        '<button class="btn btn-md btn-secondary" type="button" data-action="no">' + esc(a.no) + '</button></div>') +
      '</div>';
  }
  // Settings Coach would change (FTP, hours a week): rows in an inset panel, the setting's name on the left and its value
  // now → the new one on the right (under the name when the row is too narrow)
  function changesHTML(list) {
    return '<dl class="coach-changes">' + list.map(function (c) {
      return '<div class="coach-change"><dt>' + esc(c[0]) + '</dt>' +
        '<dd><span class="text-body-muted">' + esc(c[1]) + '</span> <span class="text-body-subtle" aria-hidden="true">→</span>' +
        '<span class="sr-only">changes to</span> <strong>' + esc(c[2]) + '</strong></dd></div>';
    }).join('') + '</dl>';
  }
  var msgHTML = function (m) { return m.html || m.blocks.map(blockHTML).join(''); };
  // The time a message was sent, in the device's 12 or 24-hour format: under the rider's bubble, beside Copy / Good / Bad
  var timeHTML = function (at) {
    var t = at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    return '<time class="coach-time" datetime="' + at.toISOString() + '" aria-label="Sent at ' + t + '">' + t + '</time>';
  };
  var userTurn = function (text, at) { return '<div class="coach-user-turn"><div class="coach-user"><p>' + esc(text) + '</p></div>' + timeHTML(at) + '</div>'; };
  var tools = function (at) {
    return '<div class="coach-tools">' +
      '<button class="coach-tool" type="button" data-tool="copy" aria-label="Copy">' + CD_ICON('copy') + '</button>' +
      '<button class="coach-tool" type="button" data-tool="good" aria-label="Good answer" aria-pressed="false">' + CD_ICON('thumb-up') + '</button>' +
      '<button class="coach-tool" type="button" data-tool="bad" aria-label="Bad answer" aria-pressed="false">' + CD_ICON('thumb-down') + '</button>' + timeHTML(at) + '</div>';
  };
  var suggestHTML = function (list) {
    return list && list.length ? '<div class="coach-suggest">' + list.map(function (q) { return '<button class="pill coach-pill" type="button" data-ask="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') + '</div>' : '';
  };
  var coachTurn = function (inner, at) { return '<article class="coach-turn"><div class="coach-body"><div class="coach-msg">' + inner + '</div>' + (at ? tools(at) : '') + '</div></article>'; };

  // The ride a Coach's note is about: a row like the activities in an answer, that opens the ride window over the chat
  var rideCard = function () {
    return '<div class="card coach-acts coach-ride"><button class="coach-act" type="button" data-coach-ride aria-haspopup="dialog">' +
      '<span class="coach-act-icon">' + CD_ICON('bike', 'text-accent-ink') + '</span>' +
      '<span class="min-w-0 flex-1 text-left"><span class="block truncate font-text-default-semibold">' + esc(RIDE.name) + '</span>' +
      '<span class="block font-caption-default text-body-subtle">' + esc(RIDE.meta) + '</span></span>' +
      '<span class="coach-ride-cta font-text-small-semibold">Open ride</span>' + CD_ICON('chevron-right', 'text-body-subtle') + '</button></div>';
  };

  function emptyState() {
    return '<div class="coach-empty">' +
      '<coach-ball></coach-ball>' +
      '<div class="flex flex-col items-center gap-2"><h1 class="font-title-3-mobile lg:font-title-3">' + esc(FIRST) + ', how can I help?</h1>' +
      (EMPTY ? '<p class="font-text-default text-body-muted">Ask me anything about training. Connect a device and I’ll use your rides too.</p>' : '') + '</div>' +
      '<div class="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">' + STARTERS.map(function (s, i) {
        return '<button class="card coach-starter" type="button" style="--i: ' + i + '" data-ask="' + esc(s.q) + '">' + CD_COACH_TYPING + '<span>' + esc(s.q) + '</span></button>';
      }).join('') + '</div></div>';
  }

  var isUnread = function (c) { return cdNewChats.has(c.id); }; // profiles.js: also the count in the navigation

  // ---------- Groups of chats (Admin tools > WIP features > Chat groups; off by default) ----------
  // The rider's own groups (made, renamed, deleted; a chat goes in by dragging it or from its menu), then "From Coach",
  // then Recent with the rest. From Coach is automatic: the chats Coach opened (reports, a missed workout, a ride's
  // note). A new one waits in Recent with a dot until it is read, and goes in when the rider leaves it. A place the
  // rider chose wins over the automatic one. Newest first in each. Saved per browser and profile.
  var STORE = 'cd-chat-groups:' + PROFILE, G = null, held = '';
  // On or off (app.js keeps the switch). Off: one list, no New group, no Move to group, no dragging
  var noMouse = window.matchMedia('(hover: none)'); // nothing to drag with: the menu moves the chats
  var groupsOn = function () { return document.documentElement.dataset.chatGroups === 'on'; };
  try { G = JSON.parse(localStorage.getItem(STORE)); } catch (e) {}
  if (!G || !Array.isArray(G.groups) || !G.of) {
    G = { groups: [], of: {}, coachOpen: false };
    (D.groups || []).forEach(function (g) {
      G.groups.push({ id: g.id, name: g.name, open: true, demo: true });
      g.chats.forEach(function (id) { G.of[id] = g.id; });
    });
  }
  function saveGroups() { try { localStorage.setItem(STORE, JSON.stringify(G)); } catch (e) {} }
  var groupOf = function (id) { return G.groups.filter(function (g) { return g.id === id; })[0]; };
  var byCoach = function (c) { return !!c.ride || !!(c.msgs[0] && c.msgs[0].role === 'coach'); };
  function placeOf(c) {
    var p = G.of[c.id];
    if (p === 'recent' || (p && groupOf(p))) return p;
    return byCoach(c) && !isUnread(c) && held !== c.id ? 'coach' : 'recent';
  }
  var inPlace = function (p) { return chats.filter(function (c) { return placeOf(c) === p; }); };
  // Where a chat can go: not where it is, and From Coach only takes what Coach opened
  var canMove = function (c, to) { return to !== placeOf(c) && (to !== 'coach' || byCoach(c)); };

  // Chat list, newest first: in the sidebar (desktop) and in the Chats drawer (phones and tablets)
  function rowHTML(c, pick) {
    var k = pick ? 'd-' : 's-', cur = c.id === currentId(), un = isUnread(c);
    return '<li class="coach-row' + (cur ? ' is-current' : '') + (un ? ' is-unread' : '') + '" data-chat="' + esc(c.id) + '"><div>' +
      '<a class="tab coach-chat" href="' + href(c.id) + '"' + (pick ? ' data-coach-pick' : '') + (cur ? ' aria-current="page"' : '') + ' draggable="false" data-fk="c:' + esc(c.id) + '">' +
      '<span class="truncate" id="' + k + esc(c.id) + '">' + esc(c.title) + '</span>' + (un ? '<span class="sr-only">Unread</span><i class="coach-dot" aria-hidden="true"></i>' : '') + '</a>' +
      moreBtnHTML('Chat options', k + 'm-' + c.id, k + c.id, 'cm:' + c.id, pick) + '</div></li>';
  }
  function moreBtnHTML(label, id, named, fk, pick) {
    return '<button class="coach-more" type="button" id="' + esc(id) + '" aria-label="' + label + '" aria-labelledby="' + esc(id) + ' ' + esc(named) + '" aria-haspopup="' + (pick ? 'dialog' : 'menu') + '"' +
      (pick ? '' : ' aria-expanded="false"') + ' data-coach-options data-fk="' + esc(fk) + '">' + CD_ICON('more') + '</button>';
  }
  // A group: its name with a chevron (closed: how many chats it has), its menu, its chats. Closed, it still shows the
  // chat that is open and the unread ones.
  function groupHTML(id, name, open, list, pick, own) {
    var k = (pick ? 'd-g-' : 's-g-') + id, recent = id === 'recent';
    var label = '<span class="truncate" id="' + esc(k) + '"' + (own ? ' translate="no"' : '') + '>' + esc(name) + '</span>';
    return '<section class="coach-group' + (open ? '' : ' is-closed') + '" data-drop="' + esc(id) + '" aria-labelledby="' + esc(k) + '">' +
      '<div class="coach-group-head"><h3>' + (recent ? label
        : '<button class="coach-group-toggle" type="button" aria-expanded="' + open + '" data-coach-toggle data-fk="g:' + esc(id) + '">' + label + CD_ICON('chevron-down') + '<span class="coach-group-count">' + list.length + '</span></button>') + '</h3>' +
      (recent ? (chats.length ? '<button class="coach-more coach-new-group" type="button" aria-label="New group" data-coach-new-group data-fk="new">' + CD_ICON('folder-plus') + '<span class="tooltip" aria-hidden="true">New group</span></button>' : '')
        : id === 'coach' ? '' : moreBtnHTML('Group options', k + '-m', k, 'gm:' + id, pick)) + '</div>' +
      (list.length ? '<ul>' + list.map(function (c) { return rowHTML(c, pick); }).join('') + '</ul>'
        : '<p class="coach-group-empty"><span>' + (!chats.length ? 'No chats yet' : pick || noMouse.matches ? 'No chats here yet' : 'Drag chats here') + '</span></p>') + '</section>';
  }
  function listHTML(pick) {
    if (!groupsOn()) {
      var k = (pick ? 'd' : 's') + '-recent';
      return '<section class="coach-recent" aria-labelledby="' + k + '"><h3 id="' + k + '">Recent</h3>' +
        (chats.length ? '<ul>' + chats.map(function (c) { return rowHTML(c, pick); }).join('') + '</ul>' : '<p class="coach-recent-empty">No chats yet</p>') + '</section>';
    }
    var coach = inPlace('coach');
    return G.groups.map(function (g) { return groupHTML(g.id, g.name, g.open, inPlace(g.id), pick, !g.demo); }).join('') +
      (coach.length ? groupHTML('coach', 'From Coach', G.coachOpen, coach, pick) : '') +
      (pick ? '' : '<div class="coach-drop-new" data-drop="new" aria-hidden="true"><div><span>' + CD_ICON('folder-plus') + '<span>New group</span></span></div></div>') +
      groupHTML('recent', 'Recent', true, inPlace('recent'), pick);
  }
  function renderList() {
    var side = document.querySelector('[data-coach-list]'), drawer = document.querySelector('[data-coach-drawer-list]');
    [side, drawer].forEach(function (nav) {
      if (!nav) return;
      var f = nav.contains(document.activeElement) && document.activeElement.dataset.fk; // the focus survives the redraw
      nav.innerHTML = listHTML(nav === drawer);
      if (f) focusIn(nav, f);
    });
  }
  function focusIn(nav, fk) {
    var el = [].filter.call(nav.querySelectorAll('[data-fk]'), function (n) { return n.dataset.fk === fk; })[0];
    if (el) el.focus({ preventScroll: true });
    return !!el;
  }

  function setTitle(chat) {
    titleEl.textContent = chat ? chat.title : 'New chat';
    if (chat) titleEl.dataset.chat = chat.id; else delete titleEl.dataset.chat;
    moreBtn.disabled = !chat; // the title opens Rename / Delete once there is a chat
    view.classList.toggle('is-new', !chat);
    markNew(!chat);
  }
  // New chat is the current row of the sidebar and the drawer while there is no chat yet
  function markNew(on) {
    document.querySelectorAll('.sidebar-list [data-coach-new]').forEach(function (b) { if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  }

  // Render the chat in the URL (or the new chat), then show its end
  function render() {
    stop(true);
    var mem = currentId() === 'memories';
    view.classList.toggle('is-memories', mem);
    document.querySelectorAll('[data-coach-memories-link]').forEach(function (a) { if (mem) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (mem) { // the Your memories page: its title, no composer
      held = '';
      setTitle(null);
      view.classList.remove('is-new');
      markNew(false);
      titleEl.textContent = 'Your memories';
      titleEl.dataset.chat = 'memories';
      renderList();
      thread.innerHTML = memoriesPage();
      renderMemories();
      requestAnimationFrame(function () { window.scrollTo(0, 0); simThread(); });
      return;
    }
    var chat = find(currentId());
    if (chat && isUnread(chat)) { cdNewChats.read(chat.id); held = chat.id; } // read: it stays in Recent while it is open
    else if (held && (!chat || chat.id !== held)) held = '';
    setTitle(chat);
    renderList();
    if (!chat) thread.innerHTML = emptyState();
    else thread.innerHTML = chat.msgs.map(function (m, i) {
      if (m.role === 'user') return userTurn(m.text, m.at);
      return coachTurn((chat.ride && !i ? rideCard() : '') + msgHTML(m.msg), m.at) + (i === chat.msgs.length - 1 ? suggestHTML(m.msg.suggest) : '');
    }).join('');
    requestAnimationFrame(function () { window.scrollTo(0, chat ? document.scrollingElement.scrollHeight : 0); if (chat) simThread(); });
    if (!listLoaded) { listLoaded = true; window.cdSimBusy && [document.querySelector('[data-coach-list]'), document.querySelector('[data-coach-drawer-list]')].forEach(function (l) { window.cdSimBusy(l, { mode: 'card' }, 900); }); }
  }
  // Admin tools > Simulate loading: a chat or Your memories loads in the thread (the large loader, a whole content
  // area); the chat list loads once, when the page opens. A new chat has nothing to load.
  var listLoaded = false;
  function simThread() { if (window.cdSimBusy) window.cdSimBusy(thread, { mode: 'card', size: 'lg' }, 1200); }
  window.__coachRender = render;

  // ---------- Sending and the streamed answer ----------
  var gen = null, flow = cdPen.follow(document.scrollingElement, 160), follow = flow.go; // cdPen: workout.js
  window.addEventListener('scroll', flow.scrolled, { passive: true });

  function setBusy(on) {
    form.classList.toggle('is-busy', on);
    sendBtn.innerHTML = CD_ICON(on ? 'stop' : 'arrow-up');
    sendBtn.setAttribute('aria-label', on ? 'Stop' : 'Send');
    sendBtn.disabled = !on && !input.value.trim();
  }

  function send(text) {
    text = text.trim();
    if (!text || gen) return;
    var chat = find(currentId());
    if (!chat) {
      // The first message starts a chat: it goes to the top of the list, titled from the question
      chat = { id: 'chat-' + Date.now().toString(36), title: text.length > 42 ? text.slice(0, 40).trim() + '…' : text, msgs: [] };
      chats.unshift(chat);
      history.replaceState(null, '', href(chat.id)); // no hashchange: the page stays as it is
      setTitle(chat);
      renderList();
      thread.innerHTML = '';
    }
    var old = thread.querySelector('.coach-suggest');
    if (old) old.remove();
    var at = new Date();
    chat.msgs.push({ role: 'user', text: text, at: at });
    thread.insertAdjacentHTML('beforeend', userTurn(text, at));
    cdPen.rise(thread.lastElementChild);
    input.value = '';
    autosize();
    flow.start();
    if (chat.ride) RIDE.save();
    generate(chat, chat.ride ? RIDE.answer(text) : answerFor(text));
  }

  function generate(chat, msg) {
    thread.insertAdjacentHTML('beforeend', coachTurn('<span class="coach-thinking"><i></i><i></i><i></i><span>Looking at your training</span></span>', false));
    var turn = thread.lastElementChild, body = turn.querySelector('.coach-msg');
    cdPen.rise(turn, 80);
    gen = { chat: chat, msg: msg, turn: turn, body: body, timer: 0, pen: null }; // pen: the answer is being written
    setBusy(true);
    follow();
    gen.timer = setTimeout(function () {
      body.firstChild.classList.add('is-leaving'); // the dots fade out, then the words come
      gen.timer = setTimeout(function () {
        body.innerHTML = msgHTML(msg);
        if (window.cdI18n) { cdI18n.translate(body); body.setAttribute('data-i18n-wait', ''); } // Portuguese before it is written out
        thread.setAttribute('aria-busy', 'true'); // a screen reader waits for the whole answer
        gen.pen = cdPen.write(body, { moved: follow, done: function () { finish(false); } });
      }, 150);
    }, 750);
  }

  // stopped: the rider pressed Stop (the answer keeps what was shown)
  function finish(stopped) {
    var g = gen;
    if (!g) return;
    clearTimeout(g.timer);
    gen = null;
    if (g.pen && stopped) g.pen.stop();
    thread.removeAttribute('aria-busy');
    g.body.removeAttribute('data-i18n-wait');
    setBusy(false);
    if (g.pen) {
      var shown = stopped ? { html: g.body.innerHTML } : g.msg, at = new Date();
      g.chat.msgs.push({ role: 'coach', msg: shown, at: at });
      if (g.chat.ride) RIDE.save();
      g.body.insertAdjacentHTML('afterend', tools(at));
      cdPen.rise(g.body.nextElementSibling);
      if (!stopped) { g.turn.insertAdjacentHTML('afterend', suggestHTML(g.msg.suggest)); if (g.turn.nextElementSibling) cdPen.rise(g.turn.nextElementSibling, 80); }
    } else g.turn.remove(); // stopped while thinking: no answer
    follow();
  }
  // silent: leaving the chat mid-answer, the answer goes
  function stop(silent) {
    if (silent) flow.halt(); // another chat, or none: it doesn't scroll any more
    if (!gen) return;
    if (!silent) { finish(true); return; }
    clearTimeout(gen.timer);
    if (gen.pen) gen.pen.stop();
    thread.removeAttribute('aria-busy');
    gen.turn.remove();
    gen = null;
    setBusy(false);
  }

  // ---------- Composer ----------
  function autosize() {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 168) + 'px';
    sendBtn.disabled = !gen && !input.value.trim();
  }
  input.addEventListener('input', autosize);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!gen) send(input.value); }
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (gen) stop(false); else send(input.value);
  });
  setBusy(false);

  // ---------- Clicks: starters, suggestions, tools, new chat, menu, memories ----------
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target;
    if (!t) return;
    var ask = t.closest('[data-ask]');
    if (ask) { send(ask.dataset.ask); return; }
    var ride = t.closest('[data-coach-ride]');
    if (ride) { RIDE.open(ride); return; }
    var act = t.closest('[data-action]');
    if (act) { decide(act); return; }
    // A metric card in an answer opens its detail in a modal, so the rider stays in the chat
    var card = t.closest('.coach-msg a[data-card]');
    if (card) {
      var k = (card.getAttribute('href') || '').match(/(?:detail\/|[?&]m=)([\w-]+)/);
      if (k && openDetail(k[1])) e.preventDefault();
      return;
    }
    var tool = t.closest('[data-tool]');
    if (tool) {
      var name = tool.dataset.tool;
      if (name === 'copy') {
        var text = tool.closest('.coach-body').querySelector('.coach-msg').innerText;
        try { navigator.clipboard.writeText(text); } catch (err) {}
        tool.innerHTML = CD_ICON('check');
        tool.setAttribute('aria-label', 'Copied');
        setTimeout(function () { tool.innerHTML = CD_ICON('copy'); tool.setAttribute('aria-label', 'Copy'); }, 1500);
      } else {
        var on = tool.getAttribute('aria-pressed') !== 'true', other = tool.parentNode.querySelector('[data-tool="' + (name === 'good' ? 'bad' : 'good') + '"]');
        tool.setAttribute('aria-pressed', on);
        if (on) other.setAttribute('aria-pressed', 'false');
      }
      return;
    }
    if (t.closest('[data-coach-new]')) {
      e.preventDefault();
      closeDrawer();
      if (currentId() && currentId() !== 'new') location.hash = href(''); // from a chat or Your memories
      else { render(); if (!window.matchMedia('(hover: none)').matches) input.focus({ preventScroll: true }); } // with fingers no keyboard by itself: it would cover the screen
      return;
    }
    if (t.closest('[data-coach-pick]')) { closeDrawer(); return; }
    if (t.closest('.coach-title-btn')) { openOptions(moreBtn, { chat: find(currentId()) }); return; }
    var opt = t.closest('[data-coach-options]');
    if (opt) {
      var row = opt.closest('[data-chat]');
      openOptions(opt, row ? { chat: find(row.dataset.chat) } : { group: groupOf(opt.closest('[data-drop]').dataset.drop) });
      return;
    }
    var tog = t.closest('[data-coach-toggle]');
    if (tog) { var gid = tog.closest('[data-drop]').dataset.drop; toggleGroup(gid, tog.getAttribute('aria-expanded') !== 'true'); return; }
    if (t.closest('[data-coach-new-group]')) { nameIt('new', {}, t.closest('[data-coach-new-group]')); return; }
  });
  // Yes: a short "Updating your plan" with a spinner, then the outcome. Not now: the outcome straight away.
  function decide(btn) {
    var card = btn.closest('[data-action-card]'), chat = find(currentId());
    var all = [].slice.call(thread.querySelectorAll('[data-action-card]')), n = all.indexOf(card), a = null, blocks = null, at = 0;
    if (chat) chat.msgs.forEach(function (m) { (m.msg && m.msg.blocks || []).forEach(function (b, i, l) { if (b.action && n-- === 0) { a = b.action; blocks = l; at = i; } }); });
    if (!a || a.state) return;
    // The pressed button goes with the old card: focus moves to the new one, so it isn't lost and a screen reader
    // reads the card (Saving your settings…, then the outcome)
    var swap = function (state) {
      a.state = state;
      var fresh = document.createElement('div'), had = card.contains(document.activeElement);
      fresh.innerHTML = actionHTML(a);
      fresh = fresh.firstChild;
      card.replaceWith(fresh);
      card = fresh;
      if (had) { fresh.tabIndex = -1; fresh.focus({ preventScroll: true }); }
    };
    if (btn.dataset.action === 'no') { swap('skipped'); return; }
    swap('busy');
    setTimeout(function () {
      var test = a.fromTest && window.cdZones && window.cdZones.from('power') === 'lactate' ? a.fromTest : null;
      if (test) { a.done = test.done; test.ask.text = 'Your lactate test is from ' + window.cdLab.date(window.cdZones.test().date) + ', so your FTP is newer.'; }
      if (a.zones) window.cdZones.use(a.zones);
      swap('done');
      if (!test) return;
      var next = { action: Object.assign({}, test.ask) }, el = document.createElement('div'); // the question, under what was saved
      blocks.splice(at + 1, 0, next);
      el.innerHTML = actionHTML(next.action);
      card.after(el.firstChild);
    }, 1200);
  }
  // Reading font (prototype experiment, Admin tools > WIP features > Serif chat text; it was at the bottom of the chat
  // list): the chat text in a serif (Source Serif 4) or the app's sans. Saved per browser (app.js sets it).
  function closeDrawer() { var s = document.getElementById('coach-drawer'); if (s && s.open) window.cdCloseDialog(s); }
  // A tap on the strip of screen beside the drawer closes it (the drawer box runs 32px under the strip, for its corners)
  var drawerEl = document.getElementById('coach-drawer');
  if (drawerEl) drawerEl.addEventListener('click', function (e) {
    if (e.target === drawerEl && e.clientX > drawerEl.getBoundingClientRect().left + drawerEl.offsetWidth - 32) closeDrawer();
  });
  // ---------- Options of a chat or a group ----------
  // The same for the chat's title and for each row of the list: a dropdown on desktop (one, placed at its button), a
  // bottom sheet on phones and tablets. A chat: Rename, Move to group (with groups on: a second level beside it, as in
  // the avatar's menu), Delete. A group: Rename, Delete.
  var sheetQ = window.matchMedia('(max-width: 1023px)'), chatSheet = document.getElementById('coach-chat-sheet');
  var menu = document.createElement('div'), menuAt = null, target = {}, backTo = null;
  menu.className = 'dropdown coach-menu';
  menu.id = 'coach-menu';
  menu.setAttribute('role', 'menu');
  menu.hidden = true;
  document.body.appendChild(menu);
  function openOptions(btn, what) {
    if (!what.chat && !what.group) return;
    target = what;
    backTo = btn;
    if (sheetQ.matches && chatSheet) { openSheet('root'); return; }
    if (menuAt === btn) { closeMenu(true); return; }
    closeMenu();
    menuAt = btn;
    btn.setAttribute('aria-expanded', 'true');
    menu.setAttribute('aria-label', what.chat ? 'Chat options' : 'Group options');
    drawMenu();
  }
  var item = function (act, label, cls, inner, attr) { return '<button class="dropdown-item' + (cls ? ' ' + cls : '') + '" type="button" role="menuitem"' + (attr || '') + ' data-act="' + act + '">' + (inner || '') + '<span class="truncate">' + label + '</span></button>'; };
  var RULE = '<span class="dropdown-divider" role="separator"></span>';
  // The places a chat can be in, in the list's order
  function places(c) {
    return G.groups.map(function (g) { return { id: g.id, name: g.name, own: !g.demo }; })
      .concat(byCoach(c) ? [{ id: 'coach', name: 'From Coach' }] : [], [{ id: 'recent', name: 'Recent' }]);
  }
  function drawMenu() {
    menu.innerHTML = item('rename', 'Rename') +
      (target.chat && groupsOn() ? '<button class="dropdown-item am-item" type="button" role="menuitem" aria-haspopup="menu" aria-expanded="false" data-act="move"><span class="truncate">Move to group</span>' + CD_ICON('chevron-right', 'dropdown-check') + '</button>' : '') +
      RULE + item('delete', 'Delete', 'dropdown-item-danger', '', ' aria-haspopup="dialog"') +
      (target.chat && groupsOn() ? '<div class="am-sub dropdown coach-sub" role="menu" aria-label="Move to group" hidden>' + places(target.chat).map(function (p) {
        var on = placeOf(target.chat) === p.id;
        return '<button class="dropdown-item" type="button" role="menuitemradio" aria-checked="' + on + '" data-to="' + esc(p.id) + '"><span class="truncate"' + (p.own ? ' translate="no"' : '') + '>' + esc(p.name) + '</span>' + (on ? CD_ICON('check', 'dropdown-check') : '') + '</button>';
      }).join('') + RULE + item('new', 'New group', '', CD_ICON('folder-plus')) + '</div>' : '');
    menu.hidden = false;
    // Under its button, inside the window: over it when there is no room below
    var r = menuAt.getBoundingClientRect(), title = menuAt === moreBtn, w = menu.offsetWidth, h = menu.offsetHeight;
    var y = r.bottom + (title ? 8 : 4);
    if (y + h > innerHeight - 8) y = Math.max(8, r.top - 4 - h);
    menu.style.left = Math.max(8, Math.min(title ? r.right - 20 : r.left, innerWidth - 8 - w)) + 'px';
    menu.style.top = y + 'px';
    menu.querySelector('[data-act]').focus({ preventScroll: true });
  }
  // Move to group opens on hover, a click, Enter or the right arrow, level with its item; on the right unless there is no room
  var subT = 0, lastX = 0;
  var subOf = function () { return menu.querySelector('.coach-sub'); };
  function setSub(open, focus) {
    var sub = subOf(), btn = menu.querySelector('[data-act="move"]');
    clearTimeout(subT);
    if (!sub) return;
    if (open && sub.hidden) {
      sub.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      if (menu.getAnimations) menu.getAnimations().forEach(function (x) { x.finish(); }); // still scaling in, it would be measured small
      window.cdPlaceSub(sub, btn, 'right');
    } else if (!open) {
      sub.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
    }
    if (open && focus) (sub.querySelector('[aria-checked="true"]') || sub.querySelector('button')).focus({ preventScroll: true });
  }
  menu.addEventListener('mousemove', function (e) { lastX = e.clientX; });
  menu.addEventListener('mouseover', function (e) {
    var sub = subOf(), it = e.target.closest('button');
    if (!sub || !window.matchMedia('(hover: hover)').matches) return;
    if (sub.contains(e.target)) { clearTimeout(subT); return; }
    if (!it) return;
    clearTimeout(subT);
    if (it.dataset.act === 'move') setSub(true);
    else if (window.cdHeadingInto(sub, e, lastX)) subT = setTimeout(function () { setSub(false); }, 160); // on its way into it
    else if (!sub.hidden) setSub(false);
  });
  function closeMenu(focus) {
    if (!menuAt) return;
    var b = menuAt;
    clearTimeout(subT);
    menuAt = null;
    menu.hidden = true;
    b.setAttribute('aria-expanded', 'false');
    if (focus) giveBack(b);
  }
  // The focus goes back to the button; the list may have been drawn again since, so by its name
  function giveBack(b) {
    if (!b) return;
    if (b.isConnected) { b.focus({ preventScroll: true }); return; }
    var nav = document.querySelector(sheetQ.matches ? '[data-coach-drawer-list]' : '[data-coach-list]');
    if (nav && !focusIn(nav, b.dataset.fk) && !focusIn(nav, 'new')) { var to = nav.parentNode.querySelector('[data-coach-new]'); if (to) to.focus({ preventScroll: true }); }
  }
  menu.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.to) { var c = target.chat; closeMenu(); moveTo(c, b.dataset.to); giveBack(backTo); return; }
    var act = b.dataset.act;
    if (act === 'move') { setSub(true, e.detail === 0); return; } // e.detail 0: the keyboard, so the focus goes in
    closeMenu();
    if (act === 'rename') nameIt(target.group ? 'group' : 'chat', target, backTo);
    if (act === 'new') nameIt('new', target, backTo);
    if (act === 'delete') askDelete();
  });
  // Arrow keys move between the items of a level, as in the account menu; right goes into Move to group, left or Esc out
  menu.addEventListener('keydown', function (e) {
    var at = document.activeElement, sub = subOf(), inSub = !!sub && sub.contains(at), mover = menu.querySelector('[data-act="move"]');
    var list = [].slice.call((inSub ? sub : menu).querySelectorAll('button')).filter(function (b) { return inSub || !sub || !sub.contains(b); });
    var k = list.indexOf(at), to = null;
    if (e.key === 'ArrowDown') to = list[(k + 1) % list.length];
    else if (e.key === 'ArrowUp') to = list[(k - 1 + list.length) % list.length];
    else if (e.key === 'Home') to = list[0];
    else if (e.key === 'End') to = list[list.length - 1];
    else if (e.key === 'ArrowRight' && at === mover) { e.preventDefault(); setSub(true, true); return; }
    else if (inSub && (e.key === 'ArrowLeft' || e.key === 'Escape')) { e.preventDefault(); setSub(false); mover.focus(); return; }
    else if (e.key === 'Escape') { e.preventDefault(); closeMenu(true); return; }
    else if (e.key === 'Tab') { closeMenu(true); return; }
    if (to) { e.preventDefault(); if (!inSub && to !== mover) setSub(false); to.focus(); }
  });
  document.addEventListener('pointerdown', function (e) { if (menuAt && !menu.contains(e.target) && !menuAt.contains(e.target)) closeMenu(); });
  window.addEventListener('resize', function () { closeMenu(); });
  window.addEventListener('hashchange', function () { closeMenu(); });
  document.querySelectorAll('.scroll-edge-area').forEach(function (a) { a.addEventListener('scroll', function () { if (menuAt !== moreBtn) closeMenu(); }, { passive: true }); });

  function toggleGroup(id, open, temp) {
    if (!temp) {
      if (id === 'coach') G.coachOpen = open; else if (groupOf(id)) groupOf(id).open = open;
      saveGroups();
    }
    document.querySelectorAll('.coach-group[data-drop="' + id + '"]').forEach(function (sec) {
      sec.classList.toggle('is-closed', !open);
      sec.querySelector('[data-coach-toggle]').setAttribute('aria-expanded', open);
    });
  }
  function moveTo(c, to) {
    if (!c || !canMove(c, to)) return;
    if (to === 'coach') { delete G.of[c.id]; cdNewChats.read(c.id); if (held === c.id) held = ''; }
    else if (to === 'recent' && !byCoach(c)) delete G.of[c.id];
    else G.of[c.id] = to;
    saveGroups();
    renderList();
    // A short wash where it landed: its row, or the group's name when the group is closed
    document.querySelectorAll('.coach-group[data-drop="' + to + '"]').forEach(function (sec) {
      var row = [].filter.call(sec.querySelectorAll('.coach-row'), function (r) { return r.dataset.chat === c.id; })[0];
      var el = row && (!sec.classList.contains('is-closed') || row.matches('.is-current, .is-unread')) ? row : sec.querySelector('.coach-group-head');
      el.classList.add('is-moved');
      setTimeout(function () { el.classList.remove('is-moved'); }, 900);
    });
    var g = groupOf(to);
    say('Moved to ' + (g ? g.name : to === 'coach' ? 'From Coach' : 'Recent'));
  }
  // Said to screen readers (the drawer is a modal dialog: it needs its own)
  var sayers = [document.body, document.getElementById('coach-drawer')].filter(Boolean).map(function (p) {
    var d = document.createElement('div');
    d.className = 'sr-only';
    d.setAttribute('aria-live', 'polite');
    p.appendChild(d);
    return d;
  });
  function say(t) { sayers.forEach(function (d) { d.textContent = ''; setTimeout(function () { d.textContent = t; }, 50); }); }

  // ---------- Names: rename a chat or a group, a new group ----------
  // A modal on desktop, a level of the sheet on phones: the name in the theme's text field; Enter or the button keeps
  // it, Cancel (or Esc, the X) leaves it. The button waits for a name.
  var NAME = { chat: ['Rename chat', 'Chat name', 'Save', 80], group: ['Rename group', 'Group name', 'Save', 40], 'new': ['New group', 'Group name', 'Create', 40] };
  var naming = null, renModal = document.getElementById('coach-rename-modal');
  function nameIt(kind, what, btn) {
    naming = { kind: kind, what: what };
    if (btn) backTo = btn;
    if (sheetQ.matches && chatSheet) { openSheet('rename'); return; }
    if (!renModal) return;
    fillName(renModal);
    window.cdOpenDialog(renModal, btn);
  }
  function fillName(box) {
    var n = NAME[naming.kind], f = box.querySelector('[data-coach-rename-field]');
    box.querySelector('[data-coach-rename-title]').textContent = n[0];
    f.setAttribute('aria-label', n[1]);
    f.placeholder = naming.kind === 'new' ? n[1] : '';
    f.maxLength = n[3];
    box.querySelector('[data-coach-rename-save]').textContent = n[2];
    f.value = naming.kind === 'new' ? '' : naming.what.chat ? naming.what.chat.title : naming.what.group.name;
    f.dispatchEvent(new Event('input'));
    setTimeout(function () { f.focus(); f.select(); }, 60);
  }
  function applyName(v) {
    var n = naming;
    v = String(v || '').trim();
    if (!n || !v) return;
    if (n.kind === 'chat') {
      n.what.chat.title = v;
      if (n.what.chat.id === currentId()) setTitle(n.what.chat);
      renderList();
    } else if (n.kind === 'group') {
      n.what.group.name = v;
      delete n.what.group.demo;
      saveGroups();
      renderList();
    } else {
      var g = { id: 'g-' + Date.now().toString(36), name: v, open: true };
      G.groups.push(g);
      saveGroups();
      if (n.what.chat) moveTo(n.what.chat, g.id); else renderList();
      document.querySelectorAll('.coach-group[data-drop="' + g.id + '"]').forEach(function (sec) { if (sec.offsetParent) sec.scrollIntoView({ block: 'nearest' }); });
    }
  }
  [renModal, chatSheet].forEach(function (d) {
    if (!d) return;
    var f = d.querySelector('[data-coach-rename-field]'), b = d.querySelector('[data-coach-rename-save]');
    var save = function () { if (!f.value.trim()) return; applyName(f.value); window.cdCloseDialog(d); };
    f.addEventListener('input', function () { b.disabled = !f.value.trim(); });
    f.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); save(); } });
    b.addEventListener('click', save);
  });

  // ---------- Delete ----------
  // The question names the chat or the group. A deleted chat that is open leaves a new chat; a group's chats go back to
  // Recent, and an empty group goes without a question.
  var del = document.getElementById('coach-delete-modal');
  function fillDelete(box) {
    var g = target.group, n = box.querySelector('[data-coach-del-name]');
    box.querySelector('[data-coach-del-title]').textContent = g ? 'Delete group?' : 'Delete chat?';
    if (g && !g.demo) n.setAttribute('translate', 'no'); else n.removeAttribute('translate');
    n.textContent = g ? g.name : target.chat.title;
    box.querySelector('[data-coach-del-what]').textContent = g ? '” will be removed.' : '” will be deleted.';
    box.querySelector('[data-coach-del-note]').textContent = g ? 'Its chats go back to Recent.' : 'This cannot be undone.';
  }
  function askDelete() {
    if (target.group && !inPlace(target.group.id).length) { remove(); giveBack(backTo); return; }
    fillDelete(del);
    window.cdOpenDialog(del, backTo);
  }
  function remove() {
    var c = target.chat, g = target.group;
    if (g) {
      inPlace(g.id).forEach(function (x) { if (byCoach(x)) G.of[x.id] = 'recent'; else delete G.of[x.id]; });
      G.groups.splice(G.groups.indexOf(g), 1);
      saveGroups();
      renderList();
      return;
    }
    if (!c || chats.indexOf(c) < 0) return;
    chats.splice(chats.indexOf(c), 1);
    cdNewChats.read(c.id);
    if (groupsOn()) { delete G.of[c.id]; saveGroups(); }
    if (c.ride) RIDE.reset();
    if (c.id === currentId()) location.hash = href(''); else renderList();
  }
  if (del) del.querySelector('[data-coach-del-confirm]').addEventListener('click', function () { window.cdCloseDialog(del); remove(); });
  [renModal, del, chatSheet].forEach(function (d) {
    // After a change the list is new: the focus goes back to the same button in it
    if (d) d.addEventListener('close', function () { setTimeout(function () { var a = document.activeElement; if (!a || a === document.body || a.id === 'coach-drawer') giveBack(backTo); }, 0); });
  });

  // ---------- The sheet (phones and tablets) ----------
  // It works like the others: Move to group, Rename and Delete… slide in a second level (Back, the title, the X)
  var lvls = {};
  if (chatSheet) {
    chatSheet.querySelectorAll('.sheet-level').forEach(function (l) { lvls[l.dataset.level] = l; });
    chatSheet.addEventListener('click', function (e) {
      var t = e.target, b = t.closest('[data-to]');
      if (b) { var c = target.chat; window.cdCloseDialog(chatSheet); moveTo(c, b.dataset.to); return; }
      if (t.closest('.sheet-back')) { level(naming && naming.kind === 'new' && !lvls.rename.hidden ? 'move' : 'root', true); return; }
      if (t.closest('[data-coach-sheet-rename]')) { naming = { kind: target.group ? 'group' : 'chat', what: target }; level('rename'); return; }
      if (t.closest('[data-coach-sheet-move]')) { level('move'); return; }
      if (t.closest('[data-coach-sheet-new]')) { naming = { kind: 'new', what: target }; level('rename'); return; }
      if (t.closest('[data-coach-sheet-delete]')) {
        if (target.group && !inPlace(target.group.id).length) { window.cdCloseDialog(chatSheet); remove(); } else level('delete');
        return;
      }
      if (t.closest('[data-coach-sheet-cancel]')) { window.cdCloseDialog(chatSheet); return; }
      if (t.closest('[data-coach-sheet-del-confirm]')) { window.cdCloseDialog(chatSheet); remove(); }
    });
  }
  function openSheet(name) {
    level(name, null);
    // New group from the list has nothing to go back to
    lvls.rename.querySelector('.sheet-back').style.visibility = name === 'rename' ? 'hidden' : '';
    window.cdOpenDialog(chatSheet, backTo);
  }
  function level(name, back) {
    Object.keys(lvls).forEach(function (k) { lvls[k].hidden = k !== name; });
    var l = lvls[name];
    l.classList.remove('is-in', 'is-back');
    if (back !== null) { void l.offsetWidth; l.classList.add(back ? 'is-back' : 'is-in'); }
    if (name === 'root') {
      var g = target.group, h = l.querySelector('#coach-chat-sheet-title');
      if (g && !g.demo) h.setAttribute('translate', 'no'); else h.removeAttribute('translate');
      h.textContent = g ? g.name : target.chat.title;
      l.querySelector('[data-coach-sheet-move]').hidden = !!g || !groupsOn();
    }
    if (name === 'move') l.querySelector('[data-coach-places]').innerHTML = places(target.chat).map(function (p) {
      var on = placeOf(target.chat) === p.id;
      return '<button class="sheet-item" type="button" aria-pressed="' + on + '" data-to="' + esc(p.id) + '"><span class="truncate"' + (p.own ? ' translate="no"' : '') + '>' + esc(p.name) + '</span>' + (on ? CD_ICON('check') : '') + '</button>';
    }).join('');
    if (name === 'rename') fillName(l);
    if (name === 'delete') fillDelete(l);
  }

  // ---------- Drag a chat to a group (the sidebar, with a mouse or a pen) ----------
  // The chat's name follows the pointer; the group under it lights up. While dragging, a "New group" row opens over
  // Recent; a closed group opens after a moment; near the ends the list scrolls; Esc leaves everything as it was.
  var sideNav = document.querySelector('[data-coach-list]'), sideArea = sideNav && sideNav.closest('.scroll-edge-area'), dr = null;
  if (sideNav) {
    sideNav.addEventListener('dragstart', function (e) { e.preventDefault(); });
    sideNav.addEventListener('pointerdown', function (e) {
      var row = e.target.closest('.coach-row'), c = row && !e.target.closest('.coach-more') && find(row.dataset.chat);
      if (!c || !groupsOn() || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.pointerType === 'touch') return;
      dr = { chat: c, row: row, x0: e.clientX, y0: e.clientY, opened: [] };
    });
    document.addEventListener('pointermove', function (e) {
      if (!dr) return;
      if (dr.on && !e.buttons) { dragEnd(false); return; } // let go outside the window
      dr.x = e.clientX; dr.y = e.clientY;
      if (!dr.on) {
        if (Math.hypot(dr.x - dr.x0, dr.y - dr.y0) < 6) return;
        dr.on = true;
        dr.ghost = document.createElement('div');
        dr.ghost.className = 'coach-drag';
        dr.ghost.setAttribute('aria-hidden', 'true');
        dr.ghost.innerHTML = '<span class="truncate">' + esc(dr.chat.title) + '</span>';
        document.body.appendChild(dr.ghost);
        dr.row.classList.add('is-dragged');
        document.documentElement.classList.add('is-chat-drag');
        sideNav.classList.add('is-sorting');
        requestAnimationFrame(dragScroll);
      }
      dr.ghost.style.translate = (dr.x + 12) + 'px ' + (dr.y + 8) + 'px';
      dragOver();
    });
    document.addEventListener('pointerup', function () { if (dr) dragEnd(true); });
    document.addEventListener('pointercancel', function () { if (dr) dragEnd(false); });
    document.addEventListener('keydown', function (e) { if (dr && dr.on && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); dragEnd(false); } }, true);
  }
  function dragOver() {
    var el = document.elementFromPoint(dr.x, dr.y), sec = el && el.closest('[data-drop]');
    if (sec && (!sideNav.contains(sec) || !canMove(dr.chat, sec.dataset.drop))) sec = null;
    if (sec === dr.over) return;
    if (dr.over) dr.over.classList.remove('is-over');
    clearTimeout(dr.wait);
    dr.over = sec;
    if (!sec) return;
    sec.classList.add('is-over');
    if (sec.classList.contains('is-closed')) dr.wait = setTimeout(function () { if (dr && dr.over === sec) { dr.opened.push(sec.dataset.drop); toggleGroup(sec.dataset.drop, true, true); } }, 600);
  }
  function dragScroll(now) {
    if (!dr || !dr.on) return;
    var dt = Math.min(32, now - (dr.last || now)) / 1000; // by time, so it's as fast on a 60 Hz as on a 120 Hz screen
    dr.last = now;
    var r = sideArea.getBoundingClientRect(), up = r.top + 48 - dr.y, down = dr.y - (r.bottom - 48), top = sideArea.scrollTop;
    if (dr.x > r.left && dr.x < r.right && (up > 0 || down > 0)) {
      dr.rest = (dr.rest || 0) + (up > 0 ? -Math.min(48, up) : Math.min(48, down)) * 12 * dt; // up to 576px a second
      var px = Math.trunc(dr.rest);
      dr.rest -= px;
      sideArea.scrollTop += px;
      if (sideArea.scrollTop !== top) dragOver();
    }
    requestAnimationFrame(dragScroll);
  }
  function dragEnd(drop) {
    var d = dr;
    dr = null;
    if (!d.on) return;
    clearTimeout(d.wait);
    d.ghost.remove();
    d.row.classList.remove('is-dragged');
    document.documentElement.classList.remove('is-chat-drag');
    sideNav.classList.remove('is-sorting');
    if (d.over) d.over.classList.remove('is-over');
    var to = drop && d.over ? d.over.dataset.drop : '';
    d.opened.forEach(function (id) { toggleGroup(id, id === to, id !== to); }); // opened on the way: only the one it went to stays open
    // The click that ends a drag doesn't open the chat
    var swallow = function (e) { e.preventDefault(); e.stopPropagation(); };
    document.addEventListener('click', swallow, true);
    setTimeout(function () { document.removeEventListener('click', swallow, true); }, 0);
    if (to === 'new') nameIt('new', { chat: d.chat }, d.row.querySelector('.coach-more'));
    else if (to) moveTo(d.chat, to);
  }

  // Metric detail in a modal: the Passport's own detail view (Coach's message, chart, history), moved into the
  // modal while it is open and put back on close. No Go back: Close (or Esc, or a tap outside) returns to the chat.
  var detailModal = document.getElementById('coach-detail-modal'), detailHome = null;
  function openDetail(k) {
    var dv = document.querySelector('[data-view="detail"]');
    if (!detailModal || !dv || !window.__renderDetail || (window.__hasDetail && !window.__hasDetail(k))) return false;
    var slot = detailModal.querySelector('[data-coach-detail-slot]');
    if (dv.parentNode !== slot) { detailHome = { parent: dv.parentNode, next: dv.nextSibling }; slot.appendChild(dv); }
    dv.hidden = false;
    var title = document.title;
    window.cdOpenDialog(detailModal);
    window.__renderDetail(k); // after opening, so the chart has its width
    document.title = title;
    detailModal.querySelector('#coach-detail-title').textContent = dv.querySelector('[data-dt="title"]').textContent;
    detailModal.scrollTop = 0;
    renderList(); // the detail marks its Passport page in the sidebar; keep the chat marked instead
    return true;
  }
  if (detailModal) detailModal.addEventListener('close', function () {
    var dv = detailModal.querySelector('[data-view="detail"]');
    if (!dv) return;
    dv.hidden = true;
    if (detailHome) { detailHome.parent.insertBefore(dv, detailHome.next); detailHome = null; }
  });

  // Your memories (a page of Coach, #coach/memories): what Coach keeps about the rider, as in the app. Coach proposes a
  // memory when it learns something; only confirmed ones are used in chats. Filters by status (with counts); the
  // memories are rows of one card: the memory, then its category and "Confirmed 18 Nov" (the status once, as in the
  // app; Augusto 2026-12-15: it was a tag too). Proposed: Confirm (primary) and Reject; the others: Delete memory
  // (both secondary). A rejected memory is in Text/Secondary, as it is not used.
  var MEM_STATUS = { confirmed: 'Confirmed', proposed: 'Proposed', rejected: 'Rejected' };
  var MEM_FILTERS = [['all', 'All'], ['confirmed', 'Confirmed'], ['proposed', 'Proposed'], ['rejected', 'Rejected']];
  var MEM_EMPTY = { all: 'Nothing yet. Coach proposes a memory when it learns something about you in a chat.', confirmed: 'No confirmed memories yet.',
    proposed: 'Nothing to review. New memories from your chats show up here.', rejected: 'No rejected memories.' };
  function memoriesPage() {
    return '<div class="coach-memories-page">' +
      '<p class="font-text-default text-body">Every detail about your day, life and training, saved right here, so you never have to explain yourself twice. Only confirmed memories are used in your Coach chats.</p>' +
      '<div class="coach-memory-filters" role="group" aria-label="Show memories" data-coach-memory-filters></div>' +
      '<ul class="card coach-memories" data-coach-memory-list></ul></div>';
  }
  function renderMemories() {
    var list = thread.querySelector('[data-coach-memory-list]'), filters = thread.querySelector('[data-coach-memory-filters]');
    if (!list) return;
    var count = function (k) { return k === 'all' ? memories.length : memories.filter(function (m) { return m.status === k; }).length; };
    filters.innerHTML = MEM_FILTERS.map(function (f) {
      var n = count(f[0]); // with none, no number, as in Events
      return '<button class="tab" type="button" aria-pressed="' + (f[0] === memoryFilter) + '" data-memory-filter="' + f[0] + '"><span>' + f[1] + '</span>' + (n ? ' <span class="count-chip" translate="no">' + n + '</span>' : '') + '</button>';
    }).join('');
    var shown = memories.filter(function (m) { return memoryFilter === 'all' || m.status === memoryFilter; });
    list.innerHTML = shown.length ? shown.map(function (m) {
      var i = memories.indexOf(m), s = MEM_STATUS[m.status];
      var acts = m.status === 'proposed'
        ? '<button class="btn btn-md btn-primary" type="button" data-memory-set="confirmed" data-memory="' + i + '">Confirm</button>' +
          '<button class="btn btn-md btn-secondary" type="button" data-memory-set="rejected" data-memory="' + i + '">Reject</button>'
        : '<button class="btn btn-md btn-secondary" type="button" data-memory-delete="' + i + '" aria-label="Delete memory: ' + esc(m.text) + '">Delete memory</button>';
      return '<li class="coach-memory' + (m.status === 'rejected' ? ' is-rejected' : '') + '"><div class="coach-memory-body"><p class="coach-memory-text">' + esc(m.text) + '</p>' +
        '<p class="coach-memory-meta"><span>' + esc(m.cat) + '</span><span aria-hidden="true">\u00b7</span><span>' + s + ' ' + esc(m.date) + '</span></p></div>' +
        '<div class="coach-memory-actions">' + acts + '</div></li>';
    }).join('') : '<li class="coach-memory-empty font-text-default text-body-muted">' + MEM_EMPTY[memoryFilter] + '</li>';
  }
  thread.addEventListener('click', function (e) {
    var f = e.target.closest('[data-memory-filter]');
    if (f) { memoryFilter = f.dataset.memoryFilter; renderMemories(); thread.querySelector('[data-memory-filter="' + memoryFilter + '"]').focus({ preventScroll: true }); return; } // drawn again: the focus stays on it
    var set = e.target.closest('[data-memory-set]');
    if (set) { var m = memories[+set.dataset.memory]; m.status = set.dataset.memorySet; m.date = 'today'; renderMemories(); return; }
    var del = e.target.closest('[data-memory-delete]');
    if (del) askForget(memories[+del.dataset.memoryDelete], del);
  });
  // Delete memory asks first, in the app's confirm modal (delete.js; a sheet below 1024px), as the app does ("Delete this
  // memory? This cannot be undone."). Then the focus goes to the next memory's button (or the one before, or the filter)
  // and screen readers hear "Memory deleted." (Augusto, 2026-12-15)
  function askForget(m, btn) {
    if (!window.cdConfirmDelete) return forget(m);
    window.cdConfirmDelete({ title: 'Delete this memory?', html: 'Coach forgets \u201c<span class="text-body">' + esc(m.text) + '</span>\u201d', opener: btn,
      onDelete: function () { forget(m); } });
  }
  function forget(m) {
    var list = thread.querySelector('[data-coach-memory-list]'), rows = list ? [].slice.call(list.children) : [];
    var at = rows.map(function (r) { return r.querySelector('[data-memory-delete]'); }).indexOf(thread.querySelector('[data-memory-delete="' + memories.indexOf(m) + '"]'));
    memories.splice(memories.indexOf(m), 1); renderMemories();
    var left = list ? list.querySelectorAll('.coach-memory') : [], row = left[Math.min(Math.max(at, 0), left.length - 1)];
    var to = (row && row.querySelector('button')) || thread.querySelector('[data-memory-filter][aria-pressed="true"]');
    if (to) to.focus({ preventScroll: true });
    if (window.cdDeleted) cdDeleted.announce('Memory deleted.');
  }

  // Admin tools > WIP features > Chat groups (app.js): the list is drawn again, with or without them
  window.addEventListener('cd-chat-groups', function () { closeMenu(); renderList(); });

  // The multi-page prototype routes coach.html#<chat> itself; the artifact's router calls __coachRender
  if (!router) { window.addEventListener('hashchange', render); render(); }
})();
