#!/usr/bin/env python3
"""Builds, checks and sends the work. Everything in this repository is public.

python3 tools/send.py                                  only checks: says what would change, sends nothing
python3 tools/send.py "What changed"                   sends web-app/ and updates the preview page
python3 tools/send.py --save "What changed"            sends web-app/ and leaves the preview page as it is
python3 tools/send.py --options NAME "Which options"   makes options-NAME.html from options/NAME/ and leaves the preview page as it is
python3 tools/send.py --remove-options NAME            deletes that page and its folder
"""
import glob, hashlib, os, re, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.path.join(ROOT, 'web-app')
REPO = 'cd-coach-web-app-preview'
SITE = 'https://augustolopes-cd.github.io/cd-coach-web-app-preview/'
SIGN = '\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>'
EXTRA = {'assets/img/passport-en.webp', 'assets/img/passport-pt.webp',  # their names are put together in the code
         'assets/medal-3d.js'}  # loaded only by Racing
HEAD = '''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
'''
# What may be here. Notes and lists for the developer are in the developer's repository
OURS = re.compile(r'^(index\.html|options-[a-z0-9-]+\.html|assets/.+|options/.+|web-app/.+|tools/.+|README\.md|CLAUDE\.md|package\.json|\.gitignore|\.nojekyll)$')
MD = {'README.md', 'CLAUDE.md', 'web-app/NEXT-VERSION.md'}
PRIVATE = [r'/Users/\w+', r'\(C[o]ncept\)', r'[\w.+-]+@gmail\.com', r'gh[pousr]_\w{20}', r'github_pat_\w+', r'PRIVATE [K]EY']
NAMES = {'1a67cddc45360c19', 'f70bd7cef621663b', 'dc278f01ad22e1d6'}  # names that can't be here, as fingerprints


def stop(why):
    sys.exit('STOP: ' + why)


def git(*args, ok=False):
    r = subprocess.run(['git', *args], cwd=ROOT, capture_output=True, text=True, env={**os.environ, 'GIT_TERMINAL_PROMPT': '0'})
    if r.returncode and not ok:
        stop('git %s: %s' % (args[0], re.sub(r'//[^@/\s]*@', '//', r.stderr.strip())))
    return r.stdout.strip() if not ok else r.returncode == 0


def read(*p):
    with open(os.path.join(ROOT, *p), encoding='utf-8') as f:
        return f.read()


def write(name, text):
    with open(os.path.join(ROOT, name), 'w', encoding='utf-8') as f:
        f.write(text)


def app():
    """The Web App, just built."""
    pages = lambda: [open(p, 'rb').read() for p in sorted(glob.glob(os.path.join(APP, '*.html')))]
    for _ in range(3):  # the styles are read from the separate pages, which the build makes last: a new class needs a second one
        was = pages()
        r = subprocess.run([sys.executable, 'build.py', '--no-download'], cwd=APP, capture_output=True, text=True)
        if r.returncode:
            stop('the build failed:\n' + (r.stdout + r.stderr)[-1500:])
        if pages() == was:
            break
    page = read('web-app', 'artifact.html')
    if not page.startswith('<title>CD Coach (Web App)</title>'):
        stop('web-app/artifact.html is not CD Coach (Web App).')
    return page.rstrip('\n')


def options(name, page):
    here = os.path.join('options', name)
    for f in ('options.css', 'options.js'):
        if not os.path.isfile(os.path.join(ROOT, here, f)):
            stop('%s/%s is missing.' % (here, f))
    page = page.replace('<title>CD Coach (Web App)</title>', '<title>Options: %s</title>' % name, 1)
    js = read(here, 'options.js') + '\n' + read('tools', 'options-bar.js')
    write('options-%s.html' % name, HEAD + page + '\n<style>\n%s\n</style>\n<script>\nwindow.CD_OPTIONS_NAME = "%s";\n%s\n</script>\n</html>\n'
          % (read(here, 'options.css').replace('</style', '<\\/style'), name, js.replace('</script', '<\\/script')))


