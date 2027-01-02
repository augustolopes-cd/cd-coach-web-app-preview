#!/usr/bin/env python3
"""Makes the separate pages (index.html, coach.html, design-system.html…) from artifact.html.

artifact.html is the page to edit: every view is in it, one after the other. Each separate page is one of those views with
the header, its sidebar, the footer, the modals it opens and the scripts it needs, loaded from assets/ instead of inlined.
The links change from the artifact's addresses (#ftp, #detail/hrv) to the pages' (ftp.html, detail.html?m=hrv).

python3 build.py runs this. python3 pages.py writes only the pages. Don't edit the pages by hand: the next build
writes them again.
"""
import os
import re

ROOT = os.path.dirname(os.path.abspath(__file__))
START = ('icons', 'profiles', 'locales', 'i18n')  # every page, first
# The rest, in the order of artifact.html (each one finds what it needs already loaded)
ORDER = ('delete', 'lab-data', 'zones', 'number-field', 'calendar', 'select', 'onboarding', 'workout', 'vo2', 'vo2-scenarios', 'app', 'power-profile', 'detail',
         'marble', 'training', 'bike-drawings', 'bike-fit', 'studio-setup', 'lab-tests', 'lab-check', 'documents', 'racing', 'events-data', 'events', 'profile', 'design-system', 'coach')
COACH_DIALOGS = ('coach-detail-modal', 'coach-drawer', 'coach-chat-sheet', 'coach-delete-modal', 'coach-rename-modal')

# page: view in artifact.html, title, tab in the header, link in the sidebar, modals, scripts
PAGES = {
    'index.html': ('overview', 'Overview', 'overview', None, (), ('app',)),
    'calendar.html': ('calendar', 'Calendar', 'calendar', None, (), ('app',)),
    'events.html': ('events', 'Events', 'events', None, (), ('app', 'events-data', 'events')),
    'profile.html': ('profile', 'Profile', None, None, (), ('delete', 'lab-data', 'zones', 'number-field', 'select', 'vo2', 'app', 'racing', 'profile')),
    'onboarding.html': ('onboarding', 'Onboarding', None, None, (), ('number-field', 'calendar', 'onboarding', 'app')),
    'you.html': ('you', 'Passport · You', 'you', 'you', ('avatar-sheet', 'archetype-modal', 'upload-modal'),
                 ('select', 'workout', 'vo2', 'app', 'marble')),
    'ftp.html': ('ftp', 'Passport · Fitness', 'you', 'ftp', (), ('vo2', 'app', 'marble', 'training')),
    'power-profile.html': ('power-profile', 'Passport · Power', 'you', 'power-profile', ('avatar-sheet', 'archetype-modal'),
                           ('delete', 'lab-data', 'zones', 'vo2', 'app', 'power-profile')),
    'body-composition.html': ('body-composition', 'Passport · Body', 'you', 'body-composition', ('upload-modal',),
                              ('app', 'lab-data', 'lab-tests', 'documents', 'delete')),
    'racing.html': ('racing', 'Passport · Racing', 'you', 'racing', (), ('lab-data', 'select', 'app', 'racing')),
    'race.html': ('race', 'Passport · Racing', 'you', 'racing', (), ('lab-data', 'app', 'racing')),
    'energy.html': ('energy', 'Passport · Energy &amp; sleep', 'you', 'energy', (), ('app',)),
    'detail.html': ('detail', 'Passport · Details', 'you', None, ('upload-modal',), ('delete', 'lab-data', 'number-field', 'calendar', 'select', 'vo2', 'vo2-scenarios', 'app', 'detail', 'lab-check')),
    'vo2-scenarios.html': ('vo2-scenarios', 'VO2 max scenarios', 'you', 'ftp', (), ('vo2', 'vo2-scenarios', 'app')),  # prototype only
    'bike-fit.html': ('bike-fit', 'Passport · Bike fit', 'you', 'bike-fit', ('upload-modal',),
                      ('delete', 'lab-data', 'number-field', 'select', 'app', 'bike-drawings', 'studio-setup', 'lab-tests', 'documents')),
    'bike-fit-detail.html': ('bike-fit-detail', 'Passport · Bike fit · Scott Addict RC 20', 'you', 'bike-fit', ('upload-modal',),
                             ('delete', 'lab-data', 'app', 'bike-drawings', 'bike-fit', 'lab-tests', 'documents')),
    'studio-setup.html': ('studio-setup', 'Passport · Studio setup', 'you', 'bike-fit', (), ('delete', 'lab-data', 'number-field', 'select', 'app', 'bike-drawings', 'bike-fit', 'studio-setup')),
    'lab-tests.html': ('lab-tests', 'Passport · Lab tests', 'you', 'lab-tests', ('upload-modal',),
                       ('delete', 'lab-data', 'number-field', 'calendar', 'select', 'vo2', 'app', 'lab-tests', 'lab-check', 'documents')),
    'lab-test.html': ('lab-test', 'Passport · Lab test', 'you', 'lab-tests', ('upload-modal',),
                      ('delete', 'lab-data', 'zones', 'vo2', 'app', 'detail', 'lab-tests', 'documents')),
    'documents.html': ('documents', 'Passport · Scans &amp; documents', 'you', 'documents', ('upload-modal',),
                       ('delete', 'lab-data', 'zones', 'number-field', 'calendar', 'select', 'vo2', 'app', 'lab-tests', 'lab-check', 'documents')),
    'coach.html': ('coach', 'Coach', 'coach', None, COACH_DIALOGS,
                   ('delete', 'lab-data', 'zones', 'number-field', 'calendar', 'select', 'workout', 'vo2', 'app', 'detail', 'marble', 'coach')),
    'design-system.html': ('ds-', 'Introduction · Design System', None, None, ('avatar-sheet', 'ds-demo-modal', 'archetype-modal'),
                           ('delete', 'number-field', 'calendar', 'select', 'lab-data', 'app', 'lab-tests', 'marble', 'training', 'racing', 'design-system')),
}
# data-app of each view; Profile's pages are 'app' too, with data-area="profile" for its own sidebar
APP = {'overview': 'overview', 'calendar': 'calendar', 'events': 'events', 'onboarding': 'onboarding', 'coach': 'coach', 'ds-': 'ds', 'profile': 'profile'}
SIDEBARS = {'profile': ('      <div class="sidebar profile-side">', '      </div>'), 'app': ('      <div class="sidebar app-only">', '      </div>'), 'ds': ('      <nav class="contents lg:block ds-only"', '      </nav>'),
            'coach': ('      <div class="coach-only coach-side">', '      </div>')}
