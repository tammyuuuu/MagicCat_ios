# -*- coding: utf-8 -*-
"""Assemble the review/base JSON for all three 朱雀·摇签 charts."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
T = ROOT / 'tools'

KINGWEN = ["乾", "坤", "屯", "蒙", "需", "讼", "师", "比", "小畜", "履", "泰", "否", "同人", "大有", "谦", "豫",
           "随", "蛊", "临", "观", "噬嗑", "贲", "剥", "复", "无妄", "大畜", "颐", "大过", "坎", "离", "咸", "恒",
           "遁", "大壮", "晋", "明夷", "家人", "睽", "蹇", "解", "损", "益", "夬", "姤", "萃", "升", "困", "井",
           "革", "鼎", "震", "艮", "渐", "归妹", "丰", "旅", "巽", "兑", "涣", "节", "中孚", "小过", "既济", "未济"]
TRIGRAM = {'111': '乾', '110': '兑', '101': '离', '100': '震', '011': '巽', '010': '坎', '001': '艮', '000': '坤'}
TRAD = str.maketrans('訟師謙離過頤復剝賁觀臨蠱隨損晉壯遯濟節渙兌豐歸漸', '讼师谦离过颐复剥贲观临蛊随损晋壮遁济节涣兑丰归渐')


def build_zhouyi():
    y = json.loads((T / '_yijing_dump.json').read_text('utf-8'))
    tuan = json.loads((T / 'zhuque_qian_tuan.json').read_text('utf-8'))
    tuan = {k.translate(TRAD).replace('恆', '恒').replace('無', '无'): v for k, v in tuan.items()}
    byname = {v['n']: (k, v) for k, v in y.items()}
    rows = []
    for seq, nm in enumerate(KINGWEN, 1):
        key, v = byname[nm]
        k = int(key)
        up = format(k // 8, '03b'); lo = format(k % 8, '03b')
        # yijing_data bits: key = upper*8 + lower, binary of value is bottom-up.
        upname, loname = TRIGRAM[up], TRIGRAM[lo]
        rows.append(dict(seq=seq, key=k, name=v['n'], full=v['f'], symbol=chr(0x4DC0 + seq - 1),
                         upper=upname, lower=loname,
                         guaCi=v['g']['o'], guaCiPlain=v['g']['e'],
                         tuan=tuan.get(nm, ''), xiang=v['x']['o'], xiangPlain=v['x']['e'],
                         yao=[x['o'] for x in v['y']], yaoPlain=[x['e'] for x in v['y']],
                         yong=(v.get('yong') or {}).get('o', ''), yongPlain=(v.get('yong') or {}).get('e', '')))
    missing = [r['name'] for r in rows if not r['tuan']]
    print('zhouyi rows', len(rows), 'missing tuan', missing)
    (T / '_zhouyi_for_gen.json').write_text(json.dumps(rows, ensure_ascii=False, indent=1), 'utf-8')
    return rows


def build_guandi_allusion():
    gd = json.loads((T / 'zhuque_qian_guandi.json').read_text('utf-8'))
    for r in gd:
        al = []
        for a in r['allusions']:
            al += [x for x in re.split(r'[\u3000\s]+', a) if x]
        r['allusions'] = al
    return gd


if __name__ == '__main__':
    build_zhouyi()
    gd = build_guandi_allusion()
    print('guandi allusions sample', gd[0]['allusions'], gd[1]['allusions'], gd[10]['allusions'])
    print('allusion counts', sorted(set(len(x['allusions']) for x in gd)))
    for r in gd[:12]: print(r['no'], r['allusions'])
