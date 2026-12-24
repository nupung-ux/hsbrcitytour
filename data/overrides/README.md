# 조사해서 고친 값(수동 보정 자료)

OpenStreetMap에서 자동으로 만든 값 위에 덮어쓰는 자료다. `tools/build_data.py`가 이 폴더를 읽는다.
OSM 원본을 다시 받아 `data/town-data.js`를 다시 만들어도 여기 적은 값은 그대로 다시 적용된다.

- `roads.json` 길 구간별 차로 수, 폭, 인도, 울타리, 붉은 포장, 가로수
- `landmarks.json` 따로 짓는 공공기관(자동 건물 대신 `js/landmarks.js`가 짓는다)
- `tree-types.json` 나무 유형별 크기와 간격
- `zones.json` 어린이보호구역처럼 구역으로 정하는 것

항목마다 적는 것: `id`(고유 이름), `source`(근거), `observed`(실제로 본 것), `estimated`(어림한 것),
`confidence`(high/mid/low), `needs_check`(거리뷰로 다시 볼 것). 거리뷰를 본 달은 `streetview_date`에 적는다(이번 판은 보지 못해 비어 있다).

좌표는 게임 좌표(m): 학교 가운데 (0,0), x 동쪽, z 남쪽. 위도·경도로 바꾸려면 lat = 37.18215 - z/110980, lon = 127.13923 + x/88690.
