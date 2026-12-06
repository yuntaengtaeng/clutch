# Clutch — 개인용 VS Code 익스텐션 설계 및 진행 계획

- 작성일: 2026-12-05
- 목업: https://claude.ai/artifact/JSw3uSYZZ8pjtBu34tYowC
- 대상 환경: macOS와 Windows, VS Code, React / React Native 프로젝트, Claude Code CLI(통합 터미널)

## 1. 목표

VS Code를 떠나지 않고 아래를 한 곳에서 처리한다.

- 프로젝트 전환 (지금은 매번 New Window로 열고 있음)
- 자주 쓰는 명령 실행 (claude, iOS/Android 실행 등)
- 돌아가는 localhost 서버 확인과 종료
- 터미널 구분 (지금은 전부 이름이 같아서 헷갈림)
- 활성화된 MCP 서버 목록 확인
- 설치된 도구와 `~/.claude` 구성 확인

하지 않는 것: 마켓플레이스 배포, Linux 지원, MCP 서버의 실시간 연결 상태 표시, zsh 설정 동기화.

## 2. 화면 구성

| 영역 | 내용 |
|---|---|
| 왼쪽 사이드바 | 기존 그대로 (탐색기, 소스 컨트롤). 익스텐션이 건드리지 않음 |
| 오른쪽 패널 | **Clutch** 전용 패널. 아래 5개 섹션이 위에서부터 순서대로 |
| 하단 패널 | 기존 터미널. 터미널 목록에 이름이 붙음 |
| 상태바 | 서버 수, MCP 수, claude 세션 수 요약 (누르면 패널 열기. 서버 수는 패널을 열어 둔 동안만 갱신) |

오른쪽 패널 섹션 순서:

1. 프로젝트
2. 세션 (Claude 상태)
3. 덱
4. 서버 (localhost)
5. MCP (활성)
6. 환경 (읽기 전용, 기본 접힘)

## 3. 섹션별 기능

### 3.1 프로젝트

- 카테고리 칩(예: 앱 / 웹 / 서버 / 전체)을 누르면 해당 카테고리의 프로젝트 카드가 한 줄로 나온다.
- 카드 줄은 가로 스크롤. 프로젝트는 8개 안팎을 가정.
- 카드 클릭: 그 프로젝트가 열린 창이 있으면 그 창으로 이동, 없으면 새 창으로 열기. Ctrl/Cmd+클릭: 현재 창에서 열기.
- 지금 열려 있는 프로젝트는 테두리로 표시.
- **등록은 그 컴퓨터에서 폴더 선택기로 한다.** `+ 프로젝트 추가` → 폴더 선택 → 이름(기본값: 폴더명)과 카테고리 지정. 경로를 손으로 적지 않는다.
- 프로젝트 목록은 컴퓨터별 로컬 저장소에 두고 동기화하지 않는다. 경로가 컴퓨터마다 다르기 때문이다. 새 컴퓨터에서는 다시 등록한다.
- 카드 우클릭: 이름 변경, 카테고리 변경, 목록에서 제거. 폴더가 사라진 프로젝트는 흐리게 표시하고 다시 연결할 수 있게 한다.

### 3.2 덱

- 3열 버튼 그리드. 버튼 하나는 `아이콘 글자 + 라벨 + 보조 설명 + 동작`.
- 동작 종류
  - `terminal`: 이름을 붙인 새 터미널에서 명령 실행 (예: `claude`)
  - `command`: VS Code 명령 실행 (예: 변경 사항 multi-diff 열기)
  - `open`: 외부 앱이나 파일 열기 (예: Fork, Android Studio, `.mcp.json`)
  - `device`: 기기를 고른 뒤 실행 (아래 참고)