PARAM = {'detail': 'm', 'bike-fit-detail': 'fit', 'studio-setup': 'setup', 'lab-test': 'test', 'race': 'race'}  # pages that show one of several

HEAD = '''<!doctype html>
<html lang="en" data-app="%s">
<!-- Made by pages.py from artifact.html. Don't edit it here: change artifact.html and run python3 build.py. -->
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>%s - CD Coach</title>
<meta name="theme-color" id="theme-color">
%s
<script>
  // Theme before first paint: ?theme=light|dark wins, otherwise follow the OS.
  (function () {
    var param = new URLSearchParams(location.search).get('theme'), saved = null;
    try { saved = localStorage.getItem('cd-theme'); } catch (e) {}
    var pick = param === 'light' || param === 'dark' ? param : saved;
    var theme = pick === 'light' || pick === 'dark'
      ? pick
      : (window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    document.documentElement.dataset.theme = theme;
    try { if (localStorage.getItem('cd-nav') === 'side') document.documentElement.dataset.nav = 'side'; } catch (e) {} // Side navigation (Admin tools)
    // From another page: this one waits hidden until its loader is there (openPage in app.js)
    try { if (/^(app|overview|calendar|events|coach)$/.test(document.documentElement.dataset.app) && sessionStorage.getItem('cd-page') !== location.pathname + location.search) document.documentElement.dataset.opening = ''; } catch (e) {}
  })();
</script>
<link rel="stylesheet" href="assets/tw.css">
</head>
<body>

'''


def between(html, start, end, at=0):
    """From the line that starts with `start` to the next line that is `end`, both included."""
    i = html.index('\n' + start, at) + 1
    j = html.index('\n' + end + '\n', i) + len(end) + 2
    return html[i:j]


