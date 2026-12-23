"""Builds js/core/realset.js: 60 real #ChennaiFloods tweets (2 Dec 2015, CC0 dataset), anonymised and hand-labelled."""
import json, re, hashlib, sys
# folder with the raw posts, file to write, and the table of real names (kept out of this repository: it would undo the anonymising)
D, OUT = sys.argv[1], sys.argv[2]
S = json.load(open(f'{D}/sample60.json', encoding='utf-8'))

# Person names, @handles and door numbers are replaced by hand (real -> made up); localities, streets and buildings are kept.
PRIVATE = json.load(open(sys.argv[3], encoding='utf-8'))
NAMES, DOORS = PRIVATE['names'], {int(n): v for n, v in PRIVATE['doors'].items()}

def fake(digits):
    """Same real number -> same made-up number (keeps repeats detectable); keeps the first two digits and the length."""
    h = hashlib.sha256(('floodline-real-' + digits).encode()).hexdigest()
    body = ''.join(str(int(c, 16) % 10) for c in h)[: len(digits) - 2]
    return digits[:2] + body

def anon_text(t, n):
    t = re.sub(r'@\w+', '@user', t)
    t = re.sub(r'https?://\S+', 'https://t.co/link', t)
    for a, b in NAMES: t = t.replace(a, b)
    for a, b in DOORS.get(n, []): t = t.replace(a, b)
    # Phone-like digit runs (optionally split by one space or prefixed with +91 / 0): anonymise every digit, keep the layout.
    def rep(m):
        raw = m.group(0); d = re.sub(r'\D', '', raw)
        if len(d) < 10: return raw
        f = fake(d); it = iter(f)
        return ''.join(next(it) if ch.isdigit() else ch for ch in raw)
    return re.sub(r'(?<!\d)(?:\+91|91|0)?[ -]?\d{5} ?\d{5}(?!\d)', rep, t)

