# Study 설계 원칙 (인계용)

2026-12-19 · 다른 세션에 넘기기 위한 정리. 상위 설계는 `2026-11-21-site-rebuild-design.md` §8이고, 이 문서가 Study에 대해서는 더 최신이다.

---

## 1. 무엇을 위한 섹션인가

- 공부 기록을 블로그처럼 쌓는다. 단, **모든 글은 한 프로젝트의 문제를 분해(Decomp)해 가는 한 걸음**이다. "오늘 무엇을 배웠다"가 아니라 "오늘 문제의 어느 마디를 어떻게 쪼갰고, 무엇을 결정했는가"를 남긴다.
- 단위는 **큰 프로젝트 하나 > 날짜별 노트 여러 개**다.
- 처음 다룰 주제는 Palantir Foundry 공부다(공개 문서, Palantir Learning·AIP 실습, Python으로 작은 Foundry 만들기). 프로젝트 이름과 뿌리 문제는 사이트 주인이 정한다.

## 2. 지켜야 할 결정 (사이트 주인이 정함)

| 결정 | 내용 | 정한 날 |
|---|---|---|
| 비공개 | Study는 비밀번호를 넣어야 열린다. 사이트가 정적·공개라서 잠금은 **암호화**로만 한다. | 2026-11-26, 12-19 재확인 |
| 노트는 레포 밖 | 이 레포(`rainyforest-web`)는 **공개**다. 실제 노트의 원문은 레포 안에 두지 않는다. 커밋하지 않고, 레포 작업 폴더에 생성물로도 남기지 않는다. | 2026-12-19 |
| 복사해서 발행 | 노트는 레포 밖에서 쓰고, 발행할 때가 된 것만 **골라 복사**해 발행용 폴더에 넣는다. 쓰는 곳과 실시간으로 연결하지 않는다(개인 Obsidian 볼트와 자동 연결하지 않는다는 §8.5와 같은 원칙). | 2026-12-19 |
| 면접 내용 금지 | 면접 메일·질문·답·피드백은 어떤 형태로도 Study에 넣지 않는다. 면접 대비용으로 만든 분해 연습 자료(`취준/2026-H3-Palantir/R3-Decomp/` 등)도 그대로 옮기지 않는다. | §8.4 |
| 견본은 임시 | 레포의 `Foundry in Python` 견본은 화면을 보여 주려고 만든 것이다. 실제 노트가 들어오면 삭제한다. | 2026-12-19 |

## 3. 세 단계 화면

```
/study/                           목록
  ├ 프로젝트 카드: 이름 · 풀려는 질문 · 기간 · 노트 수 · 최신 글 · 묘목(노트마다 점 하나)
  └ 최신 노트: 모든 프로젝트를 섞어 날짜 내림차순 8개

/study/<project>/                 나무
  ├ 제목 · 질문 · "Decision it serves" · 노트 수 · 시작일
  ├ 줄기와 가지: 가운데 점선 줄기, 노트마다 가지 하나. 최신이 위, 맨 아래는 씨앗(시작일 + 뿌리 문제)
  │   넓은 화면은 좌우 번갈아, 좁은 화면(≤40rem)은 줄기 왼쪽 + 가지 모두 오른쪽
  │   가지 카드: 날짜 · #번호 · 제목 · 그날의 결정 · 잔가지(더한 마디 수만큼 초록 점, 최대 8)
  │   가지를 눌러야 노트로 들어간다
  └ 지금까지의 분해 전체: 마디마다 그 마디를 더한 노트의 날짜(링크)

/study/<project>/<note>/          노트
  ├ 빵 부스러기 · 제목 · 날짜 · "branch n of N" · 붙든 마디
  ├ 이 노트가 놓인 자리: 그 날짜까지의 분해 나무. 이번에 더한 마디는 new 표시, 붙든 마디는 노란 밑줄
  ├ 본문 (Markdown, GFM 표·코드)
  ├ Decided (그날의 결정) · Next (다음에 풀 마디)
  └ ← 이전 가지 · 나무로 돌아가기 · 다음 가지 →
```

시각 규칙은 사이트 전체와 같다: 어두운 바탕, 점선과 점, 줄기 색은 나무껍질(`#74695b`), 잔가지는 잎 초록(`#5f9478`), 강조는 노랑(`--snake`) 하나. 그라데이션·글로우 없음. 움직임은 넣지 않았고, 넣는다면 단순하게(통째 디졸브 수준).

## 4. 노트 형식

프로젝트마다 폴더 하나. 폴더 이름이 주소(`slug`)가 된다.

