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
- `shop-signs.json` 상가 간판의 가게 이름. **지금은 쓰지 않는다**(`use: false`. 선생님 말씀 2026-12-25: 실제와 다른 가게 이름이 있으면 헷갈린다). 간판은 글자 없는 색 판으로 그린다. `names` 는 38판에서 지어낸 교육용 가상 상호로, `use` 를 `true` 로 바꾸면 다시 쓰인다
- `apartments.json` 아파트 단지별 확인 기록과 겉모습 보정(35판). `style`에 값을 적으면 `js/styles.js`의 표보다 먼저 쓰인다

38판을 올린 뒤 더한 것:
- `terrain.json` 의 `valleys`: 물길 둘레를 골짜기로 낮춘다. `line` 의 점은 [x, z, 바닥 높이, 왼쪽 평평한 폭, 오른쪽 평평한 폭, 왼쪽 비탈 폭, 오른쪽 비탈 폭](뒤 넷은 생략하면 `half_m`, `bank_m`). 찻길 가장자리에서 `road_guard_m` 까지는 깎지 않는다.
- `terrain.json` 의 `bridge_spans`: 골짜기 위 다리를 위·밑 두 높이로 만든다(판 두께 `slab_m`, 지나갈 수 있는 머리 높이 `min_clearance_m`, 기둥 `piers`).
- `terrain.json` 의 `mounds`: `bumps` 의 [x, z, 반지름, 높이]. 땅이 5m 격자라 적은 높이보다 낮게 나온다.
- `roads.json` 의 `add_ways`(지도에 없는 길 더하기), `path_looks`(산책길 겉모습), 길 항목의 `sidewalk_left_color`/`sidewalk_right_color`(`"dark"` 면 짙은 회색 포장).
- `apartments.json` 의 `gates`(단지 문주), `shop_rows`(아파트 1층 가게 줄. 간판은 글자 없는 색 판).
- `building-sites.json` 의 학교 항목: `side_entrance`(돌담의 계단 들머리), `east_garden`(유치원 옆 정원).
- `crosswalks.json` 의 `add`: 지도에 없는 횡단보도. 신호등을 보지 못한 곳은 `signal: false`.
- `roads.json` 길 항목의 `fence_sides`(`"left"`/`"right"`: 찻길 쪽 울타리를 그쪽 인도에만), `fence_outer`(`"left"`/`"right"`: 그쪽 인도의 바깥 가장자리에도 난간. 인도에서 갈라지는 길·계단 자리와 다른 찻길을 만나는 자리는 틔운다).
- `building-sites.json` 의 `east_garden`: `pines`(받침대 댄 소나무), `cones`(뾰족한 원뿔 상록수), `shrubs`(낮은 둥근 관목), `bollards`(노란 말뚝). 모두 [x, z].
- `tree-types.json` 의 `garden_pine`, `garden_cone`: 정원에만 심는 나무 유형.
- `building-sites.json` 학교 항목의 `wall.line`: 돌담이 서는 줄. 학교 터의 테두리를 걷는 길 뒤까지 넓힌다. `south_roads`(roads.json 의 길 id)에서는 찻길 끝에서 `south_from_road_edge_m`, 그 밖의 찻길에서는 인도 뒤 `behind_sidewalk_m`. `grow_boxes` 안에서만, 지도 자료의 테두리에서 `max_m` 까지만. `corner` 를 `corner_cut_m` 만큼 비스듬히 자르고, `east_end_m` 에서 담을 끊는다. `ybox_near`, `shade_at` 은 모퉁이의 노란 상자와 그늘막 자리. 이 항목을 지우면 지도 자료의 테두리로 돌아간다.
- `building-sites.json` 학교 항목의 `side_entrance.lift_tower.out_m`: 승강기 탑이 담 밖으로 나오는 길이(m). 적지 않으면 탑 전체가 담 밖에 선다.
- `roads.json` 의 `path_moves`: `box` 안을 지나는 겸용길 토막을 `line` 으로 바꾼다(지도 자료의 길을 다른 자리로 옮기기). `box` 안에서 끝나는 갈래는 `box` 밖 토막만 남긴다.
- 놀이터의 바닥 색, 작은 언덕(`SMOUNDS`), 돌 축대(`swalls`), 놀이기구 목록(`TOYS2`)은 아직 `tools/build_data.py` 안에 적혀 있다(자리가 모두 어림이라 따로 파일로 빼지 않았다).