# Hand labels: (kind, areaId or None, [made-up mobiles, as published], people or None, [vulnerable], water or None, household or None)
# areaId None = the place is not one of FloodLine's 28 localities (area is then not scored). Landlines are not counted as phones.
R, O, N = 'request', 'offer', 'noise'
L = {
 0: (R, None, ['9906123814'], None, [], None, 'h0'),
 1: (R, 'velachery', ['6295617301'], 1, ['elderly', 'disabled'], None, 'h1'),
 2: (O, 'velachery', ['9311932122'], None, [], None, None),
 3: (R, None, ['9124338233'], 600, [], None, 'h3'),
 4: (R, None, ['9442445201'], 2, [], None, 'h4'),
 5: (R, 'madipakkam', ['9534214071'], None, ['infant', 'medical'], None, 'h5'),
 6: (O, 'velachery', ['9311932122'], None, [], None, None),
 7: (R, 'pallikaranai', ['9704821840'], None, [], None, 'h7'),
 8: (R, 'velachery', ['9911445431'], 1, ['pregnant'], None, 'h8'),
 9: (R, None, ['9857347000', '9987523243'], 2, [], None, 'h9'),
 10: (R, None, ['9857242361'], 40, [], 'roof', 'h10'),
 11: (R, 'ekkatuthangal', ['9893683349'], 1, [], None, 'h11'),
 12: (R, 'ramapuram', ['9762150343'], 1, ['pregnant'], None, 'h12'),
 13: (R, None, ['9969721318'], 2, ['infant'], 'roof', 'h13'),
 14: (R, None, ['9743934203', '9834923292'], None, [], None, 'h14'),
 15: (R, 'velachery', ['9515589117'], None, [], None, 'h15'),
 16: (R, None, ['9093019245'], None, [], None, 'h16'),
 17: (R, 'ekkatuthangal', ['9916645034'], None, [], None, 'h17'),
 18: (R, 'ekkatuthangal', ['9916645034'], None, [], None, 'h17'),
 19: (O, None, ['9775544010'], None, [], None, None),
 20: (R, 'ekkatuthangal', ['9453144582'], 1, ['pregnant'], None, 'h20'),
 21: (R, None, ['9450520435'], None, [], None, 'h21'),
 22: (R, None, ['9349591410'], None, [], 'roof', 'h22'),
 23: (R, None, ['9848031380'], None, [], None, 'h23'),
 24: (O, None, ['8232004193', '9822112767', '8727021390'], None, [], None, None),
 25: (R, 'tambaram', ['9983175741'], None, [], None, 'h25'),
 26: (R, 'tambaram', ['9983175741'], None, [], None, 'h25'),
 27: (R, 'tambaram', ['9983175741'], None, [], None, 'h25'),
 28: (O, None, [], None, [], None, None),
 29: (O, None, ['9763605153', '9480043752'], None, [], None, None),
 30: (O, None, ['9480043752'], None, [], None, None),
 31: (R, None, ['9730234835'], None, [], None, 'h31'),
 32: (O, None, [], None, [], None, None),
 33: (O, None, ['8540638513'], None, [], None, None),
 34: (O, None, ['8540638513'], None, [], None, None),
 35: (R, None, ['8447614932'], 1, [], None, 'h35'),
 36: (O, None, ['9446411623', '9407114334'], None, [], None, None),
 37: (R, None, ['8048542745'], 3, [], None, 'h37'),
 38: (O, 'thoraipakkam', ['9681311482'], None, [], None, None),
 39: (R, None, ['9408536827'], None, [], None, 'h39'),
 40: (O, None, ['8540638513', '9413467354', '9409202761', '9415261524'], None, [], None, None),
 41: (R, 'ekkatuthangal', ['9465813615'], None, [], None, 'h41'),
 42: (R, None, ['9895782419'], None, [], None, 'h42'),
 43: (O, None, ['8540638513', '9413467354', '9409202761', '9415261524'], None, [], None, None),
 44: (O, None, ['7732184900', '9533353104'], None, [], None, None),
 45: (R, 'thoraipakkam', ['9437531514'], None, ['infant'], None, 'h45'),
 46: (R, 'thoraipakkam', ['9874944548'], 20, [], None, 'h46'),
 47: (R, None, ['9260248923'], 70, [], None, 'h47'),
 48: (R, None, ['9440400724'], 20, ['disabled'], None, 'h48'),
 49: (R, None, ['9450520435', '9431521321'], None, [], None, 'h21'),
 50: (O, None, ['7740079192'], None, [], None, None),
 51: (R, None, ['9311354296'], None, [], None, 'h51'),
 52: (R, 'ramapuram', ['9648136482'], 2, [], 'roof', 'h52'),
 53: (R, None, ['9731222633', '9784531324', '9762150343'], 4, [], None, 'h12'),
 54: (R, 'thoraipakkam', ['9990510055'], 1, [], None, 'h54'),
 55: (R, 'thoraipakkam', ['9880341070'], 1, [], None, 'h55'),
 56: (O, None, ['9874124017', '9861135041'], None, [], None, None),
 57: (R, None, ['9847449033'], 40, [], None, 'h57'),
 58: (O, 'ramapuram', ['9959938095'], None, [], None, None),
 59: (R, None, ['9814201103', '9912481106'], None, [], None, 'h59'),
}
assert len(L) == 60
items = []
for s in S:
    n = s['n']; kind, area, phones, people, vul, water, hh = L[n]
    text = anon_text(s['text'], n)
    for p in phones: assert p in re.sub(r'\D', '', text), (n, p, text)
    items.append({'text': text, 'kind': kind, 'areaId': area, 'phones': phones, 'people': people, 'vulnerable': vul, 'water': water, 'household': hh, 'at': s['at']})
left = [x['text'] for x in items if re.search(PRIVATE['must_be_gone'], x['text'])]
assert not left, left

js = ['// 60 REAL rescue-related tweets from the 2015 Chennai floods (#ChennaiFloods, 2-3 December 2015), from the CC0 dataset',
      '// github.com/OpenLinkedSocialData/ChennaiFloods_tw. Picked at random (seed 2015) from the 593 tweets that mention being stuck,',
      '// rescue, water level or a vulnerable person AND contain a phone number; offers and helpline lists were left in, because real',
      '// feeds are full of them. Person names, @handles, door numbers and every phone number were replaced with made-up ones (the same',
      '// real number always maps to the same made-up number, so reposts stay detectable). Localities, streets and buildings are as written.',
      '// Hand-labelled AFTER the rules, prompt and gazetteer were written; nothing was tuned on this set.',
      '// areaId null = the place is not one of FloodLine\'s 28 localities (area not scored). Only mobile numbers count as phones.',
      '// household: messages with the same label are about the same people (used to score grouping of repeats).',
      'export const REAL_SET = ' + json.dumps(items, ensure_ascii=False, indent=1) + ';', '']
open(OUT, 'w', encoding='utf-8').write('\n'.join(js))
print('wrote', len(items), 'requests', sum(x['kind'] == R for x in items), 'in-gazetteer areas', sum(bool(x['areaId']) for x in items))
