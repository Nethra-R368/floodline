"""Turns every made-up phone number into one that nobody can have.

A made-up number that looks real may still belong to somebody, and this project is about calling the numbers in messages. So:
- mobile numbers (6, 7, 8 or 9 in front) start with 50 instead: no Indian mobile number starts with 5;
- landlines become 044 0...: no Chennai number starts with 0.
All other digits, the +91 / 91 / 0 in front and the gaps stay, so the same number still becomes the same number and repeats are
still found. The last step of 2_build_stream.py and 3_build_labelled_60.py. On 29 December 2026 it was also run once over Gemini's
recorded answers (js/core/realstream_ai.js, js/core/measured.js): every result on the Real flood test and Results pages stayed the same.

    python scripts/safe_numbers.py js/core/realstream_ai.js js/core/measured.js
"""
import re, sys

MOBILE = re.compile(r'(?<!\d)((?:\+?91[\s-]?|0)?)[6-9]\d(\d{3}[\s-]?\d{5})(?!\d)')
LANDLINE = re.compile(r'(?<!\d)((?:\+?91[ -]?|0)?)(?!50|440)[1-5]\d{2}(\d{7})(?!\d)')   # 0423 1234567 without a gap
WITH_GAP = re.compile(r'(?<![\d+-])0\d{2,3}([ -])\d(\d{7})(?!\d)')                      # 046-41234567
LAST_EIGHT = re.compile(r'(?<!\d)(?<!\d\.)(?<!50-)[1-9](\d{7})(?!\d)')                  # 41234567 alone, in a list of landlines
UNUSUAL = [(re.compile(r'(?<!\d)(\+?91 )[6-9]\d-(\d{8})(?!\d)'), r'\g<1>50-\g<2>'),     # +91 85-12345678
           (re.compile(r'(?<!\d)(080)[6-9]\d(\d{8})(?!\d)'), r'\g<1>50\g<2>'),            # an area code and a mobile number in one
           (re.compile(r'(?<!\d)1[6-9]\d(\d{8})(?!\d)'), r'150\g<1>'),                    # eleven digits, starting with 1
           (re.compile(r'(?<!\d)(\+?91 )[1-5]\d-(\d)(\d)-(\d{6})(?!\d)'), r'\g<1>44-0\g<3>-\g<4>')]


def safe(text, landlines=True):
    for pattern, new in UNUSUAL: text = pattern.sub(new, text)
    text = MOBILE.sub(r'\g<1>50\g<2>', text)
    if not landlines: return text
    text = LANDLINE.sub(r'\g<1>440\g<2>', text)
    text = WITH_GAP.sub(r'044\g<1>0\g<2>', text)
    return LAST_EIGHT.sub(r'0\g<1>', text)


if __name__ == '__main__':
    for path in sys.argv[1:]:
        with open(path, encoding='utf-8', newline='') as f: old = f.read()
        new = safe(old)
        with open(path, 'w', encoding='utf-8', newline='') as f: f.write(new)
        print(path, 'changed' if new != old else 'was already safe')
