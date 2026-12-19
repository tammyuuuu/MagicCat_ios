from PIL import Image
from pathlib import Path
import json
p=Path('图片/宇宙来信簿');out=Path('output/universe-letters');before=sum(f.stat().st_size for f in p.glob('*.webp'))
for i in range(1,121):
 im=Image.open(out/'final-png'/f'{i:03}.png').convert('RGB')
 im.save(p/f'{i}.webp',quality=80,method=6)
back=Image.open(p/'back.webp').convert('RGB');back.save(p/'back.webp',quality=80,method=6)
after=sum(f.stat().st_size for f in p.glob('*.webp'))
assert all(Image.open(f).size==(1024,1536) for f in p.glob('*.webp'))
report={'beforeBytes':before,'afterBytes':after,'reductionPercent':round(100*(1-after/before),1),'count':121,'quality':80,'method':6,'size':[1024,1536]}
(out/'webp-compression.json').write_text(json.dumps(report,indent=2),'utf-8');print(report)
for name in ['export_universe_cards.py','render_universe_001.py']:
 f=Path('tools')/name;s=f.read_text('utf-8-sig').replace('quality=95','quality=80,method=6');f.write_text(s,'utf-8')
