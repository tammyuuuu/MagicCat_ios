from pathlib import Path
import re,json
root=Path(__file__).resolve().parents[1]
src=Path('C:/Users/tammy/.codex/attachments/e5cd60e0-4ba6-489d-ba5e-9e345e512461/Pasted text.txt').read_text('utf-8-sig')
rows=[]
for line in src.splitlines():
 m=re.match(r'^\|\s*(\d{3})\s*\|',line)
 if m:
  parts=[x.strip() for x in line.strip().strip('|').split('|')]
  rows.append((int(parts[0]),parts[2],parts[3]))
extra='''092|一次深刻的领悟，将唤醒你内在的力量。|A profound realization will awaken your inner strength.
093|新的发现将带你走向更广阔的世界。|New discoveries will lead you into a wider world.
094|你将开创属于自己的成功之路。|You will forge your own path to success.
095|独特的思想将为未来带来崭新的改变。|Your unique ideas will bring fresh changes to the future.
096|灵感的到来，将为你打开全新的精神世界。|Inspiration will open a whole new world of the spirit to you.
097|心中的灵感将引领你勇敢追寻梦想。|The inspiration within will guide you to pursue your dreams with courage.
098|丰盛与喜悦正在你的生命中汇聚。|Abundance and joy are gathering in your life.
099|留意细微的讯息，灵感正悄然向你靠近。|Notice the subtle messages; inspiration is quietly approaching you.
100|爱始终环绕着你，带来内心的安宁。|Love surrounds you, bringing peace to your heart.
101|无限的想象力将孕育出美好的创造。|Boundless imagination will give birth to beautiful creations.
102|生命的每个细节，都蕴藏着美好的启示。|Every detail of life holds a beautiful revelation.
103|真诚的心灵共鸣正在向你靠近。|A sincere connection of souls is drawing closer to you.
104|内心深处的直觉，将为你带来重要的启示。|Your deepest intuition will bring you meaningful revelations.
105|坚定的信念将为你照亮通往梦想的道路。|Steadfast faith will illuminate the path toward your dreams.
106|美好的梦想正在逐渐成为现实。|Beautiful dreams are gradually becoming reality.
107|共同的理想将让更多心灵产生共鸣。|Shared ideals will bring more hearts into harmony.
108|爱与灵感正在你的生命中自由流动。|Love and inspiration are flowing freely through your life.
109|强大的生命力正在唤醒全新的自己。|Powerful life energy is awakening a new version of you.
110|你的内在价值正在不断增长，带来更加丰盈的人生。|Your inner worth is growing, bringing greater richness to your life.
111|深刻的领悟将为你的思想注入新的力量。|Profound insights will bring renewed strength to your mind.
112|爱与理解正在为你的内心带来深层的疗愈。|Love and understanding are bringing deep healing to your heart.
113|真正的自信正在从内心深处绽放。|True confidence is blossoming from deep within you.
114|每一次积极的改变，都在让生活变得更加美好。|Every positive change is making your life more beautiful.
115|真诚与平等将为关系带来崭新的成长。|Sincerity and equality will bring new growth to your relationships.
116|每一次深刻的蜕变，都让生命焕发新的力量。|Every profound transformation brings renewed strength to your life.
117|不断成长的信念，将引领你发现更深刻的智慧。|Your evolving beliefs will guide you toward deeper wisdom.
118|你拥有重新塑造人生的强大力量。|You have the power to reshape your life.
119|汇聚众人的力量，将共同创造美好的改变。|United strength will create positive change together.
120|爱与希望正在为你的生命注入崭新的力量。|Love and hope are filling your life with renewed strength.'''
for line in extra.splitlines():
 n,zh,en=line.split('|');rows.append((int(n),zh,en))
assert [r[0] for r in rows]==list(range(1,121))
zodiacs=['aries','taurus','gemini','cancer','leo','virgo','libra','scorpio','sagittarius','capricorn','aquarius','pisces']
planets=['sun','moon','mercury','venus','mars','jupiter','saturn']
cards=[]
for n,zh,en in rows:
 if n<=84:
  group=(n-1)//21; element=['earth','water','fire','air'][group]
  zodiac=[['taurus','virgo','capricorn'],['cancer','scorpio','pisces'],['aries','leo','sagittarius'],['gemini','libra','aquarius']][group][((n-1)%21)//7]
  planet=planets[(n-1)%7]
 else:
  element='spirit';planet=['uranus','neptune','pluto'][(n-85)//12];zodiac=zodiacs[(n-85)%12]
 cards.append(dict(number=n,zh=zh,en=en,planet=planet,zodiac=zodiac,element=element))
(root/'reading-data/universe-letters.json').write_text(json.dumps(cards,ensure_ascii=False,indent=2),'utf-8')
print('Validated 120 cards')
