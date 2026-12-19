from render_universe_001 import *
cards=[
(22,'真实的你值得被爱，也值得拥有温暖的归属。','Your authentic self deserves love and a place to belong.','sun','cancer','water'),
(43,'全新的篇章正由你亲手开启。','You are opening a brand-new chapter of your life.','sun','aries','fire'),
(64,'你的好奇心将带领你发现更多精彩的可能。','Your curiosity will lead you to wonderful new possibilities.','sun','gemini','air'),
(85,'崭新的机会将为你开启不同的道路。','A new opportunity will open an unexpected path for you.','uranus','aries','spirit')]
checks=[]
for card in cards:
 im,check=render(*card)
 im.save(OUT/f'preview-{card[5]}-{card[0]:03}.png')
 assert check['bodyBottom']<1100
 checks.append(check)
assert all(hashlib.sha256((LIB/f).read_bytes()).hexdigest()==h for f,h in hashes.items())
(OUT/'four-element-preview-checks.json').write_text(json.dumps(checks,ensure_ascii=False,indent=2),'utf-8')
print('4 previews rendered; measured bounds and original SVG hashes verified.')