- **iOS 실행**: 버튼을 누르면 iPhone / iPad 선택이 뜬다. 고르면 그 종류의 기본 시뮬레이터로 실행.
- **Android 실행**: 버튼을 누르면 폰 / 태블릿 선택이 뜬다. 고르면 그 종류에 지정된 에뮬레이터로 실행.
- 구현 결정: 설정이 없어도 동작하도록 기기 선택 목록에는 `clutch.devices`에 지정한 종류(위)와 실제 시뮬레이터, 에뮬레이터 목록(아래)을 함께 보여 준다. 고른 기기를 먼저 부팅하고(Android는 `emulator -avd` 후 부팅 완료 대기, iOS는 `simctl bootstatus -b`), 그다음 실행 명령을 터미널에서 실행한다. 부팅된 기기에 설치하는 방식이라 RN CLI와 Expo의 기기 지정 옵션 차이를 신경 쓰지 않는다. 실행 명령은 `clutch.devices`의 `iosCommand`/`androidCommand`가 있으면 그것을, 없으면 package.json에서 이름에 `ios`/`android`가 들어간 스크립트(모노레포의 `pos:android` 등)를 골라 lockfile에 맞는 패키지 매니저로 실행한다.
- 현재 OS에서 쓸 수 없는 버튼은 숨기지 않고 **비활성(disabled)** 으로 보여 준다. Windows의 iOS 실행 버튼이 해당하며, 마우스를 올리면 "macOS에서만 가능"이라고 안내한다. 버튼 배치가 컴퓨터마다 달라지지 않게 하기 위해서다.

### 3.3 서버

- 리스닝 중인 로컬 포트 목록: 포트, 프로세스 이름, 실행 폴더(프로젝트명).
- 행마다 `열기`(브라우저), `종료`(프로세스 kill) 버튼.
- 5초 간격으로 갱신하거나 패널이 보일 때만 갱신.
- 시스템 프로세스 등 관심 없는 포트는 설정의 무시 목록으로 제외.
- 구현 결정 (2026-12-06): Windows는 데스크톱 앱(메신저, 게임 런처 등)도 로컬 포트를 열어 무시 목록만으로는 목록이 지저분함. 그래서 개발 런타임(node, bun, deno, python, java 등)이거나 실행 폴더가 등록한 프로젝트 안인 프로세스만 표시하고, 1024 미만과 49152 이상(OS 임시 포트)은 뺀다. 종료 버튼은 확인 창을 거친다.

### 3.4 터미널 이름

- 덱 버튼으로 연 터미널: 버튼에 `terminalName`이 있으면 그 이름, 없으면 이름을 정하지 않음. 이름을 정해 만든 터미널은 Claude가 붙이는 제목이 반영되지 않으므로 claude 버튼은 이름을 정하지 않는다.
- 직접 연 터미널: 실행한 명령을 감지해 규칙에 따라 이름 부여 (`yarn start` → `metro`). 아무것도 실행하지 않았으면 `zsh · 폴더명`.
- 수동 변경: 패널에서 이름을 직접 입력. 수동으로 지은 이름은 자동 규칙이 덮어쓰지 않는다.
- **Claude Code 세션 터미널은 건드리지 않는다.** Claude Code가 세션 제목을 터미널 이름으로 직접 붙인다(실제 화면에서 `✳ DS Tooltip 설계 방식`처럼 표시되는 것을 확인함. 제목이 정해지기 전에는 `✳ Claude Code`). 익스텐션이 이 터미널의 이름을 고정하면 Claude가 붙이는 제목이 가려질 수 있다.
- 따라서 익스텐션의 이름 규칙은 claude가 아닌 터미널(metro, 빌드, 일반 셸)에만 적용한다.
- 구현 결정 (2026-12-06):
  - 아무것도 실행하지 않은 터미널에 `셸 · 폴더명`을 붙이는 것은 하지 않는다. 이름을 고정하면 그 터미널에서 실행한 claude의 세션 제목이 반영되지 않기 때문이다.
  - 이름 변경은 활성 터미널에만 적용되므로, 명령이 실행된 터미널이 활성이 아니면 그 터미널이 활성이 될 때 이름을 붙인다.
  - 수동 변경은 `Clutch: 터미널 이름 변경` 명령으로 한다. 수동으로 지은 터미널은 셸 PID로 기록해 자동 규칙에서 제외한다. VS Code 기본 이름 변경으로 바꾼 이름은 구분할 수 없어 규칙이 덮어쓸 수 있다.

### 3.5 MCP

