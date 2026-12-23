# -*- coding: utf-8 -*-
"""Build the three runtime data files for 朱雀·摇签.

Reads the reviewed source parse + subagent-written modern reading JSON and
emits:
  zhuque_qian_data_guanyin.js  (100)
  zhuque_qian_data_guandi.js   (100)
  zhuque_qian_data_zhouyi.js   (64)
"""
import json
import math
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
T = ROOT / 'tools'


def read(name):
    return json.loads((T / name).read_text('utf-8'))


def js_literal(value):
    # JSON is valid JS for our data: bool/null/numbers/strings/arrays/objects.
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'))


def build_guanyin():
    src = read('zhuque_qian_guanyin.json')
    gen = {x['no']: x for x in read('_gen_guanyin_1_50.json') + read('_gen_guanyin_51_100.json')}
    out = []
    for r in src:
        g = gen[r['no']]
        out.append({
            'no': r['no'], 'title': r['title'], 'grade': r['grade'],
            'original': {'poem': r['poem'], 'note': r['original']},
            'modern': {'text': r['meaning'], 'lines': g['lines'], 'topics': r['themes']},
            'ai': {'advice': g['advice']},
            'source': {'page': r['page']},
        })
    # sanity
    for e in out:
        assert len(e['original']['poem']) == 4 and len(e['modern']['lines']) == 4
        assert e['grade'] and e['modern']['text'] and e['ai']['advice']
    return out


def build_guandi():
    src = read('zhuque_qian_guandi.json')
    gen = {x['no']: x for x in read('_gen_guandi_1_50.json') + read('_gen_guandi_51_100.json')}
    out = []
    for r in src:
        g = gen[r['no']]
        allu = []
        for a in r['allusions']:
            allu += [x for x in re.split(r'[\u3000\s]+', a) if x]
        story = re.sub(r'^\s*■\s*', '', r['story'] or '').strip()
        out.append({
            'no': r['no'], 'grade': r['grade'], 'allusions': allu,
            'original': {'poem': r['poem'], 'shengyi': r['shengyi'], 'dongpo': r['dongpo'],
                         'bixian': r['bixian'], 'jieyue': r['jieyue'], 'shiyi': r['shiyi'],
                         'zhanyan': r['zhanyan'], 'story': story},
            'modern': {'overall': g['meaning'], 'lines': g['lines']},
            'ai': {'advice': g['advice']},
        })
    for e in out:
        assert len(e['original']['poem']) == 4 and len(e['modern']['lines']) == 4
        assert e['grade'] and e['allusions'] and e['modern']['overall'] and e['ai']['advice']
    return out


def build_zhouyi():
    base = read('_zhouyi_for_gen.json')
    gen = {x['seq']: x for x in read('_gen_zhouyi.json')}
    out = []
    for r in base:
        g = gen[r['seq']]
        assert g['name'] == r['name']
        out.append({
            'seq': r['seq'], 'name': r['name'], 'full': r['full'], 'symbol': r['symbol'],
            'upper': r['upper'], 'lower': r['lower'],
            'original': {'guaCi': r['guaCi'], 'tuan': r['tuan'], 'xiang': r['xiang'], 'yao': r['yao'],
                         'yong': r['yong']},
            'modern': {'guaCi': r['guaCiPlain'], 'tuan': g['tuanPlain'], 'xiang': r['xiangPlain'],
                       'yao': r['yaoPlain'], 'yong': r['yongPlain']},
            'ai': {'meaning': g['meaning'], 'advice': g['advice']},
        })
    for e in out:
        assert len(e['original']['yao']) == 6 and len(e['modern']['yao']) == 6
        assert e['original']['tuan'] and e['modern']['tuan'] and e['ai']['meaning'] and e['ai']['advice']
    return out


HEADER = """/* 朱雀灵境 · 摇签 —— 传统签谱数据层（纯数据，不含 UI）
   本文件由 tools/build_zhuque_qian_data.py 生成，请勿手改原文。

   分层约定：
   - original.*  古籍原文，依底本照录
   - modern.*    现代白话（参考公开白话读本 / 依原文整理的现代汉语释义）
   - ai.*        AI 辅助解读（现代解释，非古籍原文）

   观音灵签：底本《觀音靈》清光緒十年（1884）刻本，天津圖書館藏本，
             Wikimedia Commons 扫描 NLC892-GBZX0301014462-272081；逐条 source.page 为底本页。
   关帝灵签：《關聖帝君靈籤》清刊本（姑蘇鈕氏藏板），中文维基文库。
   周易签： 《周易》通行本卦辞、彖传、象传、六爻爻辞；白话为 workspace yijing_data.js 的现代释义
             与本次整理的彖传白话。
*/
"""

META = {
    'generated': '2026-12-22',
    'sources': {
        'guanyin': {
            'work': '《觀音靈》',
            'edition': '清光緒十年（1884）刻本，天津圖書館藏本',
            'scan': 'https://commons.wikimedia.org/wiki/File:NLC892-GBZX0301014462-272081_觀音靈_一卷.pdf',
            'transcription': 'https://zenspace.victorlens.com/read/zh-hant/guanyin-1884/sources',
            'note': '原文依扫描核录，逐条附底本页码；原签解个别字无法辨识者以 □ 保留。现代白话与按主题阅读为现代解释，非古籍原文。'
        },
        'guandi': {
            'work': '《關聖帝君靈籤》',
            'edition': '清刊本，姑蘇鈕氏藏板（中文维基文库录文）',
            'transcription': 'https://zh.wikisource.org/wiki/關聖帝君靈籤',
            'note': '底本为清刊本。第10签维基文库底本的「解曰」「释义」标为待录，未以他本补字；其「占验」仅前10签有录。'
        },
        'zhouyi': {
            'work': '《周易》',
            'edition': '通行本（王弼、朱熹传本）',
            'note': '卦辞、象传、爻辞取 yijing_data.js 原录（其注为维基文库《周易》各卦正文整理）；彖传据维基文库《周易》各卦页面。'
        }
    }
}


def main():
    guanyin = build_guanyin()
    guandi = build_guandi()
    zhouyi = build_zhouyi()
    files = {
        'zhuque_qian_data_guanyin.js': ('guanyin', guanyin),
        'zhuque_qian_data_guandi.js': ('guandi', guandi),
        'zhuque_qian_data_zhouyi.js': ('zhouyi', zhouyi),
    }
    for filename, (key, rows) in files.items():
        text = HEADER + '\n' + 'window.ZHUQUE_QIAN_DATA = window.ZHUQUE_QIAN_DATA || {};\n'
        if key == 'guanyin':
            text += 'window.ZHUQUE_QIAN_DATA.meta = window.ZHUQUE_QIAN_DATA.meta || ' + js_literal(META) + ';\n'
        text += 'window.ZHUQUE_QIAN_DATA.' + key + ' = ' + js_literal(rows) + ';\n'
        (ROOT / filename).write_text(text, 'utf-8')
        print(filename, len(rows), len(text))
    print('done')


if __name__ == '__main__':
    main()
