# 바깥에서 가져온 자료와 이용 조건

| 자료 | 어디서 | 이용 조건 | 어디에 썼나 |
|---|---|---|---|
| 지도 자료(건물, 길, 물, 나무 자리) | OpenStreetMap contributors | ODbL 1.0, 화면에 출처 표시 | `data/town-data.js` |
| 땅 높이 | Mapzen / AWS Terrain Tiles | 공개 자료, 출처 표시 | `data/dem.js` |
| three.js r159 | three.js authors | MIT | `js/three.min.js` |
| 바닥 사진 재질: grass_ground, forest_leaves_02, asphalt_02, concrete_pavers, playground_sand, red_brick_pavers | Poly Haven (polyhaven.com) | CC0(조건 없이 사용 가능) | 풀밭, 숲 바닥, 찻길, 인도, 운동장 |
| 나무껍질 사진: japanese_zelkova_bark, pine_bark | Poly Haven | CC0 | 나무 줄기 |
| 화면 글씨체: Pretendard 1.3.9 (Kil Hyung-jin) | github.com/orioncactus/pretendard | SIL Open Font License 1.1. 쓰는 글자만 추리고 이름을 Town Sans 로 바꿈(허락 글 `assets/font/OFL.txt`) | `assets/font/town-sans.woff2` |
| 잎 사진: island_tree_02(낱장 잎), fir_tree_01(침엽 가지), grass_medium_01(풀 포기) 모형에 딸린 그림 | Poly Haven | CC0 | 나뭇잎 묶음, 침엽수, 풀 포기 |

- 원본 그림은 `assets/src/`에 있고, `tools/build_assets.py`가 작게 줄이고 잎 묶음 그림을 만들어 `js/assets.js` 한 파일에 담는다.
- 하늘, 구름, 건물 벽과 창, 학교 무늬, 캐릭터는 모두 코드로 그린 것이다.
- 돈을 내야 하는 자료나 서비스는 쓰지 않았다.

## 나무와 관목 3D 모형(32판)

Poly Haven의 3D 모형 9개를 받아 가볍게 줄여(한 그루 3,800~4,600 삼각형, 관목 860~1,470) `js/treemodels.js`에 담았습니다.
Poly Haven은 모든 자료를 CC0 1.0(자유 이용, 출처 표시 의무 없음)으로 공개한다고 사이트에 밝히고 있습니다. 자료를 내려받는 API 응답에는 이용 조건 항목이 따로 없어, 사이트 전체 안내를 근거로 삼았습니다.
줄기와 가지 모양, 수관 모양은 원본 모형 그대로이고, 잎은 원본 잎 그림을 무더기 판으로 다시 구워 붙였습니다(원본은 잎 한 장마다 면이 있어 너무 무겁습니다).
원본 파일(약 320MB)은 사이트에 넣지 않았습니다. `tools/build_treemodels.py --fetch`로 다시 받을 수 있습니다.

| 자료 | 만든 사람 | 주소 |
|---|---|---|
| fir_sapling_medium | {'Rob Tuytel': 'photography', 'Rico Cilliers': 'modeling'} | https://polyhaven.com/a/fir_sapling_medium |
| island_tree_01 | {'Rob Tuytel': 'scanning, processing', 'Rico Cilliers': 'cleanup, processing'} | https://polyhaven.com/a/island_tree_01 |
| island_tree_02 | {'Rob Tuytel': 'scanning, processing', 'Rico Cilliers': 'cleanup, processing'} | https://polyhaven.com/a/island_tree_02 |
| pine_sapling_medium | {'Rob Tuytel': 'photography', 'Rico Cilliers': 'modeling'} | https://polyhaven.com/a/pine_sapling_medium |
| pine_tree_01 | {'Rob Tuytel': 'photography', 'Rico Cilliers': 'modeling'} | https://polyhaven.com/a/pine_tree_01 |
| searsia_burchellii | {'James Ray Cock': 'modeling', 'Jenelle van Heerden': 'photography'} | https://polyhaven.com/a/searsia_burchellii |
| searsia_lucida | {'James Ray Cock': 'modeling', 'Jenelle van Heerden': 'Photography'} | https://polyhaven.com/a/searsia_lucida |
| tree_small_02 | {'Rico Cilliers': 'All'} | https://polyhaven.com/a/tree_small_02 |
| wild_rooibos_bush | {'James Ray Cock': 'modeling', 'Jenelle van Heerden': 'photography'} | https://polyhaven.com/a/wild_rooibos_bush |

