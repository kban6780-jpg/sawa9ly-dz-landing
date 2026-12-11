#!/usr/bin/env python3
"""Organize landing page: category sections + per-product light/big commission.

- light product  -> commission +500 DZD
- big product    -> commission +1000 DZD
- adds data-cat / data-size on each card
- inserts full-width category headings inside the grid
- hides headings in JS when filter/search leaves a category empty
"""
import re
import sys

PATH = '/home/user/workspace/sawa9ly-dz-landing/index.html'

HEADINGS = {
    'sawa': '✨ مختارات Sawa9ly',
    'coffee': '☕ أجهزة القهوة',
    'vacuum': '🧹 المكنسات والتنظيف الكهربائي',
    'fryer': '🍟 القلايات',
    'blend': '🥤 الخلاطات والعصارات',
    'cook': '🍳 الأواني والطهي',
    'iron': '👔 الكي والعناية',
    'manual': '🧽 تنظيف يدوي',
    'tools': '🔧 أدوات وإكسسوارات منزلية',
}

BIG_KEYS = [
    'machine à café', 'machine a café', 'nespresso', 'l&#x27;or', 'l’or',
    'cafetière', 'cafetiere', 'aspirateur', 'nettoyeur', 'pétrin', 'petrin',
    'friteuse', 'airfryer', 'cocotte', 'kaisa villa', 'extracteur',
    'robot de cuisine', 'défroisseur', 'defroisseur', 'plaque double',
]

LIGHT_ACCESSORIES = ['filtre hepa', 'filtre aspirateur', 'sacs a poussi', 'mini brosse']


def classify(name, store):
    n = name.lower()
    if store == 'sawa9ly':
        return 'sawa', 'light'
    # accessories first -> always LIGHT + tools
    if any(x in n for x in LIGHT_ACCESSORIES):
        return 'tools', 'light'
    if any(x in n for x in ['machine à café', 'machine a café', 'nespresso',
                            'l&#x27;or', 'l’or', 'cafetière', 'cafetiere']):
        cat = 'coffee'
    elif 'aspirateur' in n or 'nettoyeur' in n:
        cat = 'vacuum'
    elif 'friteuse' in n or 'airfryer' in n:
        cat = 'fryer'
    elif any(x in n for x in ['blender', 'bras mixeur', 'mixeur plongeant',
                              'presse', 'extracteur']):
        cat = 'blend'
    elif any(x in n for x in ['panineuse', 'planche a grille', 'cocotte',
                              'kaisa villa', 'plaque', 'robot de cuisine',
                              'pétrin', 'petrin', 'déshydrateur', 'deshydrateur']):
        cat = 'cook'
    elif any(x in n for x in ['défroisseur', 'defroisseur', 'lisseur', 'bain de massage']):
        cat = 'iron'
    elif 'balai' in n:
        cat = 'manual'
    else:
        cat = 'tools'
    size = 'big' if any(x in n for x in BIG_KEYS) else 'light'
    return cat, size


def fmt(n):
    return '{:,}'.format(n).replace(',', ' ')


with open(PATH, 'r', encoding='utf-8') as fh:
    html = fh.read()

card_re = re.compile(
    r'<article data-store="(sawa9ly|lacasa)" class="card" data-name="([^"]*)">')
commission_re = re.compile(
    r'<div class="commission-row"><span>قبل العمولة: <strong>([0-9 ]+) دج</strong></span>'
    r'<span>بعد العمولة \(\+500\): <strong>[0-9 ]+ دج</strong></span></div>')

counts = {'big': 0, 'light': 0}
cat_counts = {}
seen_cats = set()
out = []
last = 0
n_cards = 0

for m in card_re.finditer(html):
    store, name = m.group(1), m.group(2)
    cat, size = classify(name, store)
    counts[size] += 1
    cat_counts[cat] = cat_counts.get(cat, 0) + 1
    n_cards += 1
    out.append(html[last:m.start()])
    if cat not in seen_cats:
        seen_cats.add(cat)
        out.append('      <h3 class="cat-heading" data-cat="%s">%s</h3>\n' % (cat, HEADINGS[cat]))
    out.append('<article data-store="%s" class="card" data-name="%s" data-cat="%s" data-size="%s">'
               % (store, name, cat, size))
    last = m.end()

out.append(html[last:])
html = ''.join(out)

# Update commission rows per product size
# First map each card to its new commission value, in document order.
card_sizes = re.findall(r'data-size="(light|big)"', html)
comm_matches = list(commission_re.finditer(html))
assert len(card_sizes) == len(comm_matches) == n_cards, (len(card_sizes), len(comm_matches), n_cards)

def comm_repl(m, size):
    before = int(m.group(1).replace(' ', ''))
    extra = 500 if size == 'light' else 1000
    after = before + extra
    return ('<div class="commission-row"><span>قبل العمولة: <strong>%s دج</strong></span>'
            '<span>بعد العمولة (+%d): <strong>%s دج</strong></span></div>'
            % (fmt(before), extra, fmt(after)))

new_html = []
last = 0
for m, size in zip(comm_matches, card_sizes):
    new_html.append(html[last:m.start()])
    new_html.append(comm_repl(m, size))
    last = m.end()
new_html.append(html[last:])
html = ''.join(new_html)

# cache-bust
html = html.replace('style.css?v=10', 'style.css?v=11')
html = html.replace('app.js?v=12', 'app.js?v=13')

with open(PATH, 'w', encoding='utf-8') as fh:
    fh.write(html)

print('cards:', n_cards)
print('counts:', counts)
print('cats:', cat_counts)
print('sections order:', [c for c in ['sawa', 'coffee', 'vacuum', 'fryer', 'blend', 'cook', 'iron', 'manual', 'tools'] if c in cat_counts])
