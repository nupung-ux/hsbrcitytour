#!/usr/bin/env python3
"""화면 글씨체 만들기(40.2판). 단추와 창에 쓰는 글자만 추려서 작은 글꼴 파일 하나로 만든다.

    pip install fonttools brotli
    npm pack pretendard && tar xzf pretendard-*.tgz
    python3 tools/build_font.py package/dist/web/variable/woff2/PretendardVariable.woff2

원본은 Pretendard(길형진, SIL Open Font License 1.1). 이용 허락 글은 assets/font/OFL.txt 에 있다.
글자를 추린 글꼴은 '고친 판'이라 원래 이름(Pretendard)을 그대로 쓸 수 없어서 안의 이름을 'Town Sans'로 바꾼다.
index.html, js, data 에 나오는 글자를 모두 모으므로 새 말이나 장소 이름을 더한 뒤에 다시 돌린다.
빠진 글자가 있어도 기기에 있는 글씨체로 보일 뿐 깨지지 않는다.
"""
import glob, os, re, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

if len(sys.argv) < 2:
    sys.exit(__doc__)
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
text = open(os.path.join(root, 'index.html'), encoding='utf8').read()
for f in glob.glob(os.path.join(root, 'js/*.js')) + [os.path.join(root, 'data', n) for n in ('town-data.js', 'names.js', 'school.js')]:
    if 'three' not in f and 'treemodels' not in f and 'assets' not in f:
        text += open(f, encoding='utf8').read()
chars = set(re.findall('[가-힣]', text)) | {chr(c) for c in range(0x20, 0x7f)} | set('©·…←→↑↓＋－×°’‘“”–—')
font = TTFont(sys.argv[1])
font = instancer.instantiateVariableFont(font, {'wght': (500, 500, 800)})      # 굵기 500~800 만
o = subset.Options()
o.flavor = 'woff2'
o.layout_features = ['kern', 'liga', 'calt', 'tnum']
o.name_IDs = [0, 1, 2, 4, 6, 13, 14]
o.hinting = False
s = subset.Subsetter(o)
s.populate(unicodes=[ord(c) for c in chars])
s.subset(font)
for r in font['name'].names:
    if r.nameID in (1, 16):
        r.string = 'Town Sans'
    elif r.nameID == 4:
        r.string = 'Town Sans Variable'
    elif r.nameID == 6:
        r.string = 'TownSans-Variable'
out = os.path.join(root, 'assets/font/town-sans.woff2')
font.flavor = 'woff2'
font.save(out)
print('글자', len(chars), '크기', os.path.getsize(out) // 1024, 'KB')
