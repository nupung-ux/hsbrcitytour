# 33판(3차 정밀화) 진행 기록

다음에 이어서 할 사람이 이 글만 읽고 이어 갈 수 있게 적는다. 일이 끝날 때마다 고친다.

## 되돌리는 법
- 32판: 태그 `backup/v32-before-v33`, 가지 `backup/v32`(둘 다 커밋 ebb979a), 압축 파일 `/home/user/backup-before-v33-v32.zip`
- 작업 가지: `feature/v33-dongtan-precision` (원격에 올리지 않음)
- 32판으로 되돌리기: `git checkout backup/v32`

## 작업 환경에서 알아 둘 것
- 이 작업은 클라우드에서 돌아서 Claude in Chrome(거리뷰)을 쓸 수 없었다. 네이버·카카오 지도는 자동 프로그램으로 접근하지 않았다.
- 쓴 자료: OpenStreetMap 원본(작업 폴더 `/home/user/v33-work/osm-tiles`, 2026년 12월에 받은 것), 선생님이 주신 드론 사진, 공개 기사.
- 지도 자료 다시 만들기: `python tools/build_data.py <osm 폴더> data/town-data.js` (32판 자료와 글자 하나 다르지 않게 다시 만들어지는 것을 확인함)

## 단계
- [x] 1단계 백업과 작업 가지
- [x] 2단계 구조와 축척 분석 → `docs/v33-analysis.md`
- [~] 3단계 실제 조사 → `docs/v33-survey.md` (거리뷰 미확인)
- [ ] 4단계 대표 구간(교문~행정복지센터)
- [ ] 5단계 대표 구간 비교 검증 → `docs/v33-verification.md`
- [ ] 6단계 119안전센터, 우체국, 지구대, 다른 도로로 넓히기
- [ ] 7단계 지도와 판정 자료 맞는지 확인
- [ ] 8단계 기능 검사와 성능
- [ ] 9단계 전후 비교와 정리

## 지금 하는 일 / 다음 할 일
(아래에 계속 적는다)