- 활성화해 둔 서버의 이름과 출처(유저 설정 / 프로젝트 `.mcp.json`)만 표시.
- 행 클릭 시 해당 설정 파일을 연다.
- 구현 결정: `claude mcp list` 결과(claude.ai 커넥터, 플러그인 포함)를 기준으로 연결 상태(연결됨, 인증 필요, 연결 실패)와 함께 표시한다. 서버마다 접속해 보느라 수 초 걸려 창마다 한 번 읽고 새로고침 버튼으로 다시 읽는다. 유저, 로컬, 프로젝트 출처와 설정 파일은 `~/.claude.json`, `.mcp.json`에서 찾아 붙인다. CLI를 실행할 수 없으면 설정 파일 목록만 보여 준다.

### 3.6 환경

- brew CLI(`brew leaves`), brew 앱(`brew list --cask`), 글로벌 npm 패키지(`npm ls -g --depth=0`) 목록.
- `~/.claude` 아래의 스킬, 커맨드, 에이전트 등 종류별 목록. 실제로 존재하는 폴더만 표시.
- 전부 읽기 전용. 항목 클릭 시 파일이 있으면 연다.
- 패널을 열 때 한 번 읽고 캐시, 새로고침 버튼 제공.
- 구현 결정: Windows는 `winget list --source winget`(winget이 관리하는 앱만)과 npm 글로벌, macOS는 `brew leaves`, `brew list --cask`, npm 글로벌. 그룹은 접힌 상태로 건수만 보여 준다. 스킬은 `SKILL.md`가 있는 폴더만 표시한다.

### 3.7 세션 상태

- 떠 있는 Claude Code 세션마다 현재 상태를 **오른쪽 패널의 "세션" 섹션**에 표시한다. 위치는 프로젝트 섹션 바로 아래.
- VS Code 기본 터미널 목록에는 익스텐션이 배지 같은 UI를 넣을 수 없다. 기본 목록에서 바꿀 수 있는 것은 이름, 아이콘, 색 정도이고 그것도 제약이 있으므로, 상태 표시는 우리 패널에서만 한다.
  - **작업 중**: 프롬프트를 받았거나 도구를 실행하는 중
  - **입력 대기**: 권한 승인이나 답변을 기다리는 중 (가장 눈에 띄게 표시)
  - **완료**: 응답을 마치고 다음 지시를 기다리는 중
- **답변이 필요해지면 알리고, 한 번 눌러 그 터미널로 이동한다.** 익스텐션은 에디터 위에 떠 있는 임의의 오버레이를 그릴 수 없으므로, 가능한 자리 세 곳을 함께 쓴다.
  1. 패널 맨 위의 알약 모양 배너: 세션 이름, "답변 필요", `이동` 버튼. 대기 중인 세션이 없으면 사라진다. 여러 건이면 건수를 표시하고 누르면 차례로 이동.
  2. 상태바 강조 항목: 패널이 닫혀 있어도 항상 보인다. 누르면 이동.
  3. VS Code 알림 토스트: `이동` 버튼 포함.
