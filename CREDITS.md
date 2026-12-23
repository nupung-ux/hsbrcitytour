# 바깥에서 가져온 자료와 이용 조건

| 자료 | 어디서 | 이용 조건 | 어디에 썼나 |
|---|---|---|---|
| 지도 자료(건물, 길, 물, 나무 자리) | OpenStreetMap contributors | ODbL 1.0, 화면에 출처 표시 | `data/town-data.js` |
| 땅 높이 | Mapzen / AWS Terrain Tiles | 공개 자료, 출처 표시 | `data/dem.js` |
| three.js r159 | three.js authors | MIT | `js/three.min.js` |
| 바닥 사진 재질: grass_ground, forest_leaves_02, asphalt_02, concrete_pavers, playground_sand, red_brick_pavers | Poly Haven (polyhaven.com) | CC0(조건 없이 사용 가능) | 풀밭, 숲 바닥, 찻길, 인도, 운동장 |
| 나무껍질 사진: japanese_zelkova_bark, pine_bark | Poly Haven | CC0 | 나무 줄기 |
| 잎 사진: island_tree_02(낱장 잎), fir_tree_01(침엽 가지), grass_medium_01(풀 포기) 모형에 딸린 그림 | Poly Haven | CC0 | 나뭇잎 묶음, 침엽수, 풀 포기 |

- 원본 그림은 `assets/src/`에 있고, `tools/build_assets.py`가 작게 줄이고 잎 묶음 그림을 만들어 `js/assets.js` 한 파일에 담는다.
- 하늘, 구름, 건물 벽과 창, 학교 무늬, 캐릭터는 모두 코드로 그린 것이다.
- 돈을 내야 하는 자료나 서비스는 쓰지 않았다.
