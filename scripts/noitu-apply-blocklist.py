"""Removes every word listed in src/games/noitu/blocked.json from src/games/noitu/words.json.
Run after build-noitu-words.py (the build calls this too) and whenever the blocklist grows."""
import json
import pathlib

root = pathlib.Path(__file__).resolve().parent.parent / 'src/games/noitu'
cfg = json.loads((root / 'blocked.json').read_text(encoding='utf-8'))
blocked = set(cfg['words'])
glosses = cfg.get('glosses', {})
data = json.loads((root / 'words.json').read_text(encoding='utf-8'))
before = len(data['w'])
data['w'] = [r for r in data['w'] if r[0] not in blocked]
for r in data['w']:
    if r[0] in glosses:
        r[1] = glosses[r[0]]
(root / 'words.json').write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(f'removed {before - len(data["w"])} words, {len(data["w"])} left')
