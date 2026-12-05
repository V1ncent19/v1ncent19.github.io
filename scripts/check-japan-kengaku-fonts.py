import json
from pathlib import Path
from fontTools.ttLib import TTFont

root=Path(__file__).resolve().parent.parent
folder=root/'content/travel/japan-kengaku'
articles=json.loads((folder/'hangar-articles.json').read_text(encoding='utf-8-sig'))
places=json.loads((folder/'places.json').read_text(encoding='utf-8-sig'))
index=json.loads((folder/'index.json').read_text(encoding='utf-8-sig'))
paragraphs={b['id']:b['text'] for a in articles['articles'] for s in a['sections'] for b in s['blocks'] if b['type']=='paragraph'}
strings=[index['intro']]+list(paragraphs.values())+[p['nameJa'] for p in places['places']]
text='\n'.join(strings)
own={a['placement']['placeId'] for a in articles['articles'] if a['placement']['kind']=='place'}
references=[b['paragraphId'] for a in articles['articles'] for s in a['sections'] for b in s['blocks'] if b['type']=='reference']
chars={ord(c) for c in text if 0x3000<=ord(c)<=0x9fff or 0xf900<=ord(c)<=0xfaff or 0xff00<=ord(c)<=0xffef}
fonts={}
for weight in ['el','l','r','m','sb']:
    with TTFont(root/f'public/fonts/genwanmin2tc-{weight}.woff2') as font:
        missing=''.join(chr(c) for c in sorted(chars-set(font.getBestCmap())))
    assert not missing,(weight,missing)
    fonts[weight]={'checked':len(chars),'missing':missing}
report={'articles':len(articles['articles']),'visitedEntries':len(own),'comparisons':len(articles['comparisons']),
    'sharedReviewReferences':len(references),'recommendations':sum(p['review']['overallRecommendation'] is not None for p in places['places']),
    'kanaCharacters':len({c for c in text if 0x3040<=ord(c)<=0x30ff}),'fonts':fonts}
(root/'output/japan-kengaku').mkdir(parents=True, exist_ok=True)
(root/'output/japan-kengaku/content-font-check.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(report,ensure_ascii=False))
