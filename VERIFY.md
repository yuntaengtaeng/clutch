# 검증 방법

## 한 번에 검사

```
pnpm check
```

typecheck, lint(ESLint), test(Vitest), build, prettier 순서로 돌고, 하나라도 실패하면 멈춥니다. push와 PR마다 CI(`.github/workflows/ci.yml`)가 ubuntu와 windows에서 같은 명령을 돌립니다.

## 웹뷰 smoke

```
pnpm smoke              # 모든 장면
pnpm smoke deck-run     # 장면 하나
```

- 빌드한 `packages/webview/dist`의 패널(`panel.js`), 시프트 탭(`shift.js`)을 확장과 같은 HTML(`packages/webview/src/shared/lib/html.ts`, CSP 포함)로 Chrome(headless)에 띄웁니다. `acquireVsCodeApi` 대신 넣은 가짜 API가 보낸 메시지를 기록하고, 준비 신호가 오면 장면의 메시지를 보냅니다.
- 장면마다 화면 요소, 글자, 보낸 메시지를 확인하고, `.smoke/<장면>.png` 스크린샷을 남깁니다. 실패하면 종료 코드 1입니다.
- Chrome은 설치된 것을 씁니다. 다른 위치에 있으면 `CHROME_PATH`로 지정합니다.
- 확장 호스트 쪽(VS Code API 연결)은 확인하지 않습니다. 그쪽 로직은 core 단위 테스트가 맡고, 실제 동작은 아래 `pnpm dev:host`로 봅니다.

### 기능 지도

장면 정의는 `packages/webview/smoke/scenes.mts`에 있습니다.

