#!/usr/bin/env python3
"""Build CD Coach (Web App): the CSS, the texts, artifact.html and the separate pages.

1. Compiles assets/tailwind.css (which imports the read-only assets/cd-theme.css) into assets/tw.css.
2. Inlines the same CSS into artifact.html, between the <style data-build="tailwind"> markers.
3. Runs locales.py: downloads the app's translation files (https://cyclingdistrict.coach/locales/) into locales/app/,
   joins them with the prototype's own (locales/prototype/) in assets/locales.js and checks both. The artifact can't fetch
   from other sites, so this copy is what it shows; offline, or with --no-download, the last copy stays.
4. Events: writes assets/events-data.js from Camisola's folder (../cd-events), when it is there; without it, the last copy stays.
5. Copies every script of assets/ into artifact.html. Where the artifact and the separate pages differ, the script has
   both versions: "//#pages" the pages' code, "//#artifact" the artifact's, as "//| " comments, "//#end".
6. The medals in 3D (Racing): makes assets/medal-3d.js from medal-3d/, with three.js inside, when esbuild and three are installed
   (npm install, in the folder above); without them, the last copy stays. It isn't copied into artifact.html: racing.js loads it.
7. Checks the icons: every one on a page or in a script is a drawing of assets/icons.js, and Design System > Icons has all.
8. Runs pages.py: writes the separate pages (index.html, coach.html…) from artifact.html.

So what is edited by hand is: the markup in artifact.html, the scripts and the CSS in assets/, the texts in
locales/prototype/. Never the scripts or the CSS inside artifact.html, nor the separate pages.

Usage: python3 build.py                 (one build)
       python3 build.py --no-download   (the same, with the last copy of the app's translation files)
       python3 build.py --watch         (rebuild assets/tw.css on every change; run once without --watch for the rest)

The Tailwind CLI is the official standalone binary in .tools/tailwindcss (not in Git). Anyone with Node can use
`npx @tailwindcss/cli -i assets/tailwind.css -o assets/tw.css --minify` instead.
"""
import os, re, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
CLI = os.path.join(ROOT, '.tools', 'tailwindcss')
IN, OUT, ART = 'assets/tailwind.css', 'assets/tw.css', 'artifact.html'
SCRIPTS = ('icons', 'profiles', 'locales', 'i18n', 'delete', 'lab-data', 'zones', 'number-field', 'calendar', 'select', 'onboarding', 'workout', 'vo2', 'vo2-scenarios', 'app',
           'power-profile', 'detail', 'marble', 'training', 'bike-drawings', 'bike-fit', 'studio-setup', 'design-system', 'lab-tests', 'lab-check', 'documents', 'racing', 'events-data', 'events', 'profile', 'coach')


def read(path):
    with open(os.path.join(ROOT, path), encoding='utf-8') as f:
        return f.read()


def write(path, text):
    with open(os.path.join(ROOT, path), 'w', encoding='utf-8') as f:
        f.write(text)


def tailwind(*extra):
    cmd = [CLI] if os.path.exists(CLI) else (['npx', '@tailwindcss/cli'] if shutil.which('npx') else None)
    if not cmd:
        sys.exit('No Tailwind CLI: put the standalone binary in .tools/tailwindcss or install Node.')
    subprocess.run(cmd + ['-i', IN, '-o', OUT, '--minify', *extra], cwd=ROOT, check=True)


def inline():
    css, html = read(OUT).strip(), read(ART)
    tag = '<style data-build="tailwind">' + css.replace('</style', '<\\/style') + '</style>'
    html, n = re.subn(r'<style data-build="tailwind">.*?</style>', lambda m: tag, html, count=1, flags=re.S)
    assert n == 1 and len(html) > 100000
    write(ART, html)
    print('inlined %d bytes of CSS into %s' % (len(css), ART))


def locales(download=True):
    import locales as L  # locales.py: the app's files, the prototype's own and the check
    if download:
        L.build()
    else:
        L.write_js()
        L.write_md()
        L.check()


# Events: the races of Camisola, our free race calendar, read from its own folder and never edited here. Its data files, and the
# map's shapes from its site.js. Portugal only: Camisola's Spain isn't for CD Coach.
CAMISOLA = os.path.join(ROOT, '..', 'cd-events')


def brackets(src, i):
    """The JavaScript object or array that starts at src[i], by matching brackets."""
    depth, quote, j = 0, None, i
    while True:
        c = src[j]
        if quote:
            if c == '\\':
                j += 1
            elif c == quote:
                quote = None
        elif c == '/' and src[j + 1] == '/':  # a comment, to the line's end
            j = src.index('\n', j)
        elif c in '\'"`':
            quote = c
        elif c in '[{':
            depth += 1
        elif c in ']}':
            depth -= 1
            if not depth:
                return src[i:j + 1]
        j += 1


