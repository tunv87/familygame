"""
Builds src/games/noitu/words.json for the Nối từ game.

Inputs (downloaded by hand, not committed):
  1. Wiktionary Vietnamese entries extracted by kaikki.org (CC BY-SA 4.0 / GFDL):
     https://kaikki.org/dictionary/Vietnamese/kaikki.org-dictionary-Vietnamese.jsonl
  2. Syllable frequencies from OpenSubtitles, hermitdave/FrequencyWords (CC BY-SA 4.0),
     used only to rank how common a word is: content/2018/vi/vi_50k.txt

  3. (optional) Vietnamese Wiktionary entries extracted by kaikki.org (CC BY-SA 4.0 / GFDL):
     https://kaikki.org/viwiktionary/Tiếng Việt/kaikki.org-dictionary-TiếngViệt.jsonl
     Adds words the English Wiktionary lacks, with Vietnamese meanings (tier 3: accepted from
     players, used only by the hard computer).

  4. (optional) a folder with Hồ Ngọc Đức's word lists Viet11K.txt and Viet74K.txt
     (https://github.com/duyet/vietnamese-wordlist, GPL). Used ONLY as a check, nothing from them
     is copied into words.json:
       - a Vietnamese Wiktionary word whose part of speech Wiktionary left blank is kept only
         when this second, independent dictionary also lists it;
       - an English-Wiktionary word that the syllable ranking calls rare (tier 3) but that is on
         the list of the ~11 000 most common words becomes tier 2, so the computer uses it.

Usage: python3 scripts/build-noitu-words.py kaikki-vi.jsonl vi_50k.txt [kaikki-viwiktionary.jsonl [hnd-folder]]

Output: {"w": [[word, gloss, tier, (1 if the gloss is Vietnamese)], ...]} where tier 0 = for children, 1 = very common,
2 = common, 3 = rare.
Two-syllable words only. Names, archaic/dialect-only words and anything unsuitable for children
(Wiktionary tags + a blocklist below) are left out.
"""
import json, re, sys, unicodedata

src, freq_path = sys.argv[1], sys.argv[2]
viwikt = sys.argv[3] if len(sys.argv) > 3 else None
hnd = sys.argv[4] if len(sys.argv) > 4 else None
OUT = 'src/games/noitu/words.json'

VI = re.compile(r'^[a-zàáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]+$')
BAD_TAGS = {'vulgar', 'offensive', 'derogatory', 'slur', 'pejorative', 'obscene', 'sexual', 'ethnic'}
BAD_POS = {'name', 'character', 'symbol', 'prefix', 'suffix', 'affix', 'romanization', 'abbrev',
           'phrase', 'proverb', 'idiom', 'contraction', 'intj', 'particle'}
OLD_TAGS = {'obsolete', 'archaic', 'dated', 'rare', 'dialectal'}
# Syllables that make a word unsuitable for a family game whatever the gloss says.
BAD_SYLLABLES = {'đụ', 'địt', 'lồn', 'cặc', 'buồi', 'đéo', 'đĩ', 'điếm', 'chịch', 'nứng', 'dái',
                 'đít', 'cứt', 'đái', 'ỉa', 'đù'}
BAD_WORDS = {'bỏ mẹ', 'chết mẹ', 'mẹ kiếp', 'đồ chó', 'thằng chó', 'con hoang', 'bố láo', 'láo toét',
             'mả mẹ', 'tổ cha', 'chó má', 'đồ ngu', 'ngu ngốc', 'khốn nạn', 'mất dạy', 'chó chết'}
BAD_GLOSS = re.compile(
    r'\b(sex\w*|prostitut\w*|whore\w*|brothel|penis|vagin\w*|vulva|genital\w*|testic\w*|scrot\w*|'
    r'anus|anal|feces|faeces|excrement|urin\w*|masturbat\w*|porn\w*|erotic\w*|orgasm|ejaculat\w*|'
    r'semen|sperm|condom|rape\w*|incest|adulter\w*|concubine|mistress|lewd|lust\w*|fornicat\w*|'
    r'pubic|breast\w*|nipple|bosom|suicid\w*|murder\w*|assassin\w*|corpse|execut\w*|behead\w*|'
    r'opium|heroin|cocaine|narcotic\w*|drug addict\w*|gambl\w*|bet|wager|casino|liquor|'
    r'drunk\w*|slut|bastard|bitch|fuck\w*|shit\w*|damn|insult\w*|curse\w*|swear\w*|torture\w*|'
    r'gynecolog\w*|menstru\w*|pregnan\w*|abortion|homosexual\w*|lesbian|gay|transgender|'
    r'eunuch|castrat\w*|slave\w*|racis\w*|nazi\w*|terror\w*|bomb\w*|gun\w*|weapon\w*)\b',
    re.I)