- 이동은 해당 터미널에 포커스를 주는 것(`terminal.show()`)으로 처리한다.
- 선택 사항: VS Code가 뒤에 가려져 있을 때를 위한 OS 알림. 알림을 누르면 `vscode://` 주소로 익스텐션을 호출해 해당 터미널로 이동한다. macOS와 Windows의 알림 방식이 달라 어댑터로 분리한다(`core/ports/OsNotifier.ts`).
- 화면 상단에 뜨는 진짜 다이나믹 아일랜드 형태는 별도의 네이티브 앱이 필요하므로 이 익스텐션 범위 밖이다.
- 세션이 다른 VS Code 창에 있을 때의 이동 방식은 확인 과제다(창마다 익스텐션이 따로 실행됨).
- 구현: Claude Code **hooks**를 쓴다. 프롬프트 제출, 도구 실행, 알림, 응답 종료 시점의 hook이 작은 스크립트를 실행해 `세션 ID, 폴더, 이벤트`를 로컬 상태 파일에 기록하고, 익스텐션이 그 파일을 감시한다.
- 세션과 터미널 연결: 덱으로 연 터미널과 직접 연 터미널 모두 같은 방법을 쓴다. hook이 처음 실행될 때 자기와 조상 프로세스 PID 목록을 기록하고, 익스텐션이 그 목록에 터미널 셸 PID가 있는지 비교한다. 환경 변수 방식은 쓰지 않는다. Windows의 Git Bash(MSYS)는 fork 뒤 중간 프로세스가 먼저 끝나 Windows 프로세스 표만으로는 터미널 셸까지 올라갈 수 없으므로, Git Bash의 `ps -l`(PID, PPID, WINPID)로 끊긴 부모를 잇는다.
- 구현 결정: 패널에는 지금 창의 터미널과 연결된 세션만 표시한다. 다른 창의 세션은 그 창의 패널에 나온다. 선택 사항인 OS 알림은 이번 구현에서 뺐다. 7일 넘게 갱신되지 않은 상태 파일은 지운다.
- hooks가 설치되지 않았으면 세션 섹션에 안내와 설치 버튼을 보여 준다. 익스텐션이 켜질 때 저장 폴더의 hook 스크립트 사본을 새 버전으로 교체한다.
- hook 설정은 익스텐션 명령(`Clutch: Claude hooks 설치`)으로 `~/.claude/settings.json`에 추가하되, 기존 설정을 덮어쓰지 않고 변경 내용을 보여 준 뒤 적용한다.
- 세션이 지금 무슨 작업을 하는지(내용)까지는 표시하지 않는다. 상태만 다룬다.

### 3.8 Git 모드

원래 목표였던 "Claude 작업 → diff 확인 → 코드 검토를 한 곳에서"를 해결하는 기능이다. Fork를 쓰지 않고 VS Code의 git diff로 대체한다. 덱에 Fork 버튼은 두지 않는다.

- 덱의 **`Git` 버튼 하나**로 들어간다. 변경 사항 보기와 그래프를 따로 두지 않는다.
- 버튼을 누르면 같은 창이 Git용 배치로 바뀐다(왼쪽에 내장 소스 컨트롤과 그래프, 가운데에 diff, 하단 터미널은 접음). 오른쪽 Clutch 패널은 다시 돌아오는 버튼이 있어야 하므로 접지 않는다. 다시 누르면 직전의 코딩 배치로 돌아온다.
- **먼저 내장 기능으로 충분한지 확인한다.** 내장 그래프에서 커밋을 눌렀을 때 변경 파일과 diff를 편하게 볼 수 있으면, 아래의 파일 목록은 만들지 않고 배치 전환만 구현한다. 부족할 때만 아래를 보완으로 만든다.
- 왼쪽: 보기 전환(`작업 중 변경` / `커밋`), 커밋 목록, 선택한 커밋의 변경된 파일 목록(상태 M/A/D, 추가/삭제 줄 수).
- 오른쪽: 선택한 파일의 diff. **VS Code 기본 diff 에디터를 그대로 쓴다** (문법 강조, 정의로 이동, 작업 중 변경은 바로 수정 가능).
- 키보드: ↑ ↓로 파일 이동 시 diff가 바로 바뀐다. Enter로 원본 파일 열기.
- `작업 중 변경`은 아직 커밋하지 않은 변경(Claude가 방금 고친 것)을 본다. `커밋`은 최근 커밋을 골라 그 커밋의 변경을 본다.
- 구현: VS Code 내장 Git 익스텐션의 API로 커밋 목록과 변경 파일을 읽고, `vscode.diff` 명령으로 두 버전을 연다. 파일 목록은 웹뷰로 그린다. git 명령을 직접 실행하지 않으므로 맥과 윈도우에서 같은 코드로 동작한다.
- 확인 과제: 배치를 바꾸고 되돌리는 방법(사이드바 뷰 전환, 패널 접기와 복원에 쓸 명령), 내장 그래프의 커밋 클릭 동작.
- 범위 밖: 스테이징, 커밋, 푸시. 이건 기본 소스 컨트롤을 쓴다.
- 구현 결정 (2026-12-06): Git 모드에서 나올 때 Git 모드 동안 열린 diff, 변경 사항 보기 탭을 닫고 들어가기 전에 보던 파일을 다시 활성화한다. 일반 파일, 편집기 터미널, 웹뷰 탭은 닫지 않는다. 하단 패널과 사이드바가 원래 열려 있었는지는 VS Code가 알려 주지 않아 복구하지 않고, 나올 때 항상 탐색기와 하단 패널을 연다.

