<h1 align="center">Clutch</h1>

<p align="center"><a href="https://yuntaengtaeng.github.io/clutch/"><b>브라우저에서 눌러 보기</b></a> · <a href="https://github.com/yuntaengtaeng/clutch/releases/latest">설치</a></p>

VS Code를 떠나지 않고 프로젝트 전환, 자주 쓰는 명령, 로컬 서버, Claude Code 세션을 한 곳에서 다루는 개인용 익스텐션입니다. 오른쪽 보조 사이드바에 패널로 뜹니다.

macOS와 Windows를 지원합니다. 마켓플레이스에는 올리지 않고 `.vsix`로 설치합니다.

<img src="docs/demo.gif" alt="Clutch 패널과 덱 세팅하기 데모 (예시 데이터)">

[데모 페이지](https://yuntaengtaeng.github.io/clutch/)에서 예시 데이터로 직접 눌러 볼 수 있습니다.

## 기능

**패널**

| 섹션     | 하는 일                                                                         |
| -------- | ------------------------------------------------------------------------------- |
| 프로젝트 | 카테고리별 프로젝트 카드. 누르면 그 프로젝트 창으로 이동                        |
| 세션     | 이 창의 Claude Code 세션 상태. 입력 대기가 되면 알리고, 누르면 그 터미널로 이동 |
| 덱       | 자주 쓰는 명령 버튼. 모든 프로젝트용 개인 덱과 폴더별 프로젝트 덱               |
| 서버     | 떠 있는 개발 서버 포트, 열기와 종료                                             |
| MCP      | MCP 서버와 claude.ai 커넥터의 연결 상태                                         |
| 환경     | 설치된 도구, `~/.claude`의 스킬, 커맨드, 에이전트                               |

**에디터**

- **리버스** (`Ctrl+Alt+R`, macOS `Cmd+Alt+R`): 코드가 왜 이렇게 됐는지 줄 아래에 펼쳐 보여 줍니다. git blame, PR, 이슈 키, 결정 기록에서 찾고, 근거가 없으면 짐작하지 않습니다. 결정 기록이 걸린 심볼은 마우스만 올려도 기록이 보입니다.
- **시프트**: Claude 세션의 계획, 진행, 리뷰, 리포트, 변경을 세션별 탭으로 봅니다. 계획은 판마다 쌓이고 앞 판과 비교됩니다.

**기어**: 패널 속 조력자입니다. 누르면 대화 시트가 열립니다.

- 새 계획이 지난 결정과 부딪히면 알려 줍니다.
- 정한 시각마다 Slack, 메일 같은 곳에서 나에게 온 것과 작업 관련 소식 중 챙길 것만 모아 줍니다.
- "이거 기록해 줘"라고 하면 보던 코드 위치에 결정 기록을 남깁니다. 리버스와 계획 검토가 이 기록을 씁니다.
- 맡길 일을 적으면 worktree 이름과 첫 입력을 추천하고 `claude -w` 터미널을 엽니다.
- 자리를 비운 사이 바뀐 세션을 모아 알려 줍니다.

기어는 내 `claude`를 `claude -p`로 불러서 인증과 사용량이 내 claude와 같고, 오늘 쓴 토큰은 시트에서 봅니다. 소식 챙기기는 고른 곳의 도구를 모두 허용하고, 읽기만 하라는 지시로만 막습니다.

**그 밖에**

- **Git 모드**: 덱 버튼 하나로 소스 컨트롤과 diff 배치로 바꾸고 돌아옵니다.
- **터미널 이름**: 실행한 명령에 따라 터미널 이름을 붙입니다(`yarn start` → `metro`).
- **상태바**: 서버, MCP, 세션 수를 요약합니다.

Clutch의 기록(결정 기록, 기어 대화, 시프트)은 VS Code globalStorage에 남습니다.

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
| `clutch.gear.enabled`                       | 기어 켬/끔 (기본 켬)                                                                                                                                                                                                |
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