def images():
    """assets/ has what the preview page and the options pages show, and nothing else."""
    want = set(EXTRA)
    for f in ['index.html'] + [os.path.basename(p) for p in glob.glob(os.path.join(ROOT, 'options-*.html'))]:
        want |= set(re.findall(r'(?<![\w/-])assets/[\w/.-]+\.(?:png|jpg|svg|webp|pdf|woff2)', read(f)))
    for name in sorted(want):
        src, out = os.path.join(APP, name), os.path.join(ROOT, name)
        if os.path.isfile(src):
            os.makedirs(os.path.dirname(out), exist_ok=True)
            shutil.copyfile(src, out)
        elif not os.path.isfile(out):
            stop('an image is missing: ' + name)
    for folder, _, files in os.walk(os.path.join(ROOT, 'assets')):
        for f in files:
            p = os.path.join(folder, f)
            if os.path.relpath(p, ROOT) not in want:
                os.remove(p)


def check():
    git('add', '-A')
    for f in filter(None, git('ls-files').split('\n')):
        if not OURS.match(f) or (f.endswith('.md') and f not in MD):
            stop('this file does not belong here: ' + f)
        try:
            text = read(f)
        except UnicodeDecodeError:
            continue
        for p in PRIVATE:
            if re.search(p, text):
                stop('%s has something that must not be public: %s' % (f, p))
        if NAMES & {hashlib.sha256(w.lower().encode()).hexdigest()[:16] for w in set(re.findall(r'[A-Za-z]+|[0-9a-f]{8}', text))}:
            stop(f + ' has a name that must not be public.')


def main():
    args = sys.argv[1:]
    mode = args.pop(0) if args and args[0].startswith('--') else ''
    if mode not in ('', '--save', '--options', '--remove-options'):
        stop('unknown option %s. See the top of tools/send.py.' % mode)
    name = args.pop(0) if mode in ('--options', '--remove-options') and args else ''
    if mode in ('--options', '--remove-options') and not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', name):
        stop('the options need a name in small letters, as lab-top.')
    message = args[0].strip() if args else ('Remove the options page ' + name if mode == '--remove-options' else '')
    if mode and not message:
        stop('say what changed.')
    if not re.search(r'[/:]%s(\.git)?/?$' % REPO, git('remote', 'get-url', 'origin')):
        stop('this is not the preview repository.')
    git('fetch', '-q', 'origin', 'main')
    if not git('merge-base', '--is-ancestor', 'origin/main', 'HEAD', ok=True):
        stop('there is newer work on GitHub. Run: git pull --rebase --autostash origin main')

    page = app()
    if mode == '':
        write('index.html', HEAD + page + '\n</html>\n')
    elif mode == '--options':
        options(name, page)
    elif mode == '--remove-options':
        if not os.path.isfile(os.path.join(ROOT, 'options-%s.html' % name)):
            stop('there is no options-%s.html.' % name)
        os.remove(os.path.join(ROOT, 'options-%s.html' % name))
        shutil.rmtree(os.path.join(ROOT, 'options', name), ignore_errors=True)
    images()
    check()
    changed = git('diff', '--cached', '--name-status', 'HEAD')
    print(changed or 'nothing changed')
    if not message:
        print('checked only, nothing sent')
        return
    if changed:
        if not git('config', 'user.email', ok=True) or not git('config', 'user.email').endswith('noreply.github.com') and not git('config', 'user.email').endswith('noreply@anthropic.com'):
            stop('the commit would show an email: set git config user.email to a noreply address.')
        git('commit', '-q', '-m', message + SIGN)
    if git('rev-parse', 'HEAD') == git('rev-parse', 'origin/main'):
        print('nothing new to send')
        return
    git('push', '-q', 'origin', 'HEAD:main')
    print('sent %s. In a minute or two: %s%s' % (git('rev-parse', '--short', 'HEAD'), SITE, 'options-%s.html' % name if mode == '--options' else ''))


main()
