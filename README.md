# Tidy Drawer v8.6.0

Vite + React + TypeScript 기반의 서랍 정리 퍼즐 게임 전체 프로젝트.

## v8.6 고화질 이중 시점 아이템

- 서랍 안: 12종 모두 실제로 위에서 내려다본 탑뷰 PNG 사용
- 보관함/스테이지 안내: 기존 제품 사진 구도 그대로 사용
- 양쪽 모두 1254×1254 원본을 사용하고 저화질 512px WebP 확대를 제거
- 탑뷰 비율에 맞춰 양말·열쇠·향수·립스틱 등의 실제 가로세로 크기를 재조정
- PWA 캐시를 교체해 이전 저화질 아이템이 남지 않도록 처리

## v8.5 실물 사진 모드

- 양말, 열쇠, 안경, 지갑, 머그잔, 향수, 빗, 책, 화분, 리모컨, 립스틱, 액세서리 12종을 투명 배경 실물 사진 자산으로 교체했다.
- 게임판뿐 아니라 보관함과 새 아이템 안내에서도 동일한 실물 사진을 사용한다.
- walnut / oak / cream / sage / rose / charcoal 6개 테마마다 위에서 촬영한 빈 실제 서랍 사진을 적용했다.
- 사용자가 원한 대로 CSS 3D 카메라·두께 면·원근 회전은 활성 렌더러에서 제거하고, 평평하고 선명한 사진 합성 방식으로 바꿨다.
- 물건 사진은 512px 투명 WebP, 서랍 사진은 768px WebP로 최적화해 18개 전체 자산이 약 0.5MB 수준이다.
- 기존 94%~114% 크기 편차와 약 19% 확대는 유지하며, 논리 좌표·겹침·터치 영역·5겹 판정·안전 풀이 순서는 전혀 바꾸지 않았다.
- 새 사진 자산은 PWA 앱 셸에 포함되어 첫 설치 후 오프라인에서도 표시된다.

## v8.4 CSS 3D 전환 (v8.5에서 사진 모드로 대체)

- v8.4에서는 기존 SVG 한 장에 그림자와 기울기만 주던 2.5D 표현을 CSS 3D 장면으로 교체했다.
- 서랍 바닥, 뒤쪽 벽, 좌우 벽, 앞턱, 손잡이가 서로 다른 Z축 면을 사용해 카메라 원근에 따라 깊이가 보인다.
- 각 물건은 앞면 1장과 모양을 그대로 따르는 두께 면 3장, 바닥 접촉 그림자로 구성된다.
- 물건마다 두께·X/Y 기울기가 다르고, 실제 5겹의 `layer` 값이 화면의 Z축 높이에도 반영된다.
- 마우스·펜에서는 시선과 광원이 부드럽게 따라오며, 터치에서는 안정적인 기본 카메라를 유지한다.
- 선택 가능 물건은 떠오르고, 누르는 순간 서랍 쪽으로 내려가며, 막힌 물건·힌트·엑스레이 효과도 3D 모델에 맞게 다시 연결했다.
- 94%~114% 크기 편차와 약 19% 확대, 논리 좌표·겹침·터치 영역·안전 풀이 순서는 그대로 유지한다.
- WebGL 라이브러리를 추가하지 않아 기존 Bolt/Vite/PWA 구조와 모바일 로딩 무게를 유지한다.

## v8.3.1 튜토리얼 멈춤 수정

- 첫 실행의 `기본 서랍을 열어볼게요` 장면이 내부 200ms 게임 시계 재렌더 때문에 영원히 초기화되던 문제를 수정했다.
- 서랍 열기 완료 타이머를 부모 렌더와 분리해 일반 스테이지와 튜토리얼 모두 정확히 한 번만 완료된다.
- 모바일/PWA에서 타이머가 지연되는 경우에도 빠져나올 수 있도록 `바로 열기` 버튼을 추가했다.
- 튜토리얼 서랍 연출 중에는 내부 플레이 시간을 일시정지한다.
- 기존 저장 데이터·닉네임·스테이지 진행도·개인/가족 리그에는 변경이 없다.