한국 나무(느티나무, 소나무 등)와 꼭 같은 종은 아닙니다. 모양이 비슷한 것을 골라 대신 쓴 것입니다. 단풍나무와 은행나무는 따로 된 모형이 없어 어린 활엽수 모형에 잎 색만 달리 입혔습니다.

## 공원과 하천 이름(32판)

`data/names.js`의 공원 테두리와 하천 줄기, 이름은 OpenStreetMap 자료입니다(© OpenStreetMap contributors, ODbL). Overpass API로 받았습니다.

## 33판에서 참고한 자료

- 카카오맵 로드뷰(2026년 9월 촬영분): 건물과 길의 모습을 눈으로 보고 글로 적어 참고했다. 그림은 쓰지 않았고 저장하지 않았다.
- 선생님이 주신 드론 사진: 참고만 했고 저장소에 넣지 않았다.
- 새로 받은 그림·모형·글꼴은 없다(33판의 건물과 시설은 모두 코드로 만든 도형이다).

## 35판에서 참고한 자료

- 아파트 층수와 동 수: 공개 분양 기사·부동산 정보(아시아경제, 스포츠경향, 뉴스1, 파이낸셜뉴스, 부동산R114)를 읽고 숫자만 확인했다. 글·그림은 쓰지 않았다. 주소는 `docs/v34-survey.md`.
- 땅 높이: AWS Terrain Tiles(Mapzen Terrain, 공개 자료)를 받아 시가지에 맞게 고른 값이다. 실제 측량 높이가 아니다.
- 로드뷰·항공사진: 이번 판에서는 보지 못했다.
- 새로 받은 그림·모형·글꼴은 없다. 먼 나무 그림판은 이미 쓰던 나무 모형을 실행할 때 찍어 만든다.

## 36판에서 참고한 자료
- 카카오맵 로드뷰(2026년 9월 촬영분): 다른 작업 방에서 2026-12-24에 화면으로만 보고 글로 적은 관찰(횡단보도·신호 유무, 축대, 아파트 색)을 참고했다. 그림은 저장하지 않았고 게임에도 쓰지 않았다. 축대·그물·줄무늬 그림은 모두 코드로 직접 그린 것이다.
- 새로 받은 그림·모형·글꼴은 없다.

## 37판에서 참고한 자료
- 선생님이 주신 사진 한 장(학교 정문 앞에서 본 파크릭스)과 로드뷰 화면 두 장(카카오맵 로드뷰 2026년 3월 촬영분, 학교 동쪽과 남동 모퉁이): 눈으로만 보고 모양·색·높이를 참고했다. 저장소에 넣지 않았고 게임 그림으로 쓰지 않았다. 유리, 돌무늬 담, 울타리 그림은 모두 코드로 직접 그린 것이다.
- 새로 받은 그림·모형·글꼴은 없다.
- (뒤이어) 선생님이 주신 그림 두 장(게임 화면, 하늘에서 찍은 다올공원 사진): 눈으로만 보고 땅의 높낮이와 데크 모양을 참고했다. 저장소에 넣지 않았고 게임 그림으로 쓰지 않았다. 데크와 계단의 자리는 OpenStreetMap의 보행로·계단 선이다. 나무 널, 난간, 돌 디딤판은 코드로 직접 그렸다.

## 38판에서 참고한 자료
- 선생님이 주신 현재 프로그램 화면 9장: 무엇을 고칠지 알아보는 데만 썼다. 저장소에 넣지 않았다.
- 거리뷰: 카카오맵 로드뷰(2026년 9월 촬영분, 119 차고 문만 2025년 6월 촬영분)와 카카오맵 스카이뷰·장소 사진, 공원 개장 기사(2025년 8월)를 선생님 컴퓨터의 크롬에서 Claude가 눈으로 보고 글로 적어 보내 주었다. 화면은 저장하지 않았고 저장소에 넣지 않았다. 무엇을 보고 무엇을 어림했는지는 `docs/v38-survey.md`의 "2차 조사"에 있다. 이 작업 방이 직접 본 것은 아니다.
- 자동차, 걷는 사람, 신호등의 사람 모양, 간판 글자는 모두 이 저장소에서 새로 그린 것이다(실제 차 모델, 실제 사람, 실제 가게 간판을 본뜨지 않았다). 간판에는 가게 이름을 쓰지 않는다(38판 7차부터 글자 없는 색 판. 그 전에는 지어낸 교육용 가상 상호를 썼다: `data/overrides/shop-signs.json`).
- 새로 받은 그림·모형·글꼴은 없다.
