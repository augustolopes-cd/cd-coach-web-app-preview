#!/usr/bin/env python3
"""Translations for the prototype: the app's files, the prototype's own, and a check of both.

locales/app/en.json, pt.json        The app's translation files, as the developer publishes them at
                                    https://cyclingdistrict.coach/locales/. Downloaded here, never edited by hand:
                                    their Git history shows what changed on that side.
locales/prototype/en.json, pt.json  Wording the prototype has and the app's files don't (yet). Same format and the
                                    same areas as the app's files (passport, coach, activityModal…), plus
                                    "wip" for features in progress (Notifications, What's New), "prototype" for what only exists
                                    in the prototype (Admin tools, Device preview), "races" for Events here and Races in the
                                    iOS app, "events" for what only the web's Events has, and "ios" for what only the iOS
                                    app has (left out of assets/locales.js). ios/tools/generate_strings.py reads "races"
                                    and "ios".
                                    Edit these by hand: the same key in both files.
locales/copy.json                   The exceptions to the copy rules: names, words that stay in English, areas left out.
locales/sentence-case.json          The app's texts still in Title Case: {lang: {key: [the app's text now, sentence case]}}.
                                    The prototype shows the sentence-case version while the app's text is still that one.
locales/wording.json                Other changes to the app's wording ("Visualizar" → "Descarregar"), the same way:
                                    {lang: {key: [the app's text now, ours, why]}}.

python3 locales.py            downloads the app's files, writes assets/locales.js (both sets, for the pages and the
                              artifact, with the app's Title Case texts in sentence case) and the tables of
                              sentence-case.md, and prints the check
python3 locales.py check      only the check, in full
python3 build.py              runs the first one too

The check lists:
  - keys that are in only one of the prototype's two files (a Portuguese text missing, or a leftover)
  - prototype keys the app now has too (the app's text wins: delete the prototype's)
  - prototype English the app now has under another key in the same area (delete the prototype's)
  - prototype English no longer found in the prototype's code (the wording changed: update or delete it); for the
    "ios" and "races" areas, in the iOS app's Swift code
  - empty Portuguese in the app's files
  - text in Title Case ("Power Profile"): all copy is in sentence case, see DEVELOPER-NOTES.md > Copy. In the
    prototype's files (write it in sentence case) and in the app's when locales/sentence-case.json has no version yet
  - sentence-case versions the app no longer needs (it changed the text: delete them from locales/sentence-case.json),
    and the same for locales/wording.json
  - Portuguese that translates a word meant to stay in English ("bike fit")
The exceptions to the copy rules (names, words that stay in English, areas left out) are in locales/copy.json.

The app's text always wins: the prototype's files only fill in what the app doesn't have.
"""
import html as htmllib, glob, json, os, re, sys, time, urllib.request

ROOT = os.path.dirname(os.path.abspath(__file__))
DIR = os.path.join(ROOT, 'locales')
URL = 'https://cyclingdistrict.coach/locales/%s.json'
LANGS = ('en', 'pt')
IOS_ONLY = ('ios',)  # areas of locales/prototype that only the iOS app uses
IN_IOS = ('ios', 'races')  # and the ones it has: Events shares "races" with the iOS app's Races ("events" is the web's own)


def path(kind, lang):
    return os.path.join(DIR, kind, lang + '.json')


def load(kind, lang):
    try:
        with open(path(kind, lang), encoding='utf-8') as f:
            return json.load(f)
    except FileNotFoundError:
        return {}