freq = {}
for i, line in enumerate(open(freq_path, encoding='utf-8')):
    s = line.split(' ')[0]
    freq.setdefault(unicodedata.normalize('NFC', s), i)


def tier(word):
    r = max(freq.get(s, 10**9) for s in word.split(' '))
    return 1 if r < 1500 else 2 if r < 5000 else 3


def canon(s):
    """The game's own spelling key (src/games/noitu/logic.ts normalize): hoà / hòa, lý / lí."""
    s = unicodedata.normalize('NFD', s.strip().lower())
    s = re.sub(r'o([\u0300\u0301\u0303\u0309\u0323])([ae])(?=\s|$)', r'o\2\1', s)
    s = re.sub(r'u([\u0300\u0301\u0303\u0309\u0323])y(?=\s|$)', r'uy\1', s)
    s = re.sub(r'(^|\s)([hklmst])y([\u0300\u0301\u0303\u0309\u0323]?)(?=\s|$)', r'\1\2i\3', s)
    return unicodedata.normalize('NFC', s)


def hnd_list(name):
    if not hnd:
        return set()
    return {canon(l) for l in open(f'{hnd}/{name}', encoding='utf-8') if len(l.split()) == 2}


HND_ALL, HND_COMMON = hnd_list('Viet74K.txt'), hnd_list('Viet11K.txt')


words = {}
for line in open(src, encoding='utf-8'):
    e = json.loads(line)
    w = unicodedata.normalize('NFC', e.get('word', '').strip())
    parts = w.split(' ')
    if len(parts) != 2 or not all(VI.match(p) for p in parts):
        continue
    if e.get('pos', '') in BAD_POS or set(parts) & BAD_SYLLABLES or w in BAD_WORDS:
        continue
    senses = e.get('senses', [])
    tags, glosses = set(), []
    for s in senses:
        tags |= set(s.get('tags', []))
        for c in s.get('categories', []) or []:
            name = (c.get('name', '') if isinstance(c, dict) else str(c)).lower()
            if any(b in name for b in ('vulgar', 'offensive', 'derogatory', 'sex', 'swear')):
                tags.add('vulgar')
        g = s.get('glosses') or []
        if g:
            glosses.append(g[0])
    if tags & BAD_TAGS or any(BAD_GLOSS.search(g) for g in glosses):
        continue
    if tags & OLD_TAGS and len(senses) <= 1:
        continue
    gloss = next((g for g in glosses if g), '')
    gloss = re.sub(r'\s*\([^)]*\)', '', gloss).strip().rstrip('.')
    if not gloss:
        continue
    variant = re.match(r'(alternative form|alternative spelling|short for|synonym) of ', gloss, re.I)
    if len(gloss) > 48:
        gloss = gloss[:46].rsplit(' ', 1)[0].rstrip(',;') + '…'
    # spelling variants are accepted from players but never offered by the computer
    t = 3 if variant else tier(w)
    if t == 3 and not variant and canon(w) in HND_COMMON and not tags & OLD_TAGS:
        t = 2
    if w not in words or t < words[w][1]:
        words[w] = (gloss, t)

# everyday words Wiktionary lacks (scripts/noitu-extra.py), always tier 1
sys.path.insert(0, 'scripts')
from importlib import import_module
for w, g in import_module('noitu-extra').EXTRA:
    if w not in words or words[w][1] > 1:
        words[w] = (words[w][0] if w in words else g, 1)

# words for children (scripts/noitu-kids.py): tier 0, used first by the easy computer,
# hints and opening words. Matched across both tone placements (hoà / hòa).


kids = import_module('noitu-kids')
by_canon = {}
for w in words:
    by_canon.setdefault(canon(w), []).append(w)
for w, g in kids.KIDS_NEW.items():
    if canon(w) not in by_canon and w not in kids.KIDS_DROP:
        words[w] = (g, 0)
        by_canon[canon(w)] = [w]
for w in kids.KIDS:
    for k in by_canon.get(canon(w), []):
        words[k] = (words[k][0], 0)

