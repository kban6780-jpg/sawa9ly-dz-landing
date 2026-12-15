#!/usr/bin/env python3
"""Organize landing page: category sections + final price only.

Karim 2026-12-15: customer pages show the final price only — no
commission text (no «قبل/بعد العمولة», no «شامل العمولة»). The internal
markup amount still applies when converting a legacy row:
- light product  -> final = base +500 DZD
- big product    -> final = base +1000 DZD
Rows already in final-price-only form are left at the same price, so
rerunning this script never changes prices.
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
    r'<article data-store="(sawa9ly|lacasa)" class="card" data-name="([^"]*)"'
    r'(?: data-cat="[^"]*" data-size="(?:light|big)")?>')
# Drop headings from a previous run so rerunning does not duplicate them.
html = re.sub(r'[ \t]*<h3 class="cat-heading" data-cat="[^"]*">[^<]*</h3>\n', '', html)
# Legacy row (base + markup shown to the customer) OR the current
# final-price-only row this script emits. Group 1 = legacy base price,
# group 2 = already-final price (kept unchanged on rerun).
price_re = re.compile(
    r'<div class="commission-row"><span>قبل العمولة: <strong>([0-9 ]+) دج</strong></span>'
    r'<span>بعد العمولة \(\+[0-9]+\): <strong>[0-9 ]+ دج</strong></span></div>'
    r'|<div class="price-row"><span>السعر النهائي: <strong>([0-9 ]+) دج</strong></span></div>')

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

# Rewrite price rows to final price only (no commission text).
# First map each card to its size, in document order.
card_sizes = re.findall(r'data-size="(light|big)"', html)
price_matches = list(price_re.finditer(html))
assert len(card_sizes) == len(price_matches) == n_cards, (len(card_sizes), len(price_matches), n_cards)

def price_repl(m, size):
    if m.group(2) is not None:
        final = int(m.group(2).replace(' ', ''))  # already final: unchanged
    else:
        base = int(m.group(1).replace(' ', ''))
        final = base + (500 if size == 'light' else 1000)
    return ('<div class="price-row"><span>السعر النهائي: <strong>%s دج</strong></span></div>'
            % fmt(final))

new_html = []
last = 0
for m, size in zip(price_matches, card_sizes):
    new_html.append(html[last:m.start()])
    new_html.append(price_repl(m, size))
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