### 3.9 Git 그래프

- 직접 그리지 않는다. **VS Code 내장 소스 컨트롤 그래프를 그대로 쓴다.**
- 별도 버튼은 없다. 3.8의 Git 모드에 들어가면 왼쪽에 내장 그래프가 함께 보인다.
- 확인 과제: 내장 그래프 뷰에 포커스를 주는 명령 ID.

## 4. 설정 스키마 (초안)

저장 위치는 둘로 나눈다.

- **동기화되는 것** (`settings.json`, Settings Sync로 따라감): 덱 버튼, 기기 종류, 터미널 이름 규칙, 카테고리 이름 목록
- **컴퓨터별 로컬** (익스텐션의 `globalState`, 동기화하지 않음): 프로젝트 목록과 경로, 수동으로 지은 터미널 이름

로컬에 저장되는 프로젝트 항목의 형태:

```jsonc
{ "id": "…", "name": "rn-mobile", "path": "/Users/me/work/rn-mobile", "category": "앱" }
```

동기화되는 설정:

```jsonc
{
  "clutch.categories": ["앱", "웹", "서버"],
  "clutch.deck": [
    { "label": "claude", "hint": "새 터미널", "icon": "sparkle", "type": "terminal",
      "run": "claude" },
    { "label": "iOS 실행", "icon": "device-mobile", "type": "device", "platform": "ios" },
    { "label": "Android 실행", "icon": "device-mobile", "type": "device", "platform": "android" },
    { "label": "Git", "icon": "git-branch", "type": "command", "command": "clutch.toggleGitMode" }
  ],
  "clutch.devices": {
    "ios": { "iPhone": "iPhone 16 Pro", "iPad": "iPad Air 11-inch (M2)" },
    "android": { "폰": "Pixel_8", "태블릿": "Pixel_Tablet" },
    "iosCommand": "yarn ios --simulator \"${device}\"",
    "androidCommand": "yarn android"
  },
  "clutch.terminalNames": [
    { "match": "^claude", "name": "claude · ${folder}" },
    { "match": "yarn start|react-native start|expo start", "name": "metro" }
  ],
  "clutch.ports.ignore": [5000, 7000]
}
```

기기 이름, 명령, 경로는 전부 예시다. 실제 값은 각 프로젝트의 스크립트에 맞춘다.

## 5. 구현 방식

| 기능 | 방법 |
|---|---|
| 오른쪽 패널 UI | Webview View (`registerWebviewViewProvider`). 프로젝트 줄, 덱 그리드, 목록을 한 웹뷰에서 그림 |
| 프로젝트 등록 | `window.showOpenDialog`(폴더 선택)로 고르고 `globalState`에 저장 |
| 프로젝트 열기 | `vscode.openFolder` 명령 (새 창 옵션 포함) |
| 터미널 생성 | `window.createTerminal({ name, cwd })` 후 `sendText` |
| 명령 감지 | shell integration 이벤트 (`onDidStartTerminalShellExecution`) |
| 기존 터미널 이름 변경 | `workbench.action.terminal.renameWithArg` 명령 |
| 서버 목록 | `lsof -iTCP -sTCP:LISTEN -P -n` 파싱, pid의 작업 폴더는 `lsof -a -p <pid> -d cwd -Fn` |
| iOS 기기 | `xcrun simctl list devices available --json` |
| Android 기기 | `emulator -list-avds` |
| MCP 목록 | 프로젝트 `.mcp.json`과 홈의 Claude 설정 파일 읽기 |
| 환경 목록 | brew / npm 명령 실행 결과와 `~/.claude` 폴더 읽기 |
| 상태바 | `window.createStatusBarItem` |

위 표의 셸 명령은 macOS 기준이다. 플랫폼별 차이는 5.1, 폴더 구조는 5.2를 따른다.