## v8.3 가족 온라인 리그

- 기존 개인 AI 리그를 그대로 보존하면서 `가족 온라인` 모드를 추가했다.
- 가족방은 최대 2명이며, 혼자일 때 `나 + AI 49명`, 엄마가 참가하면 `나 + 엄마 + AI 48명`으로 항상 50명을 유지한다.
- 방장이 만든 6자리 초대 코드만 입력하면 별도 이메일·비밀번호 없이 기기별 익명 참가자로 연결된다.
- 가족방 생성 시 둘 다 0점에서 시작하는 새로운 24시간 시즌과 동일한 AI 봇 스냅샷을 공유한다.
- 스테이지별 최고 별점만 서버에서 누적하므로 같은 레벨 반복 클리어로 점수를 중복 획득할 수 없다.
- 연결이 끊기면 별점 전송을 기기에 대기시키고 재연결 시 다시 전송한다. 순위표는 약 15초마다 갱신된다.
- 나와 가족의 행을 서로 다른 색으로 고정 표시하고, 점수 차이·순위 차이·동점을 바로 알려준다.
- 기존 AI의 독립 점수, 초반질주·꾸준형·막판추격, 추월·재추월 계산은 변경하지 않았다.
- 실제 폰끼리 연결하려면 `FAMILY-ONLINE-SETUP.md`의 Bolt/Supabase 설정을 한 번 적용한다.

## v8.2 리그 엠블럼 복구

- 일반 트로피 아이콘을 실제 현재 티어 엠블럼으로 교체했다.
- 아이언 / 브론즈 / 실버 / 골드 / 플래티넘 / 다이아몬드 / 마스터 / 챌린저가 서로 다른 중앙 문양과 금속 색을 사용한다.
- I / II / III 디비전과 한국어 티어 이름을 엠블럼 자체와 헤더 양쪽에 명확하게 표시한다.
- 기존 AI 49명의 초반질주·꾸준형·막판추격, 추월·재추월 계산과 24시간 시즌 밸런스는 변경하지 않았다.
- 리그가 높아질수록 봇 목표 점수가 상승하고, 후반 스테이지일수록 아이템·깊이·서랍·난이도가 상승하는 기존 곡선을 자동 검증한다.

## v8.1 가독성 개선

- 서랍 속 물건의 기본 표시 크기를 약 19% 키웠다.
- 같은 종류라도 물건마다 94%~114%의 안정적인 크기 편차가 적용된다.
- 안경·빗·지갑처럼 원래 넓은 물건과 열쇠·립스틱처럼 작은 물건의 비율 차이를 유지한다.
- 크기 변화는 화면 표시 전용이라 겹침 판정, 선택 순서, 500레벨 안전 풀이에는 영향을 주지 않는다.
- 보관함에 들어간 아이콘도 82%에서 89%로 확대했다.

## v8 핵심 변경

- 모든 물건 SVG에 림 라이트와 재질 명암을 더했고, v8.4에서 앞면·두께 면을 분리한 CSS 3D 모델로 확장했다.
- Level 4부터 반짝이는 스킬 마크가 붙은 일반 물건이 등장한다.
- 스킬 물건도 원래 종류 그대로 보관함에 들어가므로 3개 매칭과 안전 풀이 순서는 변하지 않는다.
- 기존 버튼 스킬을 재사용하지 않고 전용 효과 네 가지를 새로 만들었다.
- 발동 효과: 시간 15초 되감기 / 6초 엑스레이 투시 / 정리 자석으로 짝 끌어오기 / 이번 판 보관함 +1칸.
- 상단에 별 하락까지 남은 시간을 보여주는 게이지가 추가되며, 시간 되감기 발동 시 게이지가 실제로 차오르고 안내 배지가 표시된다.
- Level 4~80은 1개, 81~249는 2개, 250~500은 3개의 스킬 물건이 등장한다.
- 되돌리기로 같은 스킬 물건을 반복 파밍할 수 없도록 한 번만 발동한다.
- PWA 캐시 버전을 갱신해 배포 시 v8 화면과 로직이 즉시 적용된다.

