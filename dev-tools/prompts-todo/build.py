#!/usr/bin/env python3
"""Builds the one-page "Prompts To Do" art prompt list (publish the output with the Artifact tool, keep the same page).

Run from the repo root:  python3 dev-tools/prompts-todo/build.py OUT.html
- template.html holds the first groups (animals, everyday objects, bugs) with their exact prompts.
- Every batch listed in EXTRA_GROUPS below adds a group, with prompts built from its "art" lines.
- A card is dropped as soon as items/<id>.webp exists, empty groups disappear, counts and the jump bar are rebuilt.
- To add a new batch of objects: add one line to EXTRA_GROUPS.
"""
import html, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
EXTRA_GROUPS = [
    ('More objects', 'art-source/object-batch6-2026-12-10/batch6.json'),
    ('Newest objects', 'art-source/object-batch7-2026-12-10/batch7.json'),
]
TAIL = (" Cute cartoon sticker style to match a set of children's game objects: thick dark outline, soft glossy shading, bright clean colors, "
        "friendly and simple. One single subject, centered and fully in frame, no text or letters, no ground shadow, no extra objects. "
        "Make the background transparent if you can. If transparency doesn't work, use a flat solid magenta (#FF00FF) background instead.")

def card(o):
    art = o['art'][0].upper() + o['art'][1:] + '.'
    prompt = 'Create a picture (generate an image): ' + art + TAIL
    name = o['name'][0].upper() + o['name'][1:] if not o['name'].startswith('USB') else o['name']
    return (f'<article class="card"><div class="head"><h3>{html.escape(name)}</h3><span class="size">{o["mm"]} mm · {o["dimension"]}</span></div>'
            f'<p class="prompt" id="p-{o["id"]}">{html.escape(prompt)}</p><div class="row"><code>items/{o["id"]}.webp</code>'
            f'<button type="button" data-t="p-{o["id"]}">Copy prompt</button></div></article>')

def card_id(c):
    return re.search(r'id="p-([^"]+)"', c).group(1)

def main(out):
    t = open(os.path.join(HERE, 'template.html'), encoding='utf8').read()
    head = t[:t.index('<main>')]
    tail = t[t.index('</main>'):]
    groups = []
    for m in re.finditer(r'<section id="g\d+"><h2>(.*?) <span class="count">\d+</span></h2>(.*?)</section>', t, re.S):
        groups.append((m.group(1), re.findall(r'<article class="card">.*?</article>', m.group(2), re.S)))
    for name, path in EXTRA_GROUPS:
        data = json.load(open(os.path.join(ROOT, path), encoding='utf8'))
        groups.append((name, [card(o) for o in data['objects']]))
    kept = []
    for name, cards in groups:
        todo = [c for c in cards if not os.path.exists(os.path.join(ROOT, 'items', card_id(c) + '.webp'))]
        if todo: kept.append((name, todo))
    total = sum(len(c) for _, c in kept)
    if not total:
        print('Nothing left to do: every picture exists.'); return 1
    nav = ''.join(f'<a href="#g{i}">{html.escape(n)} <span>{len(c)}</span></a>' for i, (n, c) in enumerate(kept))
    secs = ''.join(f'<section id="g{i}"><h2>{html.escape(n)} <span class="count">{len(c)}</span></h2>{"".join(c)}</section>' for i, (n, c) in enumerate(kept))
    body = ('<main>\n<header style="display:grid;gap:6px"><h1>Prompts To Do</h1>\n'
            f'<p class="lead">{total} prompts still waiting for pictures, in one place. Tap Copy prompt, paste it into the image maker, then save the result as the file name shown. Finished sets (the icon, Hurry the rabbit and the flair balls) are left out.</p></header>\n'
            f'<nav aria-label="Jump to a group">{nav}</nav>\n{secs}\n')
    open(out, 'w', encoding='utf8').write(head + body + tail)
    print(f'{total} prompts in {len(kept)} groups:', ', '.join(f'{n} {len(c)}' for n, c in kept))
    return 0

if __name__ == '__main__':
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else 'prompts-to-do.html'))
