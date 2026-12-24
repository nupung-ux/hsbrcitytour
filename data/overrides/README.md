# 조사해서 고친 값(수동 보정 자료)

OpenStreetMap에서 자동으로 만든 값 위에 덮어쓰는 자료다. `tools/build_data.py`가 이 폴더를 읽는다.
OSM 원본을 다시 받아 `data/town-data.js`를 다시 만들어도 여기 적은 값은 그대로 다시 적용된다.

- `roads.json` 길 구간별 차로 수, 폭, 인도, 울타리, 붉은 포장, 가로수
- `landmarks.json` 따로 짓는 공공기관(자동 건물 대신 `js/landmarks.js`가 짓는다)
- `tree-types.json` 나무 유형별 크기와 간격
- `zones.json` 어린이보호구역처럼 구역으로 정하는 것
- `crosswalks.json` 횡단보도 더하기·지우기·옮기기(35판). 자동으로 찾은 미확인 후보는 `data/crosswalk-candidates.json`에 따로 쌓이고 화면에는 그리지 않는다
- `terrain.json` 땅 고르기(시가지 구역, 따로 정한 높이)와 `building-sites.json` 건물 터(35판, `tools/build_dem.py`와 `js/world.js`가 읽는다)
  - 38판: `terrain.json`의 `mounds`(둥글게 올린 땅: `[x, z, 반지름, 높이]`), `building-sites.json`의 `wall.zones`(축대를 세울 변을 더 정하는 네모 `[x0, z0, x1, z1]`). 축대는 터의 테두리 바로 위에 선다
- `shop-signs.json` 상가 간판에 쓰는 교육용 가상 상호(38판). 실제 가게 이름이 아니며 간판 그림에만 쓴다(장소 이름표·지도에는 쓰지 않는다)
- `apartments.json` 아파트 단지별 확인 기록과 겉모습 보정(35판). `style`에 값을 적으면 `js/styles.js`의 표보다 먼저 쓰인다

항목마다 적는 것: `id`(고유 이름), `source`(근거), `observed`(실제로 본 것), `estimated`(어림한 것),
`confidence`(high/mid/low), `needs_check`(거리뷰로 다시 볼 것). 거리뷰를 본 달은 `streetview_date`에 적는다(이번 판은 보지 못해 비어 있다).

좌표는 게임 좌표(m): 학교 가운데 (0,0), x 동쪽, z 남쪽. 위도·경도로 바꾸려면 lat = 37.18215 - z/110980, lon = 127.13923 + x/88690.
