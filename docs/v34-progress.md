# 4차 정밀화(35판) 진행 기록

세션이 바뀌어도 이어서 할 수 있게, 단계가 끝날 때마다 여기에 적는다. (지시문의 파일 이름을 따라 `v34-*`로 두었다. 34판은 이미 올라가 있어 이번 결과물은 35판이다.)

## 시작할 때의 상태
- GitHub `main` = 로컬 `main` = 4f7bb25(34판). 커밋하지 않은 파일 없음.
- 백업: 가지 `backup/v34`, 태그 `backup/v34-before-v35`(둘 다 로컬), 압축 `/home/user/backup-before-v35-v34.zip`(작업 컴퓨터 안).
- 작업 가지: `feature/v35-terrain-traffic-city`. **GitHub에는 올리지 않았다(승인 전 push 금지).**
- 비교용 34판 사본: `/home/user/base-v34`(git worktree).

## 이미 되어 있던 것(다시 만들지 않음)
33판·34판: 공공기관 네 곳 정밀 건물, 큰길 3차로·중앙분리대, 벽돌색 인도, 가로등·승강장, 나무 유형표, 신호등 모형(보여 주기용 40초 주기), 학교 둘레 찻길은 횡단보도로만 건넘, 횡단보도 앞 울타리 틈, 학교 글자 탑.

## 단계별 기록
### 1단계 백업·분석 — 끝
### 2~3단계 땅 높이 — 끝 (자세한 것은 `v34-terrain.md`)
- 원인: ① 높이 자료(AWS Terrain Tiles)가 신도시 공사 전의 옛 언덕 모양 ② 건물 바닥을 "밑 땅의 가장 낮은 곳과 높은 곳의 가운데"에 둠 → 비탈에서는 반드시 한쪽이 묻히고 한쪽이 뜸.
- 고친 것: `tools/build_dem.py`(시가지 땅 고르기), `js/world.js`(건물 터 고르기, 바닥 그림을 꺾이는 곳만 잘게 자르기, 먼 바닥은 성긴 모양), `data/overrides/terrain.json`, `data/overrides/building-sites.json`, `js/devtools.js`(땅 검사 도구), `js/landmarks.js`(119 앞마당).