```
<STUDY_NOTES>/
  <project-slug>/
    _project.md
    2026-12-01-<짧은-제목>.md
    2026-12-05-<짧은-제목>.md
```

`_project.md`

```yaml
---
title: 프로젝트 이름
root: 뿌리 문제 (분해 나무의 꼭대기)
question: 이 프로젝트가 답하려는 질문
decision: 이 공부가 돕는 결정 (누구의, 무엇에 대한)
started: 2026-12-01
---
(선택) 프로젝트 소개 몇 줄
```

노트 `YYYY-MM-DD-<제목>.md`

```yaml
---
title: 노트 제목
date: 2026-12-05
focus: 부모 / 마디          # 오늘 붙든 마디 (첫 노트는 "")
adds:                       # 오늘 분해 나무에 더한 마디. 경로는 "부모 / 자식"
  - 부모 / 새 마디
decision: 오늘 내린 결정 한 문장
next:                       # 다음에 풀 마디
  - 부모 / 다음 마디
---
본문 (Markdown)
```

- 분해 나무는 따로 관리하지 않는다. 노트들의 `adds`를 **날짜순으로 합쳐** 빌드 때 만든다. 경로의 첫 마디는 `root`의 자식이다.
- 같은 날짜 노트가 여럿이면 파일 이름순.
- 노트 번호(#n)는 날짜순 위치다. 노트를 지우거나 끼워 넣으면 번호가 바뀐다.

## 5. 쓰기에서 발행까지

```
① 쓰기        어디서든 (개인 볼트 등). 자동 연결 없음
     │  발행할 것만 골라 손으로 복사
     ▼
② 발행용 폴더   STUDY_NOTES = 레포 밖 폴더 (예: 비공개 git 레포 또는 로컬 폴더)
     │  node build-pages.mjs  (STUDY_NOTES를 읽음)
     ▼
③ 생성 HTML    레포 밖 임시 폴더에만 생성   ← 아직 아님, 6절 1번
     │  node publish.mjs --push
     ▼
④ 암호화 발행   Study 모든 페이지를 암호문으로 gh-pages에 (비밀번호 있을 때만)
```

- 발행용 폴더의 위치는 사이트 주인이 정한다. 기록과 백업이 남도록 **비공개 git 레포**를 권한다.
- 복사본은 스냅숏이다. 원본을 고쳐도 다시 복사하기 전에는 사이트가 바뀌지 않는다. 의도한 동작이다.
- 비밀번호는 `STUDY_PASSWORD` 환경 변수나 macOS 키체인(서비스 이름 `rainyforest-study`)에서 읽는다. 어디에도 적지 않는다. 12자 이상. 사이트 주인이 직접 넣는다:
  `security add-generic-password -s rainyforest-study -a study -w`
- 비밀번호가 없으면 Study는 하나도 올라가지 않고, 메뉴의 Study는 "공사 중" 페이지를 보인다.

## 6. 지금 상태와 남은 일

**된 것** (시안, `docs/design/concept-spike/`)
- `study/pages.mjs`: `loadStudy(dir)`가 4절 형식을 읽고, `buildStudy({ projects, out, shell })`가 세 화면을 만든다. Markdown은 `micromark` + `micromark-extension-gfm`, 머리말은 `yaml`.
- `build-pages.mjs`: `STUDY_NOTES`가 있으면 그 폴더, 없으면 `study/sample/`을 읽는다.
- `study/sample/foundry-in-python/`: 견본. 모든 페이지에 "Example … Not a real study log" 표시. 나중에 삭제.
- `publish.mjs`: 비밀번호가 있으면 `study/notes.html` **한 장만** 암호화해 `study/index.html` 자리에 잠금 화면과 함께 올린다(PBKDF2-SHA256 60만 회 → AES-GCM 256, 페이지마다 새 salt·iv).

**남은 일** (순서대로)
1. **생성물을 레포 밖으로.** 지금 `build-pages.mjs`는 Study 페이지를 `concept-spike/study/` 안에 쓴다. 견본이라 괜찮지만, `STUDY_NOTES`가 실제 노트를 가리키면 평문 HTML이 공개 레포 작업 폴더에 생긴다. `STUDY_NOTES`가 설정되면 레포 밖 임시 폴더에 쓰도록 바꾸고, 안전장치로 `concept-spike/study/*/`(견본 폴더 제외)를 `.gitignore`에 넣는다.
2. **모든 페이지 암호화.** 목록·나무·노트 전부를 같은 열쇠로 암호화한다. 빌드 한 번에 salt 하나로 열쇠를 만들고, 페이지마다 iv만 새로. 한 번 비밀번호를 넣으면 같은 탭 안에서는 다시 묻지 않도록 열쇠를 `sessionStorage`에 둔다(비밀번호 자체는 두지 않는다). 잘못된 비밀번호, `sessionStorage`가 막힌 환경에서도 잠금 화면으로 돌아오게.
3. **링크 점검.** 암호화 전 평문 기준으로 `check-links.mjs`를 돌리고, 암호화된 페이지끼리의 링크가 살아 있는지 확인한다.
4. **견본 삭제.** 실제 첫 프로젝트가 들어오면 `study/sample/`과 그 생성물을 지운다(이 저장소의 `build-pages.mjs` 기본 경로도 함께).
5. (나중) 한국어판. 설명글처럼 `ko/`에 둘지는 정하지 않았다.

## 6.1 첫 실제 프로젝트: Python (2026-12-29)

- **노트 폴더:** `~/Desktop/github/study-notes/` (레포 밖, 아직 git 아님). 프로젝트 `python-1d1ps/`. 원본은 공개 레포 `RainyForest23/1D1PS`(LeetHub가 GitHub에 먼저 올리므로 로컬은 pull 해서 읽는다). 하루에 노트 하나, 영어(영어 코딩 인터뷰 대비).
- **목적 (본인):** 문제를 풀며 떠올린 여러 풀이와 그 판단을 남겨, 문제마다의 분해(Decomp)를 구조로 남긴다. 그래서 이 프로젝트의 중심은 개념 사전이 아니라 **문제 안의 분해 나무**다: 조건 → 후보 풀이(아이디어, 비용, 판정, 버린 이유) → 남은 길.
- **노트 머리말:** `problems[]`마다 `platform, number, title, level, link, code, help(도움 수준), conditions, candidates[{id, parent?, label, cost, verdict(accepted / dropped / timeout / wrong / error / open / idea — 화면에는 accepted, dropped, timed out, wrong answer, error, not tried로 쓴다. 약어를 만들어 쓰지 않는다), result, why, snag}]`. 본문은 문제마다 `## ` 제목 하나와 그 아래 다섯 항목(Approach / Algorithms, data structures, syntax / Code / What I learned). 본문의 `## ` 순서가 `problems[]` 순서와 맞아야 한다.
- **기록 보존:** 주석 문장은 원문 그대로(철자 포함). 코드 블록은 원래 코드를 주석까지 그대로 옮기고, 주석 속 설명 문장은 해당 항목에 한 번 더 둔다. AI가 쓴 줄(조건 정리, 시도하지 않은 후보, Review)은 `[Draft]`.
- **분해 나무 화면:** 기본은 한 줄씩(번호, 후보 이름, 판정 표시). 비용·결과·버린 이유는 그 줄에 마우스를 올리거나 누르거나 키보드로 갈 때만 뜬다(2026-12-29 본인 요청: 정보가 너무 많음).
- **온톨로지는 미룸:** Tool·Technique·Pitfall 사전은 2주 써 본 뒤, 실제로 그런 질문을 던지게 되면 객체로 올린다. 떠올릴 신호와 정의는 AI가 쓰지 않는다.
- **빌드:** `STUDY_NOTES`를 주면 Study 페이지를 레포 밖(`STUDY_OUT`, 기본은 시스템 임시 폴더의 `rainyforest-study/`)에 쓴다. 레포 안을 가리키면 빌드가 멈춘다. `.gitignore`가 견본 말고는 `study/*/`를 막는다. (6절 남은 일 1번 해결)

## 6.2 영역별 비밀번호 발행 (2026-12-29, 구현·브라우저 확인 완료)

- **방식:** 노트 원문은 로컬에만. 발행할 때 페이지를 레포 밖 임시 폴더에 빌드하고, 영역(프로젝트)마다 그 영역의 비밀번호로 만든 열쇠로 페이지 전체를 암호화해 올린다. 읽는 사람이 비밀번호를 넣으면 브라우저 안에서 풀린다(PBKDF2-SHA256 60만 회 → AES-GCM 256, 영역마다 salt 하나, 페이지마다 iv). 비밀번호는 어디로도 보내지 않는다.
- **비밀번호:** 영역마다 `STUDY_PASSWORD_<SLUG>` 또는 키체인 `rainyforest-study/<slug>`(예: `security add-generic-password -s rainyforest-study/python-1d1ps -a study -w`). 12자 이상. 비밀번호가 없는 영역은 올라가지 않는다. 어느 영역에도 없으면 Study는 "공사 중" 그대로다.
- **한 번 열면:** 그 영역의 열쇠(비밀번호 아님)를 탭의 `sessionStorage`에 두어, 같은 탭에서는 그 영역의 다른 페이지를 다시 묻지 않는다. 틀린 비밀번호는 저장되지 않는다.
- **공개되는 것:** Study 목록(영역마다 잠긴 카드, `_project.md`에 `listed: false`면 이름도 숨김), 잠금 화면, 페이지 수와 크기. **주소**는 비밀번호에서 만든 무작위 문자열(`study/<12자>/<12자>/`)이라 주제가 드러나지 않는다. 비밀번호를 바꾸면 주소도 바뀐다.
- **잠금 문구 (2026-12-29 본인 확정):** 영역의 `_project.md`에 `lock:`(줄마다 한 항목). Python 영역은 "Shh. The snake is learning Python. / It's a little shy about its notes. Whisper the password." 기본값은 "Shh. The snake is studying. / …". 입력칸 placeholder `pssst…`, 버튼 `Slither in`, 틀리면 `Hiss! Wrong password.`, 두 번째부터 `Hisss! Still wrong.`, 맞으면 `Yesss. Come on in.`(잠깐 보인 뒤 열림). 뱀 소리(s)로만 맞춰 따로 풀이할 필요가 없게. 목록 카드는 `Locked · shh`.
- **입력 애니메이션 (2026-12-29 본인 선택: 1안):** 비밀번호 칸의 가려진 글자 대신 점 뱀을 그린다. 한 글자에 한 마디가 붙되 붙을 때 움직이지 않고 길어지기만 한다(칸에 들어갈 만큼까지). 머리가 3.4초마다 혀를 날름. 틀리면 뱀이 움찔 물러나며 짧게 흔들리고, 맞으면 "Yesss. Come on in." 뒤 뱀이 버튼 쪽으로 스르륵 사라지고 잠금 화면이 디졸브, 열린 페이지가 디졸브로 나타난다. 라이브러리 없이 CSS 몇 줄과 스크립트 몇 줄. 움직임 줄이기 설정에서는 모두 멈춘다.
- **비밀번호 바꾸기:** 키체인 항목을 고치고(`security add-generic-password -U -s rainyforest-study/<slug> -a study -w`) 다시 발행하면 된다. 발행할 때마다 새 salt로 전부 다시 암호화하므로 따로 할 일은 없다. 주소가 비밀번호에서 나오므로 주소도 바뀐다. 누군가 예전 암호문을 저장해 뒀다면 예전 비밀번호로 여전히 열린다.
- **안전장치:** 발행 폴더에 읽을 수 있는 Study 페이지(노트 본문의 표식)가 하나라도 있으면 발행이 멈춘다. 암호문 안의 링크도 발행 주소로 다시 써서 확인한다.
- **한계:** 이미 연 사람은 내용을 가질 수 있다(권한 회수 불가). 비밀번호 강도가 곧 보안이다. 특정한 사람에게만 열 영역은 도메인을 Cloudflare로 옮긴 뒤 Cloudflare Access로 바꾸는 것을 검토한다.
- 코드: `concept-spike/study/publish-study.mjs`, `publish.mjs`가 부른다.

## 7. 확인 방법

- 견본으로 보기: `cd docs/design/concept-spike && node build-pages.mjs && open study/notes.html`
- 실제 노트로 보기(로컬): `STUDY_NOTES=<레포 밖 폴더> node build-pages.mjs` (6절 1번 전까지는 생성물이 레포 안에 생기므로 커밋 전에 지울 것)
- 발행 전: `git status`에 실제 노트 내용이 든 파일이 없어야 한다. `grep -r "<실제 노트의 특정 문장>" docs/`가 비어 있어야 한다.
- 발행 후: 미리보기 주소의 `/study/`가 잠금 화면이고, 페이지 소스에 노트 문장이 평문으로 없어야 한다.

## 8. 하지 말 것

- 실제 노트, 그 HTML, 그 일부를 이 레포에 커밋하지 않는다.
- 비밀번호를 파일·커밋·대화·로그에 적지 않는다.
- 면접 관련 내용, 면접 대비 자료를 Study에 넣지 않는다.
- 개인 볼트와 자동 동기화를 만들지 않는다(복사는 사람이 한다).
- 회사(Hiconsy, 시대인재) 자료의 공개 규칙(§3)은 Study에도 그대로 적용된다.