웹뷰는 프레임워크 없이 시작하고, 상태가 복잡해지면 React로 옮긴다.

### 5.1 플랫폼 차이

| 기능 | macOS | Windows | 비고 |
|---|---|---|---|
| 프로젝트, 덱, 터미널 이름, MCP, 웹뷰 UI | 공통 | 공통 | VS Code API와 파일 읽기만 사용 |
| 리스닝 포트 조회 | `lsof` | `netstat -ano` 또는 PowerShell `Get-NetTCPConnection` | 포트 인터페이스 뒤로 숨김 |
| 프로세스의 실행 폴더 | `lsof -d cwd` | 간단한 방법이 없음 | Windows에서는 프로젝트명 대신 프로세스명만 표시할 수 있음 |
| 프로세스 종료 | `kill` | `taskkill /PID` | |
| iOS 시뮬레이터 | `xcrun simctl` | 없음 | Windows에서는 iOS 버튼을 비활성으로 표시 |
| Android 에뮬레이터 | `emulator -list-avds` | 동일 | 공통 어댑터 |
| 외부 앱 열기 | `open -a` | `start` | Android Studio 등 |
| 리뷰 창, Git 그래프 | 공통 | 공통 | 내장 Git 기능 사용 |
| 설치 도구 목록 | brew | winget (Windows 기본 내장) | npm 글로벌은 공통. `winget list` 출력 범위와 형식은 실기기에서 확인 |
| 홈 경로 | `~` | `%USERPROFILE%` | `os.homedir()`로 통일 |
| 명령 감지 | zsh | PowerShell | shell integration이 양쪽에서 동작하는지 확인 필요 |

프로젝트 경로는 설정에 적지 않고 각 컴퓨터에서 폴더 선택기로 등록하므로(3.1), 플랫폼별 경로 분기가 필요 없다.

### 5.2 폴더 구조 (헥사고날)

규칙은 네 가지다.

1. `core`는 `vscode` 모듈과 OS 명령을 직접 import하지 않는다. 필요한 것은 전부 `core/ports`의 인터페이스로 받는다.
2. 어댑터 폴더는 그 어댑터가 말을 거는 외부 시스템의 이름으로 짓는다 (`macos`, `windows`, `androidSdk`, `npm`, `node`, `vscode`). `shared`, `common`, `utils` 같은 이름의 폴더는 만들지 않는다. 둘 곳이 애매한 코드는 "무엇과 통신하는가"로 폴더를 정하고, 맞는 폴더가 없으면 새 시스템 이름으로 만든다.
3. `process.platform` 분기는 `composition/selectOsAdapters.ts` 한 곳에만 있다.
4. 조립은 `extension.ts`에서만 한다.

```
clutch/
  package.json                    # contributes: 뷰, 명령, 설정 스키마
  src/
    extension.ts                  # 조립 지점: 플랫폼 판별, 어댑터 주입, 등록

    core/                         # 순수 로직. vscode와 OS에 의존하지 않음
      projects/                   # 카테고리, 열기 규칙
      deck/                       # 버튼 정의 해석, 동작 실행 흐름
      servers/                    # 포트 목록 가공, 무시 목록, 종료 규칙
      terminals/                  # 이름 규칙, 수동 이름 우선순위
      mcp/                        # 설정 파일 병합, 활성 목록 계산
      env/                        # 도구와 ~/.claude 목록 정리
      ports/                      # 인터페이스 (바깥으로 나가는 구멍)
        PortScanner.ts            # 리스닝 포트 조회
        ProcessControl.ts         # 프로세스 종료, 실행 폴더 조회
        DeviceCatalog.ts          # 시뮬레이터와 에뮬레이터 목록
        AppLauncher.ts            # 외부 앱, 브라우저 열기
        PackageInventory.ts       # 설치 도구 목록
        FileReader.ts             # 설정 파일과 폴더 읽기
        TerminalGateway.ts        # 터미널 생성, 이름 변경, 명령 감지
        WorkspaceGateway.ts       # 폴더 열기, 현재 프로젝트
        SettingsStore.ts          # 사용자 설정 읽기

    adapters/                     # 폴더 이름 = 그 어댑터가 말을 거는 외부 시스템
      macos/
        LsofPortScanner.ts
        MacProcessControl.ts
        SimctlDeviceCatalog.ts
        MacAppLauncher.ts
        BrewInventory.ts
      windows/
        NetstatPortScanner.ts
        WindowsProcessControl.ts
        WindowsAppLauncher.ts
        WingetInventory.ts
      androidSdk/
        AvdDeviceCatalog.ts       # emulator CLI. OS와 무관
      npm/
        NpmInventory.ts
      node/
        NodeFileReader.ts         # fs
        runCommand.ts             # child_process 래퍼, 타임아웃과 오류 처리
      vscode/
        VscodeTerminalGateway.ts
        VscodeWorkspaceGateway.ts
        VscodeSettingsStore.ts
        statusBar.ts

    composition/
      selectOsAdapters.ts         # 유일한 process.platform 분기

    ui/
      panel/
        PanelProvider.ts          # Webview View, core 서비스 호출
        messages.ts               # 웹뷰와 주고받는 메시지 타입
      webview/
        panel.html / panel.css / panel.js

  test/
    core/                         # 포트를 가짜 구현으로 바꿔 단위 테스트
```

