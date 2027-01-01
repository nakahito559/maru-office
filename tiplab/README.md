# 🔬 1분 꿀팁 연구소 · 링크 모음

「1분 꿀팁 연구소」(`@1min_tiplab_kr`) 전용 링크 모음(Link-in-Bio) 페이지입니다.
유튜브 쇼츠·틱톡은 설명란·고정댓글의 URL이 클릭되지 않기 때문에, **채널 프로필 링크 1개**에서 시청자가 번호(`#D1`, `#A13`, `#C1` 등)나 검색어로 상품·제휴 링크를 바로 찾아 누를 수 있게 만든 모바일 최적화 정적 페이지입니다.

- 배포 주소: **https://nakahito559.github.io/maru-office/tiplab/**
- 위치: `maru-office` 저장소의 `tiplab/` 폴더 (마루 비서실 본체와 분리, `gh-pages` 브랜치로도 같은 내용 푸시)
- 데이터: [`items.json`](./items.json) — 이 파일만 고쳐 푸시하면 페이지에 바로 반영됩니다.

## 파일 구성

| 파일 | 역할 |
| --- | --- |
| `index.html` | 페이지 뼈대 (헤더·제휴 고지·상단 프로모션 배너·검색·필터 탭·목록·푸터) |
| `styles.css` | 모바일 퍼스트 스타일 (화이트 + 소프트 블루/코랄, 다크모드 대응) |
| `app.js` | `items.json` 로드, 필터 탭, 번호 검색, 카드 렌더링 |
| `items.json` | 채널 정보·카테고리·링크 카드 데이터 |
| `favicon.svg` | 사이트 아이콘 |

모든 경로는 상대 경로(`items.json`, `styles.css`, `app.js`, `favicon.svg`)라 `/maru-office/tiplab/` 하위에서 그대로 동작합니다.

## items.json 구조

```jsonc
{
  "updatedAt": "2027-01-02",          // 푸터에 "최종 업데이트 2027.01.02"로 표시
  "profile": {
    "name": "1분 꿀팁 연구소",
    "handle": "@1min_tiplab_kr",
    "tagline": "한 줄 소개",
    "disclosure": "제휴 대가성 고지 문구"
  },
  "featured": {                        // (선택) 헤더 아래 상단 강조 배너 — 누르면 해당 카테고리로 이동
    "cat": "diary",
    "badge": "한정 할인",
    "text": "Studio Soon 감성 다이어리 3종 · 1/31까지 43% 할인",
    "cta": "보러가기"
  },
  "categories": [                      // 탭 순서 = 배열 순서. id는 item.cat과 연결
    { "id": "all", "label": "전체", "desc": "" },
    { "id": "tip", "label": "🍯 꿀팁 추천템", "desc": "섹션 설명" },
    { "id": "diary", "label": "✨ 감성 다이어리·굿노트", "desc": "섹션 설명" },
    { "id": "channel", "label": "🔗 채널 바로가기", "desc": "섹션 설명" }
  ],
  "items": [
    {
      "id": "A13",                     // 번호 배지 (#A13). 검색은 # 유무·대소문자 무관
      "cat": "tip",                    // categories의 id 중 하나
      "title": "상품/링크 이름",
      "note": "쓰레드 16호 소개 · 알리익스프레스",  // 작은 설명 줄
      "partner": "알리 제휴",          // (선택) 제휴 배지 — 제휴 링크에만 표시
      "price": { "now": "3,900원", "was": "6,900원" }, // (선택) 가격 표시
      "chip": "1/31까지 43% 할인",     // (선택) 강조 칩
      "url": "https://..."             // 실제 동작하는 URL만
    }
  ]
}
```

> `items.json`은 JSON이므로 주석(`//`)을 넣을 수 없습니다. 이 README를 구조 문서로 사용하세요.

### 새 회차·상품 추가 (1줄 요약)

`items.json`의 `items` 배열에 객체 하나를 추가하고 `updatedAt`을 고친 뒤 커밋·푸시하면 끝입니다.

```json
{
  "id": "A21",
  "cat": "tip",
  "title": "상품 이름",
  "note": "쓰레드 17호 소개 · 알리익스프레스",
  "partner": "알리 제휴",
  "url": "https://s.click.aliexpress.com/e/..."
}
```

### 네이버 쇼핑 커넥트 링크 추가 (발급 후)

개별 링크가 아직 없어서 지금은 비워 두었습니다. 나중에 발급되면 `url`만 실제 링크로 바꿔 아래처럼 **한 항목** 추가하면 됩니다. (제휴 배지를 꼭 붙여 주세요.)

```json
{
  "id": "N1",
  "cat": "tip",
  "title": "상품 이름",
  "note": "네이버 쇼핑 커넥트 · 유튜브 N호 소개",
  "partner": "네이버 쇼핑 제휴",
  "url": "발급받은 실제 링크"
}
```

- 지금 `tip` 카테고리에 들어 있는 알리익스프레스 링크는 모두 실제 발급 링크이며, 가짜·임시 URL은 넣지 않습니다.
- `note`가 "소개 예정"인 항목은 아직 쓰레드에 게시 전인 예비 큐입니다. 게시되면 `"쓰레드 N호 소개"`로 바꿔 주세요.
- 가격·할인 문구(`price`, `chip`)는 판매처 사정에 따라 달라지므로 바뀌면 함께 고쳐 주세요.

## 배포

저장소 루트의 `deploy.sh`가 `main`과 `main:gh-pages`를 함께 푸시합니다. (`gh-pages`가 GitHub Pages 소스)

```bash
cd maru-office
git add tiplab && git commit -m "tiplab: 링크 모음 페이지 추가/수정"
./deploy.sh
```

## 확인

- `curl -sI https://nakahito559.github.io/maru-office/tiplab/` → `HTTP/2 200`
- `curl -sI https://nakahito559.github.io/maru-office/tiplab/items.json` → `HTTP/2 200`
- 직접 번호로 찾기: `https://nakahito559.github.io/maru-office/tiplab/#A13` (해시가 카드 id와 일치하면 자동 검색)