def save(kind, lang, data):
    os.makedirs(os.path.dirname(path(kind, lang)), exist_ok=True)
    with open(path(kind, lang), 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write('\n')


def flat(d, p='', out=None):
    out = {} if out is None else out
    for k, v in (d or {}).items():
        key = p + '.' + k if p else k
        if isinstance(v, dict):
            flat(v, key, out)
        else:
            out[key] = v
    return out


def download():
    """The app's files into locales/app/. Offline (or refused), the last copy stays."""
    try:
        got = {}
        for lang in LANGS:
            req = urllib.request.Request(URL % lang, headers={'User-Agent': 'passport-prototype-build'})
            got[lang] = json.loads(urllib.request.urlopen(req, timeout=15).read().decode('utf-8'))
    except Exception as e:
        print('locales: could not download the app\'s files (%s), kept the last copy' % e)
        return False
    changed = [lang for lang in LANGS if got[lang] != load('app', lang)]
    for lang in changed:
        save('app', lang, got[lang])
    print('locales: app files ' + ('updated: ' + ', '.join(l + '.json' for l in changed) if changed else 'unchanged'))
    return bool(changed)


# ---------- Sentence case for the app's texts ----------
def sentence_fixes():
    """locales/sentence-case.json: the app's texts still in Title Case, {lang: {key: [the app's text now, sentence case]}}."""
    try:
        with open(os.path.join(DIR, 'sentence-case.json'), encoding='utf-8') as f:
            return json.load(f)
    except FileNotFoundError:
        return {}


def wording_fixes():
    """locales/wording.json: other changes to the app's wording, {lang: {key: [the app's text now, ours, why]}}."""
    try:
        with open(os.path.join(DIR, 'wording.json'), encoding='utf-8') as f:
            return json.load(f)
    except FileNotFoundError:
        return {}


def with_fixes(lang, data):
    """The app's file with its Title Case texts in sentence case (and locales/wording.json's changes), as the prototype
    shows them. A text is changed only while the app still has the wording the fix was written for; once the app
    changes it, the app's text shows. The count is of the sentence-case ones."""
    out = json.loads(json.dumps(data))
    for key, (now, fixed, *why) in wording_fixes().get(lang, {}).items():
        *parents, last = key.split('.')
        node = out
        for k in parents:
            node = node.get(k) if isinstance(node, dict) else None
        if isinstance(node, dict) and node.get(last) == now:
            node[last] = fixed
    fixes = sentence_fixes().get(lang, {})
    done = 0
    for key, (now, fixed) in fixes.items():
        *parents, last = key.split('.')
        node = out
        for k in parents:
            node = node.get(k) if isinstance(node, dict) else None
        if isinstance(node, dict) and node.get(last) == now:
            node[last] = fixed
            done += 1
    return out, done


def fix_list(lang):
    """The same changes for i18n.js, which puts them into the files it fetches from the site: [key, the app's text now, ours],
    the wording ones first, as in with_fixes. They need the app's text now, so one it no longer matches does nothing."""
    return [[key, now, fixed] for fixes in (wording_fixes(), sentence_fixes())
            for key, (now, fixed, *why) in fixes.get(lang, {}).items()]


def write_md():
    """The two tables of sentence-case.md (for the developer), from locales/sentence-case.json. The text above them stays."""
    md = os.path.join(ROOT, 'sentence-case.md')
    try:
        with open(md, encoding='utf-8') as f:
            head = f.read().split('\n## English', 1)[0].rstrip('\n')
    except FileNotFoundError:
        return
    fixes = sentence_fixes()
    cell = lambda t: t.replace('|', '\\|').replace('\n', ' ')
    parts = [head]
    for lang, title in (('en', 'English'), ('pt', 'Portuguese')):
        rows = fixes.get(lang, {})
        parts.append('## %s (`%s.json`): %d texts\n\n| Key | Now | Sentence case |\n|---|---|---|\n' % (title, lang, len(rows))
                     + '\n'.join('| `%s` | %s | %s |' % (k, cell(a), cell(b)) for k, (a, b) in rows.items()))
    with open(md, 'w', encoding='utf-8') as f:
        f.write('\n\n'.join(parts) + '\n')


def write_js():
    """assets/locales.js: the app's files (their Title Case texts in sentence case, see locales/sentence-case.json) and
    the prototype's, for the pages (and inlined into the artifact), and the changes made to the app's texts, for the
    files the separate pages fetch from the site. IOS_ONLY is left out."""
    app = {l: with_fixes(l, load('app', l))[0] for l in LANGS}
    extra = {l: {k: v for k, v in load('prototype', l).items() if k not in IOS_ONLY} for l in LANGS}
    data = {'stamp': int(time.time() * 1000), 'source': 'copy', 'en': app['en'], 'pt': app['pt'], 'extra': extra,
            'fixes': {l: fix_list(l) for l in LANGS}}
    # The same texts keep their stamp, so a build that changes nothing leaves the files as they were
    try:
        with open(os.path.join(ROOT, 'assets', 'locales.js'), encoding='utf-8') as f:
            was = json.loads(f.read().split('window.CD_LOCALES = ', 1)[1].rstrip().rstrip(';'))
        if {**was, 'stamp': 0} == {**data, 'stamp': 0}:
            data['stamp'] = was['stamp']
    except (OSError, IndexError, ValueError, KeyError):
        pass
    body = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    with open(os.path.join(ROOT, 'assets', 'locales.js'), 'w', encoding='utf-8') as f:
        f.write('// Made by locales.py from locales/app (the app\'s files, %s) and locales/prototype (the prototype\'s own).\n'
                '// Do not edit: change locales/prototype/*.json and run python3 locales.py (or build.py).\n'
                'window.CD_LOCALES = %s;\n' % (URL % '<lang>', body))


# ---------- The check ----------
def kn(s):
    s = htmllib.unescape(s)
    s = s.replace('\u2018', "'").replace('\u2019', "'").replace('\u2032', "'").replace('\u201c', '"').replace('\u201d', '"')
    return re.sub(r'\s+', ' ', s.replace('\u2026', '...')).strip()


def corpus():
    """All the prototype's own code and pages, as one string to search for wording."""
    files = [f for f in glob.glob(os.path.join(ROOT, '*.html')) if os.path.basename(f) != 'artifact.html']
    files += [f for f in glob.glob(os.path.join(ROOT, 'assets', '*.js'))
              if os.path.basename(f) not in ('locales.js', 'i18n.js', 'medal-3d.js')]
    text = ''
    for f in files:
        with open(f, encoding='utf-8') as fh:
            text += '\n' + fh.read()
    text = re.sub(r"\\(['\"])", r'\1', text)  # 'It\'s' in JavaScript
    text = re.sub(r'\\u([0-9a-fA-F]{4})', lambda m: chr(int(m.group(1), 16)), text)
    return kn(text)


def ios_corpus():
    """The iOS app's Swift code (ios/CDCoach), for IN_IOS: the same search as the prototype's code."""
    files = [f for f in glob.glob(os.path.join(ROOT, 'ios', 'CDCoach', '**', '*.swift'), recursive=True)
             if '/Generated/' not in f and '/Catalog/' not in f]
    text = ''
    for f in files:
        with open(f, encoding='utf-8') as fh:
            text += '\n' + fh.read()
    return kn(text.replace('\\"', '"')) if files else None


def in_code(en, code):
    """Whether this English is still in the code. {{…}} values are filled in at run time, so each piece of wording
    between them is looked for on its own; markup may be written with attributes in the code."""
    en = kn(re.sub(r'<(\w+)[^>]*>', r'<\1>', en))
    bits = [b for b in re.split(r'\{\{[^}]+\}\}|<[^>]+>', en) if len(re.sub(r'[^A-Za-z]', '', b)) >= 3]
    if all(b.strip() in code for b in bits):
        return True
    # Put together from pieces at run time ("Z" + n + " " + name): then every word has to be somewhere in the code
    words = set(re.findall(r"[A-Za-z][A-Za-z']{2,}", re.sub(r'\{\{[^}]+\}\}|<[^>]+>', ' ', en)))
    return all(re.search(r'(?<![A-Za-z])' + re.escape(w) + r'(?![A-Za-z])', code, re.I) for w in words)


# The exceptions to the copy rules (names, terms that stay in English, areas left out) are in locales/copy.json
def copy_rules():
    with open(os.path.join(DIR, 'copy.json'), encoding='utf-8') as fh:
        return json.load(fh)


COPY = copy_rules()
_names = [n for k, v in COPY['names'].items() if k != 'about' for n in v]
NAMES = set(n for n in _names if ' ' not in n)             # words that keep their capital anywhere in a text
PHRASES = tuple(sorted((n for n in _names if ' ' in n), key=len, reverse=True))  # names of more than one word
NAMES_AREAS = tuple(k for k in COPY['areas'] if k != 'about')
SAME_IN_PT = COPY['sameInPortuguese']['terms']


def title_case(s):
    """The words that make a text look like Title Case, or []. A label ("Power Profile", "Ver Treino") with a capital
    after the first word, or two capitalised words in a row anywhere ("…saved to Scans And Documents"). One capital in
    a sentence is usually the name of a button or a band being quoted ("tap Upload scan"), so it is let through.
    Acronyms (FTP, VO2, W, iOS) and names are always fine, and so is a path through another app's menus."""
    for p in PHRASES:
        s = s.replace(p, 'name')
    s = re.sub(r'\{\{[^}]*\}\}|\$t\([^)]*\)|<[^>]+>|&\w+;', ' ', s)
    found = []
    # A label, not a sentence: no full stop. In a short text "Máx." or "Méd." is an abbreviation, not the end of one
    whole = s.strip()
    if len(re.findall(r"[^\W\d_]+", whole)) <= 6:
        whole = re.sub(r'(?<=\b[^\W\d_]{3})\.', '', whole)
    for seg in re.split(r'[.!?:;·•|—–\n"“”‘’()\[\]/]+|, (?=[A-Z])', s):
        if '→' in seg:  # a path through another app's menus ("Settings → Calendar"), written as that app writes it
            continue
        words = re.findall(r"[^\W\d_][\w′'’-]*", seg)
        # True: a capital that shouldn't be there (not an acronym, not a name)
        caps = [w[0].isupper() and not w.isupper() and not re.search(r'[A-Z].*[A-Z]|\d', w) and w not in NAMES
                and w.split('-')[0] not in NAMES for w in words]
        label = len(words) <= 6 and not re.search(r'[.!?](\s|$)', whole)
        for i in range(1, len(words)):
            if caps[i] and (label or caps[i - 1] and i > 1 or i + 1 < len(words) and caps[i + 1]):
                found.append(words[i])
    return found


# How numbers are written (locales/copy.json > numbers): what the check looks for, with the rule each one breaks
UNITS = r'(?:w/kg|kg|km|bpm|rpm|kcal|kJ|mm|w)'
NUMBER_RULES = [
    (r'\d+\s?W\b(?![′\']bal|/)', 'W after a number: write w ("250 w")'),
    (r'\d' + UNITS + r'\b', 'no space before the unit ("250 w")'),
    (r'\d %', 'a space before % ("6,5%")'),
    (r'(?<![\w\-–/.])-\d', 'a hyphen as minus: write − ("−0.4 kg")'),
    (r'(?<![\w\-–/.:])\d+(?:[.,]\d+)?-\d+(?![\w\-:])', 'a hyphen in a range: write – ("63–64")'),
    (r'\b\d+h \d+m\b', 'a space in a duration ("1h57m")'),
    (r'\bZ\d-Z\d\b', 'a hyphen between zones: write – ("Z1–Z2")'),
]
NUMBER_RULES_PT = [(r'(?<![\d.])\d+\.\d+(?![\d.])', 'a full stop in a Portuguese decimal ("4,2")')]


def number_rows(d, lang):
    rows = []
    for k, v in sorted(d.items()):
        if not isinstance(v, str) or k.startswith(NAMES_AREAS):
            continue
        for pat, why in NUMBER_RULES + (NUMBER_RULES_PT if lang == 'pt' else []):
            m = re.search(pat, re.sub(r'<[^>]+>|\{\{[^}]*\}\}', ' ', v))
            if m:
                rows.append('%s  "%s"  [%s]' % (k, m.group(0), why))
    return rows


def title_rows(d):
    return ['%s  "%s"' % (k, v[:90].replace('\n', ' ')) for k, v in sorted(d.items())
            if isinstance(v, str) and not k.startswith(NAMES_AREAS) and title_case(v)]


def check(full=False):
    raw = {l: flat(load('app', l)) for l in LANGS}
    app = {l: flat(with_fixes(l, load('app', l))[0]) for l in LANGS}  # as the prototype shows it
    pro = {l: flat(load('prototype', l)) for l in LANGS}
    fixes = sentence_fixes()
    app_by_en = {}
    for k, v in app['en'].items():
        if isinstance(v, str) and app['pt'].get(k):
            app_by_en.setdefault(kn(v).lower(), k)
    code = corpus()
    ios_code = ios_corpus()
    report = []

    def section(title, rows):
        if rows:
            report.append((title, rows))

    section('Only in prototype/en.json (no Portuguese yet)', sorted(set(pro['en']) - set(pro['pt'])))
    section('Only in prototype/pt.json (leftover: no English)', sorted(set(pro['pt']) - set(pro['en'])))
    section('Prototype keys the app now has too (the app\'s text wins: delete these)',
            ['%s  app: "%s"' % (k, app['en'][k]) for k in sorted(pro['en']) if k in app['en']])
    # Markup strings stay: i18n.js matches a paragraph with a link or bold only against the prototype's own
    same = [(k, app_by_en[kn(v).lower()]) for k, v in sorted(pro['en'].items())
            if isinstance(v, str) and kn(v).lower() in app_by_en and k not in app['en'] and not re.search(r'</?[a-z]', v, re.I)]
    section('Prototype English the app now has in the same area (the app\'s wins there: delete these)',
            ['%s  →  %s' % (k, a) for k, a in same if k.split('.')[0] == a.split('.')[0]])
    if full:  # the same words elsewhere in the app, often with another meaning ("Fitness" is also a menu): kept on purpose
        section('For information: the same English in another area of the app',
                ['%s  →  %s' % (k, a) for k, a in same if k.split('.')[0] != a.split('.')[0]])
    section('Prototype English not found in the code any more (wording changed: update or delete)',
            ['%s  "%s"' % (k, v[:90]) for k, v in sorted(pro['en'].items())
             if isinstance(v, str) and k.split('.')[0] not in IN_IOS and not in_code(v, code)])
    if ios_code is not None:
        section('"ios" and "races" English not found in the iOS app\'s code (its wording differs: change it in ios/, or update the key)',
                ['%s  "%s"' % (k, v[:90]) for k, v in sorted(pro['en'].items())
                 if isinstance(v, str) and k.split('.')[0] in IN_IOS and k != 'ios.about' and not in_code(v, ios_code)])
    section('Empty Portuguese in the app\'s files',
            [k for k, v in sorted(app['pt'].items()) if isinstance(v, str) and not v.strip() and (app['en'].get(k) or '').strip()])

    section('Portuguese that translates a word that stays in English (locales/copy.json > sameInPortuguese)',
            ['%s  "%s"  [%s]' % (k, pro['pt'].get(k, '')[:80], w) for k, v in sorted(pro['en'].items()) for w in SAME_IN_PT
             if isinstance(v, str) and re.search(r'(?<!\w)' + re.escape(w) + r'(?!\w)', v, re.I)
             and not re.search(r'(?<!\w)' + re.escape(w) + r'(?!\w)', str(pro['pt'].get(k, '')), re.I)])
    section('Title Case in the prototype\'s files (write it in sentence case, here and in the code)',
            title_rows(pro['en']) + title_rows(pro['pt']))
    section('Numbers in the prototype\'s files not written as locales/copy.json > numbers says (here and in the code)',
            number_rows(pro['en'], 'en') + number_rows(pro['pt'], 'pt'))
    if full:
        for l in LANGS:
            section('For information: numbers in the app\'s %s.json not written as locales/copy.json > numbers says' % l,
                    number_rows(app[l], l))
    for l in LANGS:
        stale = [(k, now, fixed, raw[l].get(k)) for k, (now, fixed) in fixes.get(l, {}).items() if raw[l].get(k) != now]
        section('Sentence-case versions the app no longer needs in %s.json (its text changed: delete them from '
                'locales/sentence-case.json)' % l,
                ['%s  %s' % (k, 'done in the app' if cur == fixed else 'now "%s"' % cur if cur else 'gone from the app')
                 for k, now, fixed, cur in stale])
        stale = [(k, v[0], v[1], raw[l].get(k)) for k, v in wording_fixes().get(l, {}).items() if raw[l].get(k) != v[0]]
        section('Wording changes the app no longer needs in %s.json (its text changed: delete them from locales/wording.json)' % l,
                ['%s  %s' % (k, 'done in the app' if cur == fixed else 'now "%s"' % cur if cur else 'gone from the app')
                 for k, now, fixed, cur in stale])
        section('Title Case in the app\'s %s.json with no sentence-case version yet (add it to locales/sentence-case.json)' % l,
                title_rows(app[l]))

    print('locales: app %d keys, prototype %d keys (%d with Portuguese), %s' % (
        len(app['en']), len(pro['en']), len(set(pro['en']) & set(pro['pt'])),
        ', '.join('%d %s texts of the app shown in sentence case' % (with_fixes(l, load('app', l))[1], l) for l in LANGS)))
    for title, rows in report:
        print('  %s: %d' % (title, len(rows)))
        for r in rows[:None if full else 8]:
            print('    ' + r)
        if not full and len(rows) > 8:
            print('    … python3 locales.py check for all')
    if not report:
        print('  all good')
    return report


def build():
    download()
    write_js()
    write_md()
    check()


if __name__ == '__main__':
    if sys.argv[1:2] == ['check']:
        check(full=True)
    else:
        build()
