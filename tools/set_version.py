#!/usr/bin/env python3
"""버전 번호 바꾸기. 사이트에 올리기 전에 한 번 돌린다.

    python3 tools/set_version.py 38.16            # 날짜는 오늘(한국 시간)
    python3 tools/set_version.py 38.16 2026-12-26

바꾸는 곳은 두 군데다.
  index.html   맨 위 <html data-ver data-date>, 그리고 style.css 와 js·data 파일 주소 뒤의 ?v=번호
               (주소가 바뀌어야 휴대전화가 예전에 받아 둔 파일을 다시 쓰지 않는다)
  version.json 올라와 있는 가장 새 버전. 열려 있는 화면이 이것을 새로 받아 자기 버전과 견준다(js/main.js 의 verCheck)
번호는 '판.저장 번호'로 적는다(38.15 = 38판의 15번째 저장). 숫자와 점만 쓴다.
"""
import datetime, json, os, re, sys

if len(sys.argv) < 2 or not re.fullmatch(r'\d+(\.\d+)*', sys.argv[1]):
    sys.exit(__doc__)
ver = sys.argv[1]
day = sys.argv[2] if len(sys.argv) > 2 else datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).strftime('%Y-%m-%d')
if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', day):
    sys.exit('날짜는 2026-12-26 처럼 적는다')
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
p = os.path.join(root, 'index.html')
s = open(p, encoding='utf8').read()
s, n1 = re.subn(r'<html lang="ko"[^>]*>', '<html lang="ko" data-ver="%s" data-date="%s">' % (ver, day), s, count=1)
s, n2 = re.subn(r'(src|href)="((?:js|data)/[^"?]+\.js|style\.css)(?:\?v=[^"]*)?"', lambda m: '%s="%s?v=%s"' % (m.group(1), m.group(2), ver), s)
if n1 != 1 or n2 < 2:
    sys.exit('index.html 에서 바꿀 자리를 찾지 못했다')
open(p, 'w', encoding='utf8').write(s)
open(os.path.join(root, 'version.json'), 'w', encoding='utf8').write(json.dumps({'v': ver, 'date': day}) + '\n')
print('버전', ver, day, '- 파일 주소', n2, '곳')