def events():
    if not os.path.isdir(CAMISOLA):
        print('events: no ../cd-events here, so assets/events-data.js stays as it is')
        return

    def camisola(*p):
        with open(os.path.join(CAMISOLA, *p), encoding='utf-8') as f:
            return f.read().strip()
    site = camisola('v2', 'site.js')

    def const(name):
        return brackets(site, site.index('const %s = ' % name) + len('const %s = ' % name))
    rivers = brackets(site, site.index('[', site.index('RIVERS.splice(0, RIVERS.length, ...')))  # Portugal's
    body = '\n'.join([camisola('data', 'events-pt.js'), camisola('v2', 'events.js'), camisola('data', 'events-indoor.js'),
                      'window.CAMISOLA_MAP = { %s, RIVERS: %s };' % (', '.join('%s: %s' % (n, const(n)) for n in ('GEO', 'LAND', 'CITIES', 'FR', 'ORG')), rivers)])
    # Camisola's own notes stay in Camisola: the lines that are only a comment, and the ones after the data
    lines = [re.sub(r"(?<=[\]},;]) *// .*$", '', line) for line in body.split('\n') if not line.lstrip().startswith('//')]
    write('assets/events-data.js', "// Camisola's events and map (Events, events.js). Written by build.py from ../cd-events when that folder is there; "
          "don't edit.\n" + '\n'.join(lines) + '\n')
    print('events: %d bytes from ../cd-events' % len('\n'.join(lines)))


def medal():
    """assets/medal-3d.js, from medal-3d/: the medals of Racing, in one file with three.js."""
    # npm install puts them beside this file (the developer's repository) or one folder up (the preview's, where this is web-app/)
    modules = next((d for d in (os.path.join(ROOT, 'node_modules'), os.path.join(ROOT, '..', 'node_modules'))
                    if all(os.path.isdir(os.path.join(d, m)) for m in ('three', 'esbuild'))), None)
    if not modules:
        print('medal-3d: no esbuild or three here (npm install), so assets/medal-3d.js stays as it is')
        return
    subprocess.run([os.path.join(modules, '.bin', 'esbuild'), 'medal-3d/main.js', '--bundle', '--minify', '--format=iife', '--target=es2020', '--legal-comments=eof', '--log-level=warning',
                    "--banner:js=// The medals in 3D. Made by build.py from medal-3d/, don't edit", '--outfile=assets/medal-3d.js'], cwd=ROOT, check=True)
    print('medal-3d: %d KB' % (os.path.getsize(os.path.join(ROOT, 'assets', 'medal-3d.js')) // 1024))


def for_artifact(js):
    """The script as artifact.html has it: "//#artifact" instead of "//#pages" (see the top of this file)."""
    def own(m):
        return ''.join(re.sub(r'^( *)//\| ?', r'\1', line) + '\n' for line in m.group(1).split('\n')[:-1])
    js = re.sub(r'^ *//#pages\n.*?^ *//#artifact\n(.*?)^ *//#end\n', own, js, flags=re.S | re.M)
    assert not re.search(r'^ *//(#(pages|artifact|end)$|\| )', js, re.M), 'a //#pages, //#artifact or //#end is missing'
    return js.strip().replace('</script', '<\\/script')


def inline_scripts():
    """Each script of assets/ replaces its copy in artifact.html, found by its first line (so keep that line unique)."""
    html = read(ART)
    for name in SCRIPTS:
        src = for_artifact(read('assets/%s.js' % name))
        first = re.escape(src.split('\n')[0])
        html, n = re.subn(r'(<script[^>]*>\n)' + first + r'\n.*?(\n</script>)', lambda m: m.group(1) + src + m.group(2), html, flags=re.S)
        assert n == 1, 'assets/%s.js: %d copies in %s start with its first line' % (name, n, ART)
    assert len(html) > 100000
    write(ART, html)
    print('copied %d scripts into %s' % (len(SCRIPTS), ART))


def icons():
    """One drawing per icon: the 16 and 24px SVGs in artifact.html are the paths of assets/icons.js, the other scripts draw
    none of their own, each icon is one path, and Design System > Icons shows them all."""
    line = 'stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"'
    known, wrong = {}, []
    for name, size, d, solid in re.findall(r"^    '([a-z-]+)': \[(\d+), '([^']+)'(, 1)?\],?$", read('assets/icons.js'), re.M):
        known['%s <path d="%s" %s/>' % (size, d, 'fill="currentColor" fill-rule="evenodd"' if solid else line)] = name
    def look(where, text):
        for size, body in re.findall(r'<svg\b[^>]*viewBox="0 0 (16|24) \1"[^>]*>(.*?)</svg>', text, re.S):
            if '%s %s' % (size, body) not in known:
                wrong.append('%s: an icon that is not in assets/icons.js: %s' % (where, body[:90]))
    look(ART, re.sub(r'<script\b.*?</script>', '', read(ART), flags=re.S))
    for name in SCRIPTS:
        if name != 'icons':
            look('assets/%s.js' % name, read('assets/%s.js' % name))
    page = re.search(r'data-view="ds-icons".*?</main>', read(ART), re.S).group(0)
    shown = set(re.findall(r'<span class="ds-icon-box[^"]*" data-ds-draw="([a-z-]+)"', page))
    wrong += ['Design System > Icons: %s is missing' % n for n in sorted(set(known.values()) - shown)]
    wrong += ['Design System > Icons: %s is not in assets/icons.js' % n for n in sorted(shown - set(known.values()))]
    if len(known) < 40 or wrong:
        sys.exit('Icons:\n  ' + '\n  '.join(wrong or ['assets/icons.js could not be read']))
    print('icons: %d, one path each, all in the Design System' % len(known))


if __name__ == '__main__':
    if '--watch' in sys.argv:
        tailwind('--watch')
    else:
        import pages
        tailwind()
        inline()
        locales('--no-download' not in sys.argv)
        events()
        medal()
        inline_scripts()
        icons()
        pages.pages()