항목마다 적는 것: `id`(고유 이름), `source`(근거), `observed`(실제로 본 것), `estimated`(어림한 것),
`confidence`(high/mid/low), `needs_check`(거리뷰로 다시 볼 것). 거리뷰를 본 달은 `streetview_date`에 적는다(이번 판은 보지 못해 비어 있다).

좌표는 게임 좌표(m): 학교 가운데 (0,0), x 동쪽, z 남쪽. 위도·경도로 바꾸려면 lat = 37.18215 - z/110980, lon = 127.13923 + x/88690.
- `roads.json` 길 항목의 `fence_outer_links`: 바깥 난간을 다른 난간(다리 난간 따위)까지 잇는 선의 목록. 선마다 [x, z] 점을 차례로 적는다. 큰길 모퉁이처럼 '다른 찻길 자리'라서 저절로 틔워진 곳을 메울 때 쓴다. 같은 길의 이웃 구간끼리 난간 끝이 3m 안으로 가까우면 따로 적지 않아도 저절로 이어진다.
- `commercial.json` 지도 자료에 층수가 없는 상가 건물(building=commercial, retail)의 층수 어림. `floors_when_unknown` 의 줄마다 바닥 넓이(`min_area_m2`) 이상이면 `floors` 가운데 하나를 건물마다 고른다. 층수가 적힌 건물과 building=yes 건물에는 쓰지 않는다. 사진 한 장을 근거로 한 어림이다(`confidence: low`).
- 45판: `terrain.json` 의 `lowlands` 에 `after_sites: true` 를 적으면 건물 바닥 높이를 다 정한 뒤 땅만 그 높이로 맞춘다. `building-sites.json` 의 `sunk: true` 는 땅이 바닥보다 높은 쪽이 있어도 건물을 들어 올리지 않는다.
- 45판: `apartments.json` 의 `bridges[].plaza` 는 두 동을 잇는 건물 아래의 마당과 계단(`js/gateplaza.js` 가 읽는다), `bridges[].roof` 는 지붕 색이다.

## 46판에서 더한 것(학군 밖 아파트 열여섯 단지)
- `buildings.json` 의 `set` → `opts.al`: 동마다 벽 무늬. 그리는 곳은 `js/aptlooks.js` 이고 맨 위 설명에 값의 뜻이 있다. `w`(벽 색) `sd`(옆면) `r`(지붕) `pc`(난간) `b`(아래층 띠) 와, 벽마다 덧붙이는 `p`(색 판) `f`(세로 기둥) `h`(가로 줄) `n`(동 번호), 지붕의 `sol`(태양광 판 줄) `slat`(살 지붕).
- `buildings.json` 의 `add` → `look`: `aptcore`(동 뒤에 튀어나온 승강기·계단 탑), `hskinder`(흰 벽과 색 상자 어린이집), `hsshops`(1층 가게 줄, 글자 없는 간판), `hsdeck`(넓은 지붕의 낮은 건물, `open` 으로 지하주차장 입구), `annex`(낮은 부속 건물), `rampcover`(지하주차장으로 내려가는 길의 지붕).
- `yards.json` 바닥 종류: `tar`(블록 무늬 없는 아스팔트), `rubberV`(보라 고무 바닥). `toys` 의 다섯째 값은 파라솔(13번) 색이다.
- `roads.json` 의 `look: "yard"`: 찻길에도 쓸 수 있다. 길의 이음만 쓰고 바닥은 단지 마당이 그린다.
- 마당의 걷는 길은 건물을 뚫고 지나가지 않게 벽을 따라 돌려 적었다. 손으로 고칠 때도 건물 벽에서 길 너비의 반 + 0.7m 떨어지게 적는다.
- 46.2판: `apartments.json` 의 `display_names` 는 게임에 보이는 단지 이름을 바꾼다. 같은 지도 이름의 단지가 둘일 수 있어 `osm_name` 과 단지 안의 자리 `at` 이 모두 맞아야 바뀐다.
- 47판: 경남아너스빌(`kn-`, 단지 마당 `kyungnam`)을 더했다. 층수는 하늘 사진에서 옥상이 밀려 보이는 길이로 어림한 값이다(docs/v46-outer-complexes.md 8절).