## v4 핵심 변경

- 500개 스테이지의 장기 난이도 곡선을 재설계했다.
- 아이템 수가 무조건 증가하지 않고, 증가/유지/감소를 섞은 '호흡 있는' 난이도 구조로 변경했다.
- 한 스테이지 사이 아이템 수 변화는 최대 6개 수준으로 제한해 갑작스러운 난이도 출렁임을 줄였다.
- Level 2부터 모든 일반 스테이지에 실제 겹침이 존재한다.
- 아래 물건은 논리 좌표를 바꾸지 않고 화면에서 부채처럼 여러 방향으로 삐져나오게 해 읽을 수 있다.
- 7종의 서랍 형태와 6종의 재질/색 테마가 진행에 따라 해금되고 다시 섞여 등장한다.
- 서랍 형태: classic / wide / compact / tall / vanity / deep / panorama.
- 스테이지 성격: 새 감각 / 연습 / 흐름 / 정밀 / 도전 / 숨 고르기.
- 스테이지마다 '이번에 연습할 감각'을 짧게 표시한다.
- 스킬은 전역 보유량이며 스테이지 시작 때 리셋되지 않는다.
- 3스테이지마다 되돌리기 / 힌트 / 스왑 중 하나를 +1 선택한다.
- AI 리그, 순위 추월 애니메이션, 24시간 시즌 구조는 유지된다.

## 실행

```bash
npm install
npm run dev
```

## StackBlitz / Bolt에 넣기

압축을 푼 뒤 프로젝트 폴더 안의 `src`, `public`, `package.json`, `vite.config.ts` 등 전체 내용을 StackBlitz 프로젝트 최상단에 덮어쓴다.
그 후 `npm install`, `npm run dev`로 확인하고 `Open in bolt.new`를 누르면 된다.

자세한 설계 기준은 `DESIGN.md`, 검증 내용은 `VALIDATION.md`, 가족 온라인 연결은 `FAMILY-ONLINE-SETUP.md` 참고.

## v5 — first-launch nickname setup
- On the very first launch, the game now opens with a dedicated nickname setup screen before the tutorial.
- Nicknames are 1–12 characters and are used immediately in league rankings and rank-climb animations.
- The choice is persisted. The setup screen does not reappear on normal launches.
- Nicknames can still be edited later in Settings.
- A full progress reset also resets nickname setup, so a new player is asked again.
- Existing v4 saves with a custom nickname migrate without forcing the setup screen; untouched/default v4 saves are asked once.


## PWA / Android 홈 화면 설치
이 버전은 PWA를 지원합니다. `public/manifest.webmanifest`, `public/sw.js`, 앱 아이콘과 홈 화면 설치 버튼이 포함되어 있습니다. 배포 후 안드로이드 Chrome에서 설치할 수 있습니다. 자세한 순서는 `PWA-설치방법.md`를 참고하세요.

## v7 gameplay expansion

This revision adds the second-pass systems discussed after the first playable build:

- Time-based stars: stages begin at 3 stars and fall to 2 / 1 as active play time passes. There is no hard time-out loss.
- Timer pauses during drawer-opening intros, one-time feature explanations, and while the page is hidden.
- Item variety unlocks one type every 30 levels (3 initial types, up to all 12).
- Physical piles are capped at 5 objects. Level 41 introduces 4-layer reading; Level 81 introduces the 5-layer cap.
- Multi-drawer stages begin at Level 45. Only one drawer is open at a time; the five-slot tray persists while switching drawers. Three-drawer challenge stages begin later.
- New mechanics show a short one-time explanation card before their first use.
- Object SVGs use gradients, material highlights and softer physical shadows for a less flat illustration look.
- League pacing is slower: AI rivals begin with a wider independent score field, continue scoring over time, and can overtake each other or the player. Live ranking rows show recent up/down movement.
- Existing v5 saves migrate to the new save key; legacy league bot targets are rebalanced without deleting stage/skill/nickname progress.
- PWA cache version is bumped so deployed updates replace stale cached assets, and the custom Tidy Drawer app icons are included.
