# -*- coding: utf-8 -*-
"""Parse the fetched 朱雀·摇签 source payloads into review JSON files.

Outputs (under tools/):
  zhuque_qian_guanyin.json  - 观音灵签 1884 刻本 100 条
  zhuque_qian_guandi.json  - 关圣帝君灵签 清刊本 100 条
  zhuque_qian_tuan.json    - 周易 64 卦 彖传原文
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'tools' / 'zhuque_qian_source'


def clean(text):
    return html.unescape(re.sub(r'<[^>]+>', '', text)).strip()


def parse_guanyin():
    hant = json.loads((SRC / 'guanyin_1884_zh-hant.json').read_text('utf-8'))
    hans = json.loads((SRC / 'guanyin_1884_zh-hans.json').read_text('utf-8'))
    rows, problems = [], []
    for i in range(1, 101):
        a, b = hant[str(i)], hans[str(i)]
        def g(pattern, s):
            m = re.search(pattern, s, re.S)
            return clean(m.group(1)) if m else ''
        t_a = g(r'<header class="page-heading">.*?<h1>(.*?)</h1>', a)
        t_b = g(r'<header class="page-heading">.*?<h1>(.*?)</h1>', b)
        grade_a, grade_b = g(r'<p class="level">(.*?)</p>', a), g(r'<p class="level">(.*?)</p>', b)
        title_a = t_a.split('·', 1)[1].strip() if '·' in t_a else ''
        title_b = t_b.split('·', 1)[1].strip() if '·' in t_b else ''
        meaning = g(r'<section class="meaning prose".*?</h2>\s*<p>(.*?)</p>', b)
        poem_html = g(r'<p class="poem"[^>]*>(.*?)</p>', a.replace('<br>', '\n').replace('<br/>', '\n').replace('<br />', '\n'))
        poem_html = re.search(r'<p class="poem"[^>]*>(.*?)</p>', a, re.S).group(1)
        poem = [clean(x) for x in re.split(r'<br\s*/?>', poem_html) if clean(x)]
        original = g(r'<h3>[^<]*(?:签|籤)解</h3>\s*<p>(.*?)</p>', a)
        themes = {}
        for m in re.finditer(r'<details id="(\w+)"><summary>(.*?)</summary><div class="prose"><p>(.*?)</p>', b, re.S):
            themes[m.group(1)] = clean(m.group(3))
        srcm = re.search(r'底本第\s*(\d+)\s*[页頁]', a)
        page = int(srcm.group(1)) if srcm else None
        row = dict(no=i, title=title_b or title_a, grade=grade_b or grade_a, poem=poem,
                   original=original, meaning=meaning, themes=themes, page=page,
                   titleHant=title_a, gradeHant=grade_a, poemHant=poem)
        if not (title_b and grade_b and len(poem) == 4 and original and meaning and len(themes) == 5 and page):
            problems.append((i, {'title': title_b, 'grade': grade_b, 'poem': len(poem), 'original': bool(original),
                                 'meaning': bool(meaning), 'themes': list(themes), 'page': page, 'poemraw': poem_html[:200]}))
        rows.append(row)
    print('guanyin problems:', problems[:10], 'count', len(problems))
    print('guanyin grade set', sorted(set(r['grade'] for r in rows)))
    return rows


def _main_block(raw):
    """First paragraph block of a wikitext section (drops later 校记/详断 blocks)."""
    parts = [p.strip() for p in re.split(r'\n\s*\n', raw.strip()) if p.strip()]
    return parts[0] if parts else ''


def _norm(s):
    s = s.replace('\n', ' ')
    return re.sub(r'\s+', ' ', s).strip()


def strip_wiki(s):
    s = re.sub(r'-\{([^{}]*)\}-', lambda m: m.group(1).split('|')[-1], s)
    s = re.sub(r'\{\{\*\|([^{}]*)\}\}', r'（\1）', s)
    s = re.sub(r"'''?", '', s)
    s = re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', s)
    return s


def parse_guandi():
    data = json.loads((SRC / 'guandi_wikitext.json').read_text('utf-8'))['pages']
    rows, problems = [], []
    for i in range(1, 101):
        t = data[str(i)].replace('\r', '')
        hm = re.search(r'^==\s*(.*?)\s*==\s*$', t, re.M)
        hp = [x for x in re.split(r'\s+', hm.group(1).strip()) if x]
        grade = hp[-1]
        body = t[hm.end():]
        if i <= 10:
            sections = {m.group(1).strip(): m.group(2).strip()
                        for m in re.finditer(r'^===\s*(.*?)\s*===\s*\n(.*?)(?=^===|\Z)', t, re.M | re.S)}
            poem_html = re.search(r'<poem>\s*(.*?)\s*</poem>', t, re.S).group(1)
            poem = [x.strip() for x in poem_html.split('\n') if x.strip()]
            before = body[:body.find('<poem>')].strip()
            allu = [x.strip() for x in re.split(r'\n+', before) if x.strip()]
            sections = {k: (v if v.strip() != '(待錄入)' else '') for k, v in sections.items()}
            sections['占驗'] = sections.get('占驗', '')
        else:
            chunks = re.split(r"'''\s*([^'：:]+?)\s*[：:]?\s*'''", body)
            front = chunks[0]
            flines = [x.strip() for x in front.split('\n') if x.strip()]
            # poem lines: drop parenthetical glosses / proofreading marks first
            frags = []
            for ln in flines:
                bare = re.sub(r'[（(][^（）()]*[）)]', '', ln).strip()
                if '。' in bare and '■' not in bare and ':' not in bare and '：' not in bare and not bare.startswith('■'):
                    frags.extend([s.strip() for s in bare.split('。') if s.strip()])
            poem = frags
            allu = [ln for ln in flines if '。' not in ln and '(' not in ln and '（' not in ln and '■' not in ln]
            sections = {}
            for k in range(1, len(chunks), 2):
                raw = chunks[k + 1].strip()
                name = chunks[k].strip()
                sections[name] = _norm(strip_wiki(_main_block(raw)))
        if not allu:
            problems.append((i, 'no allusion'))
        if len(poem) != 4:
            problems.append((i, 'poem %d %r' % (len(poem), poem)))
        for need in ('聖意', '東坡解', '碧仙註', '解曰', '釋義'):
            if not sections.get(need):
                problems.append((i, 'missing ' + need))
        row = dict(no=i, grade=grade, allusions=allu, poem=poem,
                   shengyi=sections.get('聖意', ''), dongpo=sections.get('東坡解', ''),
                   bixian=sections.get('碧仙註', ''), jieyue=sections.get('解曰', ''),
                   shiyi=sections.get('釋義', ''), zhanyan=sections.get('占驗', ''),
                   story=sections.get('故事及記載', ''))
        rows.append(row)
    print('guandi problems count', len(problems), problems[:30])
    print('guandi grade set', sorted(set(r['grade'] for r in rows)))
    print('guandi sample', json.dumps(rows[10], ensure_ascii=False)[:800])
    return rows


def parse_tuan():
    data = json.loads((SRC / 'zhouyi_tuan.json').read_text('utf-8'))
    out, bad = {}, []
    for nm, v in data.items():
        t = strip_wiki(v['text'])
        m = re.search(r"彖曰[:：]?\s*\n(.*?)(?=\n\s*\*?\s*象曰)", t, re.S)
        if not m:
            bad.append(nm); continue
        lines = [re.sub(r'^\*+\s*', '', x).strip() for x in m.group(1).split('\n')]
        out[nm] = _norm(''.join(x for x in lines if x))
    print('tuan parsed', len(out), 'bad', bad)
    print('sample 乾:', out.get('乾'))
    print('sample 坤:', out.get('坤'))
    return out


if __name__ == '__main__':
    gy = parse_guanyin()
    gd = parse_guandi()
    tuan = parse_tuan()
    (ROOT / 'tools' / 'zhuque_qian_guanyin.json').write_text(json.dumps(gy, ensure_ascii=False, indent=1), 'utf-8')
    (ROOT / 'tools' / 'zhuque_qian_guandi.json').write_text(json.dumps(gd, ensure_ascii=False, indent=1), 'utf-8')
    (ROOT / 'tools' / 'zhuque_qian_tuan.json').write_text(json.dumps(tuan, ensure_ascii=False, indent=1), 'utf-8')
    print('written review jsons')
