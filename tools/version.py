#!/usr/bin/env python3
"""Puts web-app/ in another copy of the Web App: the developer's repository, for an approved version. It never commits.

python3 tools/version.py FOLDER            says what would change
python3 tools/version.py FOLDER --write    copies the files and makes the separate pages

Left alone there: ios/, the .md files and .gitignore. The changelog and the notes are written there by hand, from web-app/NEXT-VERSION.md.
"""
import filecmp, json, os, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.path.join(ROOT, 'web-app')


def files(folder):
    out = subprocess.run(['git', 'ls-files', '--cached', '--', '.'], cwd=folder, capture_output=True, text=True, check=True).stdout.split('\n')
    return {f for f in out if f and not f.startswith('ios/') and not f.endswith('.md') and f != '.gitignore'}


def flat(d, at=''):
    out = {}
    for k, v in d.items():
        out.update(flat(v, at + k + '.') if isinstance(v, dict) else {at + k: v})
    return out


def app_texts(to):
    """The iOS app's texts are in the same files ("ios" and "races" in locales/prototype/) and are also written there: none may be lost."""
    lost = []
    for name in ('locales/prototype/en.json', 'locales/prototype/pt.json'):
        here, there = ({k: v for k, v in flat(json.load(open(os.path.join(d, name), encoding='utf-8'))).items() if k.split('.')[0] in ('ios', 'races')} for d in (APP, to))
        lost += ['%s  %s = %s' % (name, k, v) for k, v in sorted(there.items()) if here.get(k) != v]
    return lost


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    to = os.path.abspath(sys.argv[1])
    art = os.path.join(to, 'artifact.html')
    if not (os.path.isdir(os.path.join(to, 'ios')) and os.path.isfile(os.path.join(to, 'DEVELOPER-NOTES.md')) and os.path.isfile(art)):
        sys.exit("STOP: this folder is not the developer's repository.")
    with open(art, encoding='utf-8') as f:
        if not f.read(200).startswith('<title>CD Coach (Web App)</title>'):
            sys.exit('STOP: this folder is not CD Coach (Web App).')
    ours = {f for f in files(APP) if os.path.isfile(os.path.join(APP, f))}
    sys.path.insert(0, APP)
    sys.dont_write_bytecode = True
    from pages import PAGES  # the separate pages: made there, not copied
    new = [f for f in sorted(ours) if not os.path.isfile(os.path.join(to, f))]
    old = [f for f in sorted(files(to) - ours - set(PAGES)) if os.path.isfile(os.path.join(to, f))]
    changed = [f for f in sorted(ours - set(new)) if not filecmp.cmp(os.path.join(APP, f), os.path.join(to, f), shallow=False)]
    for word, names in (('new', new), ('changed', changed), ('removed', old)):
        for f in names:
            print('%-8s %s' % (word, f))
    print('%d new, %d changed, %d removed' % (len(new), len(changed), len(old)))
    lost = app_texts(to)
    if lost:
        print('\n'.join(lost))
        sys.exit("STOP: these texts of the iOS app are only there, or are different here. Put them in web-app/ first (or, if web-app/ is right, there).")
    if '--write' not in sys.argv:
        print('checked only, nothing written')
        return
    for f in new + changed:
        os.makedirs(os.path.dirname(os.path.join(to, f)), exist_ok=True)
        shutil.copyfile(os.path.join(APP, f), os.path.join(to, f))
    for f in old:
        os.remove(os.path.join(to, f))
    subprocess.run([sys.executable, '-B', '-c', 'import pages, locales; pages.pages(); locales.write_md()'], cwd=to, check=True)
    print('written, not committed')


main()