| 장면                | 기능                | 정상 결과                                                                                                                                                                                                                                           |
| ------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| panel-overview      | 패널 첫 화면        | 입력 대기 세션이 맨 위, 머리줄 프로젝트 위젯 "shop-app"과 다른 창 대기 라임 점, 위젯을 누르면 목록에 이 창(체크)과 "폴더 사라짐" 줄, 세션 카드 색 블록(입력 대기 2, 작업 중 1, 쉼 1)과 "shop-app (worktree-pay)", 아래 버튼 2개, MCP 인증 필요 알약 |
| session-reasons     | 세션 대기 이유      | 권한 요청 "승인 필요", 질문 "질문", 실패 "오류로 중단"과 오류 아이콘, 이유를 모르면 "입력 대기"                                                                                                                                                     |
| other-projects      | 다른 프로젝트       | 접힌 한 줄에 프로젝트별 상태 점, 펼치면 카드 3개, 카드 클릭은 `openSessionFolder` 전송                                                                                                                                                              |
| panel-order         | 패널 순서           | 설정한 순서대로(서버가 맨 위) 그리고 숨긴 연결은 없음                                                                                                                                                                                               |
| settings-order      | 설정 > 패널         | 서버를 위로, 연결 끄기는 바뀐 설정 전체를 `updateSettings`로 전송                                                                                                                                                                                   |
| deck-run            | 아래 버튼 실행      | Claude, Git 모드 클릭은 각각 `runDeck`(`claude`, `gitMode`) 전송                                                                                                                                                                                    |
| deck-git-mode       | Git 모드 중 버튼    | Git 모드 버튼 자리에 라임으로 채워진 "돌아가기"                                                                                                                                                                                                     |
| hooks-guide         | hooks 설치 안내     | 세션 자리에 안내, 버튼은 `installHooks` 전송                                                                                                                                                                                                        |
| mcp-refresh         | 연결 새로고침       | `refreshMcp`, `refreshEnvironment` 전송                                                                                                                                                                                                             |
| fold-remember       | 그룹 펼침 기억      | MCP 한 줄은 접힌 채 시작, 펼치면 웹뷰를 다시 열어도 펼친 상태, 안의 커넥터 그룹은 인증 필요가 있어 처음부터 펼침                                                                                                                                    |
| gear-sheet          | 기어 시트           | 떠 있는 기어에 얼굴, 열린 알림 문장과 수(알약), 누르면 시트(알림, 일, 지식, 기억 칩), 알림 1개, 대화 2줄, 확인했어요는 `gearCloseRecord` 전송, 에디터 위치가 없으면 첨부 칩 없음                                                                    |
| gear-seen           | 기어 본 알림        | 시트를 닫으면 그동안 보인 알림(계획 충돌 제외)을 `gearSeen`으로 닫음, 떠 있는 기어는 열린 소식 제목                                                                                                                                                 |
| gear-task           | 기어 일 탭          | 맡긴 일 1개, 맡길 일 입력 칸, 터미널 열기는 `gearOpenRecord` 전송                                                                                                                                                                                   |
| gear-attach         | 기어 첨부 칩        | 입력창 위 "payment.ts › retryPay" 칩, 켠 채 보내면 `gearSend`에 `location`, 보낸 말풍선 아래 첨부 표시                                                                                                                                              |
| gear-attach-off     | 첨부 칩 끄기        | 칩을 누르면 흐리게, 줄 긋기, "안 보냄", 보내면 `location` 없는 `gearSend`                                                                                                                                                                           |
| gear-open-chat      | 기어에게 기록       | 확장이 보낸 `gearOpenChat`으로 시트가 대화 화면으로 열리고 입력창 포커스, 첨부 칩은 켬 상태로 "cancelOrder.ts › cancelOrder", 보낸 메시지 없음                                                                                                      |
| gear-proposal       | 기어 제안 카드      | 지식 카드("지식에 기록할까요?", 위치 줄, 제목과 결정)와 기억 카드("기억해 둘까요?"), 기록은 `gearAcceptProposal` 전송                                                                                                                               |
| gear-proposal-saved | 제안 답한 뒤        | 받은 카드는 "✓ 지식에 남겼어요"로 버튼 없음, 거절한 카드는 "기록하지 않았어요", 이어지는 기어 정해진 말                                                                                                                                             |
| gear-events         | 대화 속 활동 줄     | 리버스, 맡긴 일, 계획 검토, 계획 승인, 소식 활동 줄 5개가 가운데 줄로, 리버스 줄은 `openReverse`(주소, 0부터 줄, 심볼), 계획 검토 줄은 `openShift` 전송                                                                                             |
| gear-event-views    | 활동 줄 기록 화면   | 맡긴 일은 일 칩, 계획 승인은 지식 칩, 소식은 알림 칩을 연 기록 화면으로, 보낸 메시지 없음                                                                                                                                                           |
| gear-groups         | 말 묶음과 시각      | "어제", "오늘" 날짜 구분선, 연달아 온 말은 한 묶음(기어 얼굴 2개), 묶음마다 시각 4개, 첫 시각 "오후 3:10", 생각 중 튀는 점                                                                                                                          |
| gear-input-lines    | 여러 줄 입력        | Shift+Enter로 세 줄, 입력창이 늘어나고 모서리가 덜 둥근 상태(`data-multiline=true`), 보낸 메시지 없음                                                                                                                                               |
| gear-enter-send     | Enter 보내기        | Enter는 `gearSend`(줄바꿈 포함 "한 줄\n두 줄"), 보낸 뒤 입력창은 한 줄로                                                                                                                                                                            |
| gear-knowledge      | 기어 지식 탭        | 결정 기록 3개 새것부터, 출처 배지(내 기록, 계획 결정, 가져온 기록), 파일 › 심볼, 날짜, 누르면 `openFile` 전송                                                                                                                                       |
| settings-heartbeat  | 설정 > 기어 소식    | 챙겨 볼 곳 후보는 유저 MCP 서버(jira)와 커넥터(Slack)만, 프로젝트 서버 제외, 시각 칩 5개 켜짐, Slack 고르기는 `heartbeatSources: ["claude.ai Slack"]` `updateSettings` 전송                                                                         |
| settings-gear       | 설정 > 기어         | 기어와 새 계획 바로 검토 켬, 대화 Sonnet 고르기는 `gearModels.chat`이 바뀐 `updateSettings` 전송                                                                                                                                                    |
| claude-link         | 설정 > Claude 연결  | 훅, 시프트 도구, 권한 상태 표시, 권한 켜기는 `setClaudeLink`, 모두 되돌리기는 `resetClaudeLink` 전송                                                                                                                                                |
| session-shift-dot   | 시프트 점           | 시프트가 올라온 세션 카드에만 점, 누르면 `openShift` 전송                                                                                                                                                                                           |
| shift-plan          | 시프트 1단 계획     | 판 칩 2개, 브랜치, 판, 시각, "승인 대기", "v1에서 달라진 것", 완료 기준 3개, 결정 2줄, 접힌 체크리스트, 본문 마크다운, 이동 버튼은 `focusSession` 전송                                                                                              |
| shift-related       | 관련 지난 결정      | 계획 탭에 "관련 있어 보이는 지난 결정 1", 의견이 없으면 기어에게 검토 받기 버튼, 누르면 `compareDecisions`(판 2) 전송                                                                                                                               |
| shift-progress      | 시프트 2단 진행     | 최신 판의 완료 기준과 결정, "도메인 +24 −7", "테스트 +38" 막대                                                                                                                                                                                      |
| shift-review        | 시프트 3단 리뷰     | 차수 칩 2개, "1 남음 · 1 새로 · 1 해결", 리뷰한 곳, 꼬리표 3개 그대로, 강조된 코드 줄, 재현 경로, 막는 장치, 이력, 에디터에서 열기는 `openFile`(경로, 줄) 전송                                                                                      |
| shift-report        | 시프트 4단 리포트   | 리포트가 있으면 처음 탭, 숫자 줄, 30초 요약, 흐름 3줄, 계획과 실제 2줄, 확인해 주세요, 테스트, TODO, 프로젝트 리포트 열기는 `openFile` 전송                                                                                                         |
| shift-show-tab      | 시프트 탭 지정 열기 | 리포트까지 올라온 세션도 `shiftShowTab`(계획 검토 활동 줄, 계획에서 보기)이면 계획 탭                                                                                                                                                               |
| shift-changes       | 시프트 변경         | 처음 열 때 `loadChanges` 전송, 파일별 diff와 "+1 −1", 추적 안 하는 새 파일                                                                                                                                                                          |

웹뷰 화면이나 메시지를 바꾸면 해당 장면을 고치거나 새 장면을 추가하고 `pnpm smoke`로 확인합니다. UI 변경을 보고할 때는 `.smoke`의 스크린샷을 함께 봅니다.

## 데모 페이지

```
pnpm demo        # apps/demo/dist에 빌드, main에 push하면 GitHub Pages로 배포
pnpm demo:gif    # 데모를 녹화해 docs/demo.gif 갱신, 프레임 원본은 .smoke/demo
```

smoke와 같은 방식(빌드한 웹뷰 + 가짜 API)이고, 가짜 API(`apps/demo/src/fakeApi.mts`)가 메시지에 반응해 화면을 바꾸고 실제 확장이 할 일을 안내 문구로 보여 줍니다. 웹뷰 메시지를 추가하면 여기서도 처리하지 않으면 컴파일 오류가 납니다.

## 실제 VS Code

```
pnpm dev:host        # 이 저장소를 익스텐션으로 로드한 새 창
pnpm install:local   # vsix로 설치, VS Code를 완전히 다시 시작해야 반영
```
