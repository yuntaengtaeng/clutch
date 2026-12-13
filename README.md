<h1 align="center">Clutch</h1>

<p align="center"><a href="https://yuntaengtaeng.github.io/clutch/"><b>브라우저에서 눌러 보기</b></a> · <a href="https://github.com/yuntaengtaeng/clutch/releases/latest">설치</a></p>

VS Code를 떠나지 않고 프로젝트 전환, 자주 쓰는 명령, 로컬 서버, Claude Code 세션을 한 곳에서 다루는 개인용 익스텐션입니다. 오른쪽 보조 사이드바에 패널로 뜹니다.

macOS와 Windows를 지원합니다. 마켓플레이스에는 올리지 않고 `.vsix`로 설치합니다.

<img src="docs/demo.gif" alt="Clutch 패널과 덱 세팅하기 데모 (예시 데이터)">

[데모 페이지](https://yuntaengtaeng.github.io/clutch/)에서 같은 화면을 직접 눌러 볼 수 있습니다. 예시 데이터로 동작하고, 실제 확장이 하는 일은 아래쪽 안내 문구로 보여 줍니다.

## 기능

| 섹션     | 내용                                                                                                                                                                            |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 프로젝트 | 카테고리 칩과 프로젝트 카드. 클릭하면 열린 창으로 이동하고 없으면 새 창, Ctrl/Cmd+클릭은 현재 창. 우클릭으로 이름, 카테고리 변경, 폴더 다시 연결, 제거                          |
| 세션     | 이 창의 터미널에서 실행 중인 Claude Code 세션 상태(작업 중, 입력 대기, 완료). 입력 대기가 되면 패널 배너, 상태바, 알림으로 알리고 누르면 그 터미널로 이동. 우클릭으로 세션 종료 |
| 덱       | 모든 프로젝트에 보이는 개인 덱과 열린 폴더 전용 프로젝트 덱. 헤더 `+`로 버튼 추가, 우클릭으로 제거                                                                              |
| 서버     | 리스닝 중인 개발 서버 포트 목록과 열기, 종료. 패널이 보이는 동안 5초마다 갱신                                                                                                   |
| MCP      | `claude mcp list` 기준 MCP 서버를 출처별로 접어서 표시하고 연결 상태를 함께 보여 줌. 행을 누르면 설정 파일을 엶                                                                 |
| 환경     | 설치 도구(macOS는 brew, Windows는 winget, 공통으로 npm 글로벌)와 `~/.claude`의 스킬, 커맨드, 에이전트 목록                                                                      |

그 밖의 기능:

- **터미널 이름**: 직접 연 터미널에서 실행한 명령에 따라 이름을 붙입니다(예: `yarn start` → `metro`). claude 세션 터미널과 수동으로 지은 이름은 건드리지 않습니다.
- **Git 모드**: 덱의 Git 버튼으로 소스 컨트롤과 변경 사항 diff 배치로 바꿉니다. Git 모드 중에는 버튼이 `돌아가기`로 바뀌고, 누르면 Git 모드에서 열린 diff 탭을 닫고 보던 파일로 돌아옵니다.
- **덱 편집**: 덱 헤더의 `+`를 누르면 Clutch가 준비한 버튼(Claude, Git, package.json 스크립트, 디바이스, 파일)이나 직접 입력한 명령을 고르고, 개인 덱과 프로젝트 덱 중 저장할 곳을 고릅니다. 프로젝트 덱은 폴더마다 따로 저장되고 설정 동기화에 포함되지 않습니다. 버튼을 끌어 같은 덱 안에서 순서를 바꾸고, 우클릭하면 덱에서 뺄 수 있습니다. 처음 설치하면 에디터 탭에 `덱 세팅하기`가 열려 모든 프로젝트에 쓸 버튼(개인 덱)과 열린 프로젝트의 package.json 스크립트(프로젝트 덱)를 한 번에 고를 수 있고, 명령 팔레트의 `Clutch: 덱 세팅하기`로 다시 열 수 있습니다.
- **스크립트 버튼**: 스크립트 이름만 저장하고 lockfile에 맞는 패키지 매니저로 실행합니다. 신뢰하지 않은 작업 영역이거나 열린 프로젝트에 그 스크립트가 없으면 비활성이고, 마우스를 올리면 실제 명령이 보입니다.
- **상태바**: 서버, MCP, Claude 세션 수를 요약하고 누르면 패널을 엽니다.
- **리버스**: 코드가 왜 이렇게 됐는지 줄 아래에 펼쳐 보여 줍니다. 단축키 `Ctrl+Alt+R`(macOS `Cmd+Alt+R`), 에디터 우클릭, hover 맨 아래 `R 리버스` 링크로 부릅니다. hover 위쪽에는 마우스 아래 심볼에 걸린 결정 기록(질문, 결정, 출처, 날짜, 최근 3개와 "외 N개")이 바로 보이고, 모델은 부르지 않습니다. 심볼 없이 파일에만 걸린 결정은 hover 대신 파일 맨 위 CodeLens와 리버스에서 봅니다. git blame(공백 무시, 옮긴 줄 추적, `.git-blame-ignore-revs`가 있으면 그 커밋 건너뜀), PR(`gh`가 있으면), 커밋과 PR 글의 이슈 키, 결정 기록, 그 심볼을 쓰는 테스트 순서로 찾고, 근거가 없으면 짐작하지 않고 "기록 없음"이라고 씁니다. 한 번 찾은 결과는 다시 씁니다: blame은 코드가 바뀌었을 수 있어 매번 새로 보고, 커밋에 연결된 PR은 커밋마다, 기어 요약은 근거가 글자 하나까지 같을 때만 globalStorage `reverse/` 폴더(`prs.json`, `summaries.json`, 각각 최근 500개)에서 꺼내 씁니다. 못 찾은 PR과 `gh` 실패는 저장하지 않습니다. 결정 기록은 승인된 계획 판의 결정 사항과 기어에게 부탁해 남긴 기록(아래 기록 부탁하기)이 쌓입니다. 결정 기록이 있는 파일과 심볼 위에는 CodeLens가 뜨고, `Clutch: 결정 기록 내보내기`, `가져오기`로 파일 하나로 주고받습니다(가져온 기록에는 작성자 표시).
- **기어**: 패널의 한 줄 조력자입니다. 얼굴과 한 문장으로 지금 상태를 보여 주고, 누르면 기어와 대화하는 시트가 열립니다. 알림, 일, 지식, 기억은 시트 머리의 기록 아이콘을 눌렀을 때만 보입니다. 새 계획 판이 오면 그 계획과 관련 있어 보이는 지난 결정을 코드로 찾아(토큰 없이) 계획 탭에 붙이고, 있으면 Sonnet이 부딪히는 곳이 있는지 의견을 냅니다. 리버스 결과 위에 Haiku 한 줄 요약을 얹고, 창을 3분 넘게 떠났다 돌아오면 그사이 상태가 바뀐 세션을 "다녀오신 사이 N가지 있었어요" 알림으로 모읍니다(모델 없이). 다녀오신 사이와 소식 알림은 시트를 열어 본 뒤 닫으면, 계획 충돌 알림은 계획에서 보기(시프트 계획 탭을 엶)를 누르거나 새 판이 오거나 승인되면 닫히고, `확인했어요`는 언제든 닫습니다(작업은 되돌리지 않음). 대화는 메신저처럼 연달아 온 말을 묶고 시각과 날짜 구분선을 보여 주며, 입력창은 Enter로 보내고 Shift+Enter로 줄을 바꿉니다. 기어는 내 `claude`를 `claude -p`로 격리해 부르므로 인증과 요금이 내 claude와 같고, 오늘 쓴 토큰을 시트 아래에 보여 줍니다. 기록은 globalStorage `gear/` 폴더에 남습니다.
  - **소식 챙기기**: 설정에서 고른 시각마다 한 번, 고른 곳(유저 MCP 서버나 claude.ai 커넥터, 예: Slack, Atlassian)에서 지난 회차 이후 새로 생긴 것 중 직접 챙길 것만 모아 알림으로 남깁니다. 나에게 온 것(멘션, DM, 내가 글을 남긴 스레드의 새 답글, 나에게 온 메일)을 먼저 찾고, 그다음 최근 7일 작업과 관련된 소식을 찾습니다. 기간 조건을 붙인 검색으로 좁힌 뒤 걸린 것 중 중요한 것만 원문을 읽고, 이미 답한 것, 이미 알린 것, 광고와 자동 알림은 뺍니다. 없으면 조용합니다. 고른 곳의 도구는 서버 단위로 모두 허용합니다. 여러 창이 열려 있어도 한 번만 돕니다.
  - **기록 부탁하기**: 시트 입력창 위에 마지막으로 보던 에디터 위치가 첨부 칩(예: `payment.ts › retryPay`)으로 붙고, 누르면 이번에는 보내지 않습니다. 위치를 보내면 기어가 커서 주변 코드와 그 파일, 심볼에 걸린 결정 기록을 함께 봅니다. 에디터 hover 맨 아래나 리버스 "기록 없음" 끝의 `기어에게 기록`을 누르면 그 줄이 첨부 위치가 되고(다음 커서 이동 전까지) 패널의 기어 시트가 대화 화면으로 열려 바로 입력할 수 있습니다. 기어를 끄면 이 링크는 보이지 않습니다. "남겨 줘", "기억해 줘"처럼 부탁하면 기어가 제목과 결정 한 줄로 정리한 확인 카드를 띄우고, `기록`을 누르면 코드에 대한 사실은 결정 기록(`내 기록`, CodeLens와 계획 검토에 쓰임)에, `기억`을 누르면 기어가 나를 대하는 방식은 기억에 남깁니다. 코드에 대한 기록은 위치를 첨부해야 하고, 묻기만 하면 카드가 뜨지 않습니다. 답은 `claude -p --json-schema`의 구조화된 답으로 받습니다. 기어를 끄면 새 기록은 남지 않고, 시트 기록의 `지식` 탭에서 결정 기록을 새것부터 보고 누르면 그 파일을 엽니다.
  - **맡기기**: 기어 시트 `일` 탭에 맡길 일을 적으면 기어가 worktree 이름과 첫 입력을 추천합니다. 터미널 열기를 누르면 `claude -w <이름>` 터미널이 열립니다. 추천 첫 입력은 일 목록에 적혀 있어 필요하면 복사해 씁니다.
  - **대화 속 활동**: Clutch에서 일어난 일이 대화 사이에 작은 가운데 줄로 남고, 누르면 그 자리로 갑니다. 리버스를 열면 `R 리버스 · payment.ts › retryPay`와 이어서 기어 요약(없으면 "이 줄은 기록이 없어요")이 남고 누르면 그 줄의 리버스를 다시 엽니다. 맡긴 일은 `일` 탭, 계획 검토는 의견 한 줄과 함께 그 세션의 시프트 계획 탭, 승인된 계획의 결정이 결정 기록에 쌓이면 "계획 승인 · 테이블 메모 계획 v2, 결정 2개를 지식에 남겼어요"로 `지식` 탭, 닫힌 다녀오신 사이와 소식 알림은 요지 한 줄로 `알림` 탭을 엽니다. 모델은 부르지 않고, 기어가 꺼져 있으면 남지 않습니다. 같은 사건이 연달아 생기면 한 번만 남기고, 여러 창이 함께 보는 사건(계획 검토, 계획 승인, 닫힌 알림)은 대화 파일에 이미 있으면 남기지 않습니다. 대화 맥락에도 `[활동] ...` 한 줄로 들어가 "방금 그거"처럼 물을 수 있습니다.
- **시프트**: claude 세션이 올린 계획을 세션별 에디터 탭에 읽기 전용으로 보여 줍니다. 계획 모드의 계획(훅이 읽음)과 시프트 도구(`shift_plan`)로 올린 양식이 판마다 쌓이고, 앞 판과 단어 단위로 비교합니다. 진행 탭은 최신 판의 완료 기준과 결정, 기본 브랜치에서 지금까지의 도메인, 테스트 변경 줄 수를 보여 줍니다. 시프트 도구로 올린 리뷰(`shift_review`, 등급 같은 꼬리표는 받은 그대로)와 리포트(`shift_report`)는 리뷰, 리포트 탭에, 기본 브랜치와 갈라진 곳부터 지금까지의 diff는 변경 탭에 보입니다. 올라온 단계만 탭으로 보입니다. 탭은 저절로 열리지 않고, 올라온 세션 카드의 점이나 명령 `Clutch: 시프트 열기`로 엽니다. 훅과 시프트 도구는 패널 ⚙ > Claude 연결에서 하나씩 켜고 끕니다.

## 화면

예시 데이터로 그린 화면입니다(`pnpm smoke` 장면).

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/screens/gear-chat.png" alt="기어 대화: 묶인 말풍선, 시각, 날짜 구분선, 활동 줄"><br>기어 대화</td>
    <td align="center" width="33%"><img src="docs/screens/gear-record.png" alt="기록 부탁하기: 지식과 기억 확인 카드"><br>기록 부탁하기</td>
    <td align="center" width="33%"><img src="docs/screens/gear-knowledge.png" alt="지식 탭: 결정 기록 목록"><br>지식 (결정 기록)</td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screens/panel.png" alt="패널: 프로젝트, 세션 카드, 덱, 서버, MCP"><br>패널</td>
    <td align="center"><img src="docs/screens/gear-events.png" alt="대화 속 활동 줄"><br>대화 속 활동</td>
    <td></td>
  </tr>
</table>

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/screens/shift-plan.png" alt="시프트 계획: 판 비교, 관련 지난 결정, 기어에게 검토 받기"><br>시프트 계획</td>
    <td align="center" width="33%"><img src="docs/screens/shift-review.png" alt="시프트 리뷰: 차수, 지적, 코드 조각"><br>시프트 리뷰</td>
    <td align="center" width="33%"><img src="docs/screens/shift-report.png" alt="시프트 리포트: 숫자, 흐름, 계획과 실제"><br>시프트 리포트</td>
  </tr>
</table>

## 설치

[Releases](https://github.com/yuntaengtaeng/clutch/releases/latest)에서 `clutch.vsix`를 받아 설치합니다.

- VS Code 확장 화면 오른쪽 위 `…` → **VSIX에서 설치…** → 받은 파일 선택
- 또는 터미널에서 `code --install-extension clutch.vsix`

소스에서 직접 빌드해 설치하려면 Node.js, pnpm, `code` CLI가 필요합니다.

```bash
pnpm install
pnpm install:local
```

`pnpm install:local`은 `clutch.vsix`를 만들어 설치합니다. 새 버전을 설치한 뒤에는 VS Code를 완전히 껐다 켜야 반영됩니다(Reload Window로는 부족할 수 있음).

### Claude 세션 상태 켜기

세션 섹션의 `hooks 설치` 버튼이나 명령 `Clutch: Claude hooks 설치`로 `~/.claude/settings.json`에 Clutch hook을 추가합니다.

- 변경 내용을 diff로 보여 주고 확인을 받은 뒤 적용합니다.
- 기존 설정과 hooks는 그대로 두고, 적용 전 파일은 `settings.json.clutch-backup`으로 남깁니다.
- 설치 뒤 새로 시작한 claude 세션부터 상태가 표시됩니다.

## 설정

프로젝트 목록은 컴퓨터마다 경로가 달라 동기화하지 않고, 각 컴퓨터에서 `+ 프로젝트 추가`로 등록합니다. 아래 설정은 `settings.json`에 두며 Settings Sync로 따라갑니다.

```jsonc
{
  "clutch.categories": ["앱", "웹", "서버"],
  "clutch.deck": [
    {
      "label": "claude",
      "hint": "새 터미널",
      "icon": "sparkle",
      "type": "terminal",
      "run": "claude",
    },
    {
      "label": "Android 실행",
      "icon": "device-mobile",
      "type": "device",
      "platform": "android",
    },
    {
      "label": "Git",
      "icon": "git-branch",
      "type": "command",
      "command": "clutch.toggleGitMode",
    },
    {
      "label": "MCP 설정",
      "icon": "plug",
      "type": "open",
      "path": ".mcp.json",
    },
  ],
  "clutch.devices": {
    "android": { "폰": "Pixel_8", "태블릿": "Pixel_Tablet" },
    "androidCommand": "yarn android",
  },
  "clutch.terminalNames": [
    { "match": "yarn start|expo start", "name": "metro" },
  ],
  "clutch.ports.ignore": [5000],
}
```

| 키                                          | 내용                                                                                                                                                                                                                |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `clutch.categories`                         | 프로젝트 카테고리 칩 목록                                                                                                                                                                                           |
| `clutch.deck`                               | 개인 덱 버튼. `type`은 `terminal`(`run`, `terminalName`), `command`(`command`, `args`), `open`(`path` 또는 `app`), `device`(`platform`: `ios`/`android`), `script`(`script`: package.json 스크립트 이름)            |
| `clutch.devices`                            | 기기 선택 목록 맨 위에 둘 종류와 기기 이름, 실행 명령(`iosCommand`, `androidCommand`, `${device}` 사용 가능). 명령이 없으면 package.json에서 이름에 플랫폼이 들어간 스크립트를 lockfile에 맞는 패키지 매니저로 실행 |
| `clutch.terminalNames`                      | 명령 정규식과 붙일 이름. 위에서부터 처음 맞는 규칙 사용, 이름에 `${folder}` 사용 가능                                                                                                                               |
| `clutch.ports.ignore`                       | 서버 목록에서 뺄 포트                                                                                                                                                                                               |
| `clutch.panel.order`, `clutch.panel.hidden` | 패널 섹션 순서와 숨길 섹션. 패널 머리의 ⚙ > 패널에서 손잡이를 끌어 바꿈                                                                                                                                             |
| `clutch.reverse.codeLens`                   | 결정 기록이 있는 파일과 심볼 위 R 리버스 CodeLens (기본 켬)                                                                                                                                                         |
| `clutch.gear.enabled`                       | 기어 켬/끔, 끄면 관련 결정, 리버스 요약, 대화, 기록 부탁하기도 중지 (기본 켬)                                                                                                                                       |
| `clutch.gear.autoCompare`                   | 새 계획이 지난 결정과 부딪히는지 바로 검토, 끄면 계획 탭 버튼으로만 (기본 켬)                                                                                                                                       |
| `clutch.gear.model`                         | 일마다 모델(haiku, sonnet), 기본은 계획 검토만 sonnet                                                                                                                                                               |
| `clutch.gear.heartbeat.hours`               | 소식 챙겨 보는 시각(시), 기본 9, 11, 14, 16, 18                                                                                                                                                                     |
| `clutch.gear.heartbeat.sources`             | 소식 챙겨 볼 곳, 유저 MCP 서버 이름이나 `claude.ai Slack` 같은 커넥터 이름. 비어 있으면 소식 챙기기 꺼짐 (기본 비어 있음)                                                                                           |
| `clutch.notify.waiting`                     | 세션이 입력 대기로 바뀌면 알림 (기본 켬)                                                                                                                                                                            |

iOS 실행은 macOS에서만 동작하고, Windows에서는 버튼이 비활성으로 보입니다.

## 개발

```bash
pnpm dev:host    # 빌드 후 확장 개발 호스트 실행
pnpm watch       # 변경 시 다시 빌드
pnpm check       # typecheck, lint, test, build, prettier
pnpm demo        # 데모 페이지를 apps/demo/dist에 빌드
pnpm demo:gif    # 데모를 녹화해 docs/demo.gif 갱신
```

pnpm 워크스페이스입니다. 확장 호스트는 헥사고날, 웹뷰는 FSD 방식입니다.

| 폴더                                                   | 역할                                                                                                                 |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `packages/core`                                        | 순수 로직과 포트(인터페이스). `vscode`와 OS 명령을 직접 쓰지 않음                                                    |
| `packages/protocol`                                    | 확장과 웹뷰가 주고받는 메시지 타입                                                                                   |
| `packages/webview`                                     | 웹뷰 화면(React, Panda CSS)과 smoke. FSD 계층(`app`, `pages`, `widgets`, `features`, `entities`, `shared`)           |
| `packages/design-token`                                | 색, 간격, 글자 크기 토큰과 Panda preset. 간격은 4의 배수만                                                           |
| `apps/extension/src/adapters`                          | 포트 구현. 폴더 이름은 말을 거는 외부 시스템(`macos`, `windows`, `androidSdk`, `npm`, `node`, `vscode`, `claudeCli`) |
| `apps/extension/src/composition`                       | OS별 어댑터 선택. `process.platform` 분기는 여기 한 곳                                                               |
| `apps/extension/src/ui`                                | 명령과 웹뷰 패널. `panel/sections/`의 섹션이 맡은 메시지와 생명주기를 처리하고 `extension.ts`에서 등록               |
| `apps/extension/src/hook`                              | Claude Code hook 스크립트. 세션 상태 기록을 남김                                                                     |
| `apps/extension/src/extension.ts`                      | 조립 지점                                                                                                            |
| `apps/demo`                                            | 브라우저 데모 페이지와 README GIF                                                                                    |
| `packages/typescript-config`, `packages/eslint-config` | 공용 tsconfig와 lint 규칙                                                                                            |

경계 규칙은 ESLint(`import-x/no-restricted-paths`, `no-cycle`)로 검사합니다.

## 릴리스

`package.json`의 `version`을 올려 커밋한 뒤 같은 버전의 태그를 푸시하면 GitHub Actions가 검사, 빌드 후 Release에 `clutch.vsix`를 첨부합니다.

```bash
git tag v0.0.2
git push origin v0.0.2
```