# Vietnamese Wiktionary: more words, Vietnamese meanings, strictly filtered
VI_OLD = re.compile(r'lỗi thời|từ cũ|\bcũ\b|\bcổ\b|cổ xưa|hiếm|ít dùng|không còn dùng|phương ngữ|'
                    r'thông tục|lóng|tục|lịch sử|văn chương|phật giáo|nam việt nam', re.I)
VI_BAD = re.compile(r'giao cấu|giao hợp|dâm|tình dục|sinh dục|mại dâm|gái điếm|đĩ|khiêu dâm|chửi|'
                    r'tục tĩu|ma tuý|ma túy|thuốc phiện|nghiện|tự tử|tự sát|giết|xác chết|tử thi|'
                    r'cờ bạc|đánh bạc|cá độ|rượu|say rượu|lõa lồ|khoả thân|khỏa thân|vú|hậu môn|'
                    r'phân người|nước tiểu|đái|ỉa|bom|súng|vũ khí|hiếp|ngoại tình|vợ lẽ|nàng hầu|'
                    r'thái giám|hoạn quan|nô lệ|kì thị|kỳ thị', re.I)
VI_ABBR = re.compile(r'\b(vchg|pht|đph|kng|thgt|trtr|ph\.ng|cv|nh|đg|tt|dt|đt|lóng)\b\s*[.,]', re.I)
VI_OLD_TAGS = OLD_TAGS | {'historical', 'colloquial', 'slang', 'Internet', 'uncommon',
                          'alt-of', 'form-of', 'no-gloss'}
vi_rows = 0
if viwikt:
    have = {}
    for w in words:
        have.setdefault(canon(w), []).append(w)
    POINTER = re.compile(r'(alternative|misspelling|nonstandard|obsolete|archaic) (form|spelling|letter)', re.I)

    def pointer(k):
        return words[k][1] == 3 and POINTER.match(words[k][0])

    def taken(w):
        """A spelling of it is already in with a real meaning (not just "alternative spelling of")."""
        return any(not pointer(k) for k in have.get(canon(w), []))

    for line in open(viwikt, encoding='utf-8'):
        e = json.loads(line)
        w = unicodedata.normalize('NFC', e.get('word', '').strip()).lower()
        parts = w.split(' ')
        if len(parts) != 2 or not all(VI.match(p) for p in parts) or taken(w):
            continue
        if e.get('pos', '') in BAD_POS or set(parts) & BAD_SYLLABLES or w in BAD_WORDS:
            continue
        if e.get('pos', '') == 'unknown' and canon(w) not in HND_ALL:
            continue
        senses = [x for x in e.get('senses', []) if x.get('glosses')]
        if not senses:
            continue
        tags = set()
        for x in senses:
            tags |= set(x.get('tags', []) or [])
        glosses = [x['glosses'][0] for x in senses]
        if tags & (BAD_TAGS | VI_OLD_TAGS) or any(VI_BAD.search(g) for g in glosses):
            continue
        g = glosses[0]
        marker = re.match(r'^\(([^)]*)\)\s*', g)
        if marker and (VI_OLD.search(marker.group(1)) or 'xem từ nguyên' in marker.group(1)):
            continue
        # words without a part of speech (confirmed by Hồ Ngọc Đức's list) are checked harder:
        # "(cũ)", "(thgt)" anywhere, or old dictionary abbreviations left in the text ("Pht. , vchg")
        if e.get('pos', '') == 'unknown' and (
                any(VI_OLD.search(m) for m in re.findall(r'\(([^)]*)\)', g)) or VI_ABBR.search(g)):
            continue
        g = re.sub(r'^\([^)]*\)\s*', '', g).strip().lstrip('.,;: ').rstrip('.')
        g = g[:1].upper() + g[1:]
        if len(g) < 3 or g.lower().startswith(('như ', 'xem ', 'x. ')):
            continue
        if len(g) > 48:
            g = g[:46].rsplit(' ', 1)[0].rstrip(',;') + '…'
        for k in have.get(canon(w), []):  # replaces "alternative spelling of …" with a real meaning
            del words[k]
        words[w] = (g, 3, 1)
        have[canon(w)] = [w]
        vi_rows += 1
    print('vi.wiktionary words added:', vi_rows, file=sys.stderr)

out = sorted(([w, *v] for w, v in words.items()), key=lambda x: x[0])
json.dump({'w': out}, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
# clean up English meanings (pointers to other words, rare first senses)
import subprocess
subprocess.run([sys.executable, 'scripts/noitu-fix-glosses.py'], check=True)
from collections import Counter
print(len(out), Counter(r[2] for r in out), file=sys.stderr)