이 구조의 이점:

- Windows 지원은 `adapters/windows`에 파일을 채우는 일로 한정된다. macOS에서 먼저 완성하고 나중에 붙여도 `core`와 `ui`는 손대지 않는다.
- 없는 기능(Windows의 iOS)은 어댑터가 "지원 안 함"을 돌려주고, UI는 그 값을 보고 버튼을 비활성으로 표시한다.
- 파싱 로직(lsof 출력 등)과 이름 규칙을 VS Code 없이 테스트할 수 있다.

## 6. 구현 전에 확인할 것

아래는 확신하지 못한 부분이라 첫 단계에서 직접 확인한다.

1. **오른쪽 영역 등록**: 익스텐션이 secondary sidebar에 뷰를 바로 등록할 수 있는지. 안 되면 activity bar에 등록하고 한 번 오른쪽으로 끌어다 놓는다(위치는 기억됨).
2. **기존 터미널 이름 변경**: `renameWithArg`가 활성 터미널에만 적용되는지, 특정 터미널을 지정할 수 있는지.
3. **shell integration**: zsh에서 명령 감지가 안정적으로 동작하는지. Claude Code처럼 화면을 차지하는 프로그램 실행 중에도 이벤트가 정상인지.
4. **Claude Code 세션 제목**: 터미널 타이틀로 내보내는지. 내보낸다면 `terminal.integrated.tabs.title`의 `${sequence}`로 받을 수 있는지.
5. **MCP 설정 위치와 키**: 유저/로컬 스코프 서버가 저장되는 파일과 키 이름, 프로젝트 서버의 활성/비활성 기록 위치. 현재 설치된 Claude Code 버전의 실제 파일로 확인.
6. **Android 폰/태블릿 구분**: AVD 이름만으로는 구분이 안 되므로 설정에서 수동 지정. 자동 판별은 나중에.
7. **RN 실행 옵션**: 프로젝트가 쓰는 CLI(React Native CLI / Expo)와 버전에 따라 기기 지정 옵션이 다르다. 프로젝트별 명령을 설정으로 덮어쓸 수 있게 한다.
9. **Claude Code hooks**: 현재 버전에서 쓸 수 있는 hook 이벤트 이름, hook에 전달되는 값(세션 ID, 폴더 등), 권한 대기 시점을 구분할 수 있는지. 공식 문서로 확인한다.
8. **Settings Sync와 VSIX**: 로컬로 설치한 익스텐션이 동기화되는지. 안 되면 `.vsix` 파일을 비공개 레포에 보관.

### 6.1 0단계 확인 결과 (2026-12-06, Windows, VS Code 1.148)