def link(href, page):
    """The artifact's address as the page's: #overview → index.html, #lab-test/sweat → lab-test.html?test=sweat."""
    key, _, rest = href[1:].partition('/')
    if key.startswith('ds-') or key == 'design-system':
        return href if page == 'design-system.html' else 'design-system.html' + href
    if key in ('coach', 'onboarding', 'events', 'profile', 'racing'):
        if rest and page == key + '.html':
            return '#' + rest
        return key + '.html' + ('#' + rest if rest else '')
    if key in PARAM:
        return '%s.html?%s=%s' % (key, PARAM[key], rest)
    if key == 'overview':
        return 'index.html'
    return key + '.html' if key + '.html' in PAGES else href


def view_of(art, view):
    """The view's <main> (all of them, for the Design System)."""
    found = re.findall(r'^(    <main [^>]*data-view="%s[^>]*>\n.*?^    </main>\n)' % (view if view == 'ds-' else view + '"'), art, re.S | re.M)
    assert found, 'no view %s in artifact.html' % view
    return found


def pages():
    with open(os.path.join(ROOT, 'artifact.html'), encoding='utf-8') as f:
        art = f.read()
    # the artifact's own links: the app's icon (and its name on a home screen), then the fonts
    links = '\n'.join(re.findall(r'^<(?:link|meta) [^>]*(?:assets/app-icon/|apple-mobile-|fonts\.g)[^>]*>$', art[:art.index('<style')], re.M))
    header = between(art, '<header class="menu">', '</header>')
    aside = between(art, '    <aside ', '    </aside>')
    footer = between(art, '  <footer class="footer">', '  </footer>')
    for page, (view, title, tab, current, dialogs, scripts) in PAGES.items():
        app = APP.get(view, 'app')
        out = header
        if tab:
            out = out.replace('<a class="tab" href="#%s">' % tab, '<a class="tab" href="#%s" aria-current="page">' % tab)
        out += '\n<div class="page">\n  <div class="main">\n'
        if app in SIDEBARS:
            side = aside
            for name, (a, b) in SIDEBARS.items():
                if name != app:
                    side = side.replace(between(side, a, b), '')
            if current:
                side = side.replace('<a class="tab" href="#%s">' % current, '<a class="tab" href="#%s" aria-current="page">' % current)
                side = side.replace('<li hidden><a class="tab" href="#%s"' % current, '<li><a class="tab" href="#%s"' % current)
                assert 'aria-current' in side, page
            out += side + '\n'
        views = view_of(art, view)
        out += '\n'.join(re.sub(r'^([^>]*?) hidden>', r'\1>', v) if n == 0 else v for n, v in enumerate(views))
        out += '  </div>\n\n' + footer + '</div>\n\n'
        out += ''.join(between(art, '<dialog class="%s" id="%s"' % (re.search(r'<dialog class="([^"]*)" id="%s"' % d, art).group(1), d), '</dialog>')
                       for d in dialogs)
        if page == 'coach.html':  # a metric in the chat opens its details in a modal: here that view starts inside it
            slot = '<div data-coach-detail-slot>'
            assert out.count(slot) == 1
            out = out.replace(slot, slot + '\n' + view_of(art, 'detail')[0].rstrip('\n') + '\n  ')
        out = re.sub(r'href="(#[^"]+)"', lambda m: 'href="%s"' % link(m.group(1), page), out)
        for d in set(re.findall(r'data-open="([\w-]+)"', out)):  # the ones in artifact.html: scripts build the rest
            assert 'id="%s"' % d in out or 'id="%s"' % d not in art, '%s opens %s, which is not in its list' % (page, d)
        names = START + tuple(s for s in ORDER if s in scripts)
        assert len(names) == len(START) + len(scripts), page
        out += '\n' + ''.join('<script src="assets/%s.js"></script>\n' % s for s in names) + '</body>\n</html>\n'
        with open(os.path.join(ROOT, page), 'w', encoding='utf-8') as f:
            f.write(HEAD % ('app" data-area="profile' if app == 'profile' else app, title, links) + out)
    print('wrote %d pages from artifact.html' % len(PAGES))


if __name__ == '__main__':
    pages()
