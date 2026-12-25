/* 단지 꾸미기 표: 이름에 들어 있는 글자(match)로 단지나 학교를 찾는다. 한 줄을 고치면 그곳의 모든 건물이 바뀐다.
   wall 벽 색, accents 포인트 색(동마다 하나씩 돌아가며 쓴다), base 아래층 색
   tex 벽 무늬('Grid' 격자, 'Check' 바둑판), stripe 창문 몇 칸마다 세로 띠를 넣을지, stripeW 띠 너비(m), end 옆면 벽 색
   type 'civic' = 관공서(wood 나무 살 판 색, accents 붉은 포인트 벽 색)
   type 'fire' 소방서, 'police' 지구대, 'post' 우체국: 찻길 쪽 벽에 간판과 문이 붙는다
   split 아래에서 얼마 높이에 어두운 가로 띠를 두를지(0.3 = 아래에서 30%), low 그 아래층 색
   foot 맨 아래 몇 층을 base 색으로 칠할지(split 이 있는 단지만. 38판)
   type 'town' = 연립주택(brick 1층과 기둥의 벽돌색), floors 층수, roof 'solar' = 태양광 판
   walls 동마다 돌아가며 쓰는 벽 색 여러 개(있으면 wall 대신 쓴다. 39판), crown 'frame' = 옥상의 뼈대만 있는 네모 틀(39판)
   색은 선생님이 주신 드론 사진을 눈으로 보고 고른 것 */
window.COMPLEX_STYLES = [
  { match: '로렌하우스', type: 'town', wall: '#ece6d6', brick: '#a5503f', accents: ['#e9b72d'], floors: 3, roof: 'solar' },
  { match: '파크릭스', wall: '#f5f4f0', accents: ['#e3b93c'], base: '#4b4d51', tex: 'Grid', end: '#f5f4f0', split: 0.3, low: '#c4c6c8', stripe: 5, stripeW: 0.5, roof: 'solar' },
  { match: 'LH38', wall: '#f4f2ee', accents: ['#5a5c60'], base: '#a85a4a', tex: 'Grid', end: '#6a6c70' },
  { match: '파크아너스', wall: '#f1efea', accents: ['#d8bfa8', '#9a9c9e'], base: '#8f8f8f', stripe: 3, stripeW: 0.9, end: '#c2c3c4' },
  { match: '금강펜테리움6차', wall: '#f2f1ed', accents: ['#2f4f9a', '#2f4f9a', '#7a2a3a'], base: '#8a8a8a' },
  { match: '금강펜테리움7차', wall: '#eceae6', accents: ['#4d4643'], base: '#4d4643', stripe: 2, stripeW: 1.6, end: '#4d4643' },
  { match: '디에트르', wall: '#f3f2ee', accents: ['#c8553d', '#e08a4a', '#7fb0d8'], base: '#8d8d8d', tex: 'Check', stripe: 4, stripeW: 1.1 },
  { match: '신동포레경기행복주택', wall: '#f2f2ef', accents: ['#3f9aa0'], base: '#8a8f92', tex: 'Check', stripe: 3, stripeW: 1.3 },
  { match: '제일풍경채', wall: '#f3f1ec', accents: ['#e08a3c'], base: '#8c8c8c', stripe: 4, stripeW: 0.9 },
  { match: '힐스테이트동탄', wall: '#f3f2ee', accents: ['#b23a48'], base: '#8e8f93', tex: 'Check', stripe: 5, stripeW: 1.2 },
  { match: '아테라', wall: '#e9e8e4', accents: ['#8d9094'], base: '#77797c', tex: 'Check' },
  { match: '숨마데시앙', wall: '#ebeae6', accents: ['#6f7377'], base: '#6f7377', tex: 'Check' },
  { match: '행정복지센터', type: 'civic', wall: '#d2ccc3', wood: '#6b4636', accents: ['#b8493f'], floors: 3 },
  { match: '119안전센터', type: 'fire', wall: '#dedcd6', floors: 2.3 },
  { match: '지구대', type: 'police', wall: '#dcdbd7', floors: 2.3 },
  { match: '우체국', type: 'post', wall: '#a9a096', floors: 4.4 },
  { match: '화성바른초', wall: '#f3ead8', accents: ['#e9b93a', '#a8553f'], trim: '#f7f5ef' },
  { match: '바른중학교', wall: '#c9735a' },
  { match: '신동초등학교', wall: '#e09a66' },
  { match: '신동중학교', wall: '#dd9360' }
];
