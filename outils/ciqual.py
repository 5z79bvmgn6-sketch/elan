"""Convertit la table officielle CIQUAL (xlsx, Anses) en data/ciqual.json.
Usage : python3 -I outils/ciqual.py table.xlsx data/ciqual.json
Valeurs : « - » (non publiée) -> null ; « traces » -> 0 ; « < x » -> x/2."""
import json, re, sys
import openpyxl

def val(v):
    s = str(v if v is not None else '').strip().replace(',', '.')
    if s in ('', '-'): return None
    if s.lower().startswith('trace'): return 0
    m = re.fullmatch(r'<\s*([\d.]+)', s)
    return round(float(m[1]) / 2, 2) if m else round(float(s), 2)

wb = openpyxl.load_workbook(sys.argv[1], read_only=True)
ws = max(wb.worksheets, key=lambda w: w.max_column or 0)
L = list(ws.iter_rows(values_only=True))
h = [re.sub(r'\s+', ' ', str(c or '')) for c in L[0]]
def col(*mots):
    r = [i for i, t in enumerate(h) if all(m.lower() in t.lower() for m in mots)]
    assert r, (mots, h[:30])
    return r[0]
C = dict(code=col('alim_code'), nom=col('alim_nom_fr'), kcal=col('1169', 'kcal'), jones=col('Jones', 'kcal'), p=col('Protéines', '6.25'), pj=col('Protéines', 'Jones'), g=col('Glucides'), l=col('Lipides'), f=col('Fibres alimentaires'))
print({k: h[i] for k, i in C.items()}, file=sys.stderr)
out = []
for r in L[1:]:
    if not r[C['code']]: continue
    v = {k: val(r[C[k]]) for k in ('kcal', 'jones', 'p', 'pj', 'g', 'l', 'f')}
    k = v['kcal'] if v['kcal'] is not None else v['jones']
    p = v['p'] if v['p'] is not None else v['pj']
    out.append([int(r[C['code']]), str(r[C['nom']]).strip(), k, p, v['g'], v['l'], v['f']])
json.dump({'version': 'CIQUAL 2025, Anses', 'aliments': out}, open(sys.argv[2], 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'aliments ;', sum(a[2] is None for a in out), 'sans énergie')
