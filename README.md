# 우리 동네 3D 탐험 (화성바른초등학교)

학교 반경 2km를 걸어서 돌아보는 웹사이트입니다. `index.html`을 두 번 누르면 바로 열립니다. 설치할 것은 없습니다.

## 파일
- `index.html`, `style.css`: 화면 글자와 모양
- `js/main.js`: 걷기, 카메라, 지도 / `js/world.js`: 건물, 길, 나무 만들기 / `js/avatars.js`: 캐릭터 / `js/trees.js`: 나무(학교 탐방과 같은 모형)
- `data/dem.js`: 땅 높이(Mapzen/AWS Terrain Tiles 자료를 80m 격자로 줄인 것, `tools/build_dem.py`)
- `js/cars.js`: 찻길을 오가는 차 / `js/vehicles.js`: 자동차 모형(38판)
- `js/life.js`: 풀 포기와 꽃, 길을 걷는 사람들의 길 고르기·신호·비켜 가기 / `js/walkers.js`: 걷는 사람의 몸과 걸음(40판)
- `js/styles.js`: 단지 꾸미기 표(단지별 벽 색, 포인트 색)
- `data/town-data.js`: 지도 데이터 / `tools/build_data.py`: 지도 데이터를 새로 만들 때 쓰는 도구

## 사진 찍기(38판)
- 화면 오른쪽 위 사진기 단추(또는 Enter)를 누르면 지금 화면이 찍히고, 아래에 장소 이름과 날짜가 적힌 띠가 붙어요.
- `사진 저장하기`를 누르면 그림 파일로 저장돼요. 사진은 이 기기 안에서만 만들어지고 어디로도 보내지지 않아요.
- 설정의 `단추 숨기고 사진 찍기`(또는 P)를 누르면 단추가 사라지고 흰 셔터 단추만 남아요.
- 간판의 가게 이름은 수업용으로 지어낸 이름이에요(실제 가게가 아니에요).

## 출처와 이용 조건
- 지도 데이터 © OpenStreetMap contributors, [ODbL 1.0](https://www.openstreetmap.org/copyright). 화면의 출처 표시는 지우지 마세요. `data/town-data.js`에도 같은 조건이 적용됩니다.
- three.js: MIT (`js/three-LICENSE.txt`)

## 실제와 다른 점
- 층수가 지도에 없는 건물은 어림잡았습니다. 건물 색, 창문, 간판, 나무 위치는 꾸민 것입니다.
- 땅은 평평하고 산은 대략의 모양입니다. 고가도로와 다리는 땅 높이에 있고 지하차도는 그리지 않았습니다.

## 그래픽(31판부터)
- 화면 위 `시간` 단추: 늦은 오후와 노을을 바꿔 볼 수 있어요.
- 화면 위 `화질` 단추: 높음, 보통, 낮음. 느린 기기에서는 스스로 낮춰요.
- 바깥에서 가져온 사진 재질과 이용 조건은 `CREDITS.md`에 적어 두었어요.
- 사진 재질을 다시 만들려면: `python tools/build_assets.py assets/src js/assets.js`