| 번호 | 결과 | 확인 방법 |
|---|---|---|
| 1 | 가능. `contributes.viewsContainers.secondarySidebar`가 지원됨. 이 키로 등록함 | VS Code 번들(workbench.desktop.main.js)의 뷰 컨테이너 스키마 |
| 2 | 활성 터미널에만 적용됨(명령 제목 "Rename the Currently Active Terminal", 인자 `{ name }`). 특정 터미널은 먼저 활성으로 만든 뒤 이름 변경 | 같은 번들의 명령 정의 |
| 3 | 미확인. 실제 터미널에서 확인 필요 (bash, PowerShell) | |
| 4 | 내보냄. 직접 연 Git Bash 터미널에서 claude 실행 후 이름이 `✳ Patches 리뷰`로 바뀜. 덱이 이름을 지정해 연 터미널은 이름이 고정되어 바뀌지 않음 | 실제 화면 |
| 5 | `~/.claude.json`의 최상위 `mcpServers`(유저 스코프), `projects[<경로>].mcpServers`(로컬 스코프), `projects[<경로>].enabledMcpjsonServers` / `disabledMcpjsonServers`(프로젝트 `.mcp.json` 승인 기록) | 이 컴퓨터의 `~/.claude.json` 키 이름 |

- 3.9의 내장 그래프 뷰 ID는 `workbench.scm.history` (같은 번들에서 확인, 포커스 명령은 6.5 단계에서 확인)
- 패널이 오른쪽 보조 사이드바에 뜨는 것을 `pnpm dev:host`로 확인
- 이미 열린 폴더를 `vscode.openFolder`로 열면 `forceNewWindow`와 관계없이 그 창으로 포커스 이동 (VS Code main 프로세스 코드)

## 7. 진행 순서

| 단계 | 내용 | 완료 기준 |
|---|---|---|
| 0 | 스캐폴드, 6장의 1~5번 확인 | 빈 패널이 오른쪽에 뜨고 확인 결과가 이 문서에 기록됨 |
| 1 | 프로젝트 섹션 | 카테고리 칩과 가로 스크롤 카드로 프로젝트가 열림 |
| 2 | 덱 (terminal, command, open) | 버튼으로 이름 붙은 터미널이 열리고 명령이 실행됨 |
| 3 | 터미널 이름 규칙과 수동 변경 | 직접 연 터미널에도 이름이 붙고 수동 이름이 유지됨 |
| 4 | 서버 섹션 | 포트 목록이 갱신되고 열기/종료가 동작함 |
| 5 | 기기 선택 (iOS, Android) | iPhone/iPad, 폰/태블릿을 골라 실행됨 |
| 6 | MCP, 환경 섹션 | 목록이 표시되고 클릭 시 파일이 열림 |
| 2.5 | Git 모드 | Git 버튼으로 배치가 전환되고 다시 누르면 복귀. 커밋을 고르면 변경 파일과 diff를 볼 수 있음 (내장으로 부족할 때만 파일 목록 보완) |
| 6.5 | 세션 상태 (hooks) | 작업 중 / 입력 대기 / 완료가 터미널 목록에 표시되고 알림이 뜸 |
| 7 | 상태바, 패키징 | `vsce package`로 `.vsix` 생성, 다른 맥에 설치해 동작 확인 |
| 8 | Windows 어댑터 | Windows 실기기에서 서버, 종료, Android, 도구 목록이 동작하고 iOS 버튼이 비활성으로 보임 |

0단계에서 `core/ports` 인터페이스와 폴더 구조를 먼저 잡고, 1~7단계는 mac 어댑터로 진행한다.

단계 1~2까지만 해도 매일 쓰는 가치가 생기므로, 거기서 먼저 써 보고 나머지 우선순위를 다시 정한다.

## 8. 주의 사항

- `종료` 버튼은 프로세스를 죽이므로 확인 단계를 두거나, 무시 목록에 없는 개발 서버로 보이는 것만 대상으로 한다.
- 설정에 토큰이나 키를 넣지 않는다. MCP 섹션은 서버 이름과 출처만 읽고 환경 변수 값은 표시하지 않는다.
- 셸 명령 실행 결과는 형식이 바뀔 수 있으므로 파싱 실패 시 섹션에 "읽지 못함"을 표시하고 나머지는 계속 동작하게 한다.
