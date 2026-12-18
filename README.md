<h1 align="center">Clutch</h1>

<p align="center"><a href="https://yuntaengtaeng.github.io/clutch/"><b>브라우저에서 눌러 보기</b></a> · <a href="https://github.com/yuntaengtaeng/clutch/releases/latest">설치</a></p>

Claude Code로 일할 때 필요한 것을 VS Code 패널 하나에 모은 개인용 익스텐션입니다.

macOS와 Windows를 지원합니다. 마켓플레이스에는 올리지 않고 `.vsix`로 설치합니다.

<img src="docs/demo.gif" alt="Clutch 패널 데모 (예시 데이터)">

[데모 페이지](https://yuntaengtaeng.github.io/clutch/)에서 예시 데이터로 직접 눌러 볼 수 있습니다.

## 기능

- **패널**: 머리줄 프로젝트 전환, Claude 세션 상태, 아래 고정 새 Claude 세션과 Git 모드 버튼, 개발 서버, MCP 연결 상태, 떠 있는 기어
- **리버스**: 코드가 왜 이렇게 됐는지 줄 아래에 펼쳐 보여 줌 (`Ctrl+Alt+R`)
- **시프트**: Claude 세션의 계획, 리뷰, 리포트를 탭으로 봄
- **기어**: 계획 검토, Slack과 메일 소식 챙기기, 결정 기록 남기기를 돕는 조력자

## 화면

예시 데이터로 그린 화면입니다(`pnpm smoke` 장면).

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/screens/gear-chat.png" alt="기어 대화: 묶인 말풍선, 시각, 날짜 구분선, 활동 줄"><br>기어 대화</td>
    <td align="center" width="33%"><img src="docs/screens/gear-record.png" alt="기록 부탁하기: 지식과 기억 확인 카드"><br>기록 부탁하기</td>
    <td align="center" width="33%"><img src="docs/screens/gear-knowledge.png" alt="지식 탭: 결정 기록 목록"><br>지식 (결정 기록)</td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screens/panel.png" alt="패널: 프로젝트 위젯, 세션 카드, 서버, 연결, 아래 버튼과 기어"><br>패널</td>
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

[Releases](https://github.com/yuntaengtaeng/clutch/releases/latest)에서 `clutch.vsix`를 받아 `code --install-extension clutch.vsix`로 설치합니다. 세션 상태를 보려면 패널의 `hooks 설치`를 한 번 누릅니다.

설정은 VS Code 설정에서 `clutch`로 찾으면 됩니다.

## 개발

```bash
pnpm install
pnpm dev:host        # 확장 개발 호스트 실행
pnpm check           # typecheck, lint, test, build
pnpm install:local   # 빌드해서 내 VS Code에 설치
```

릴리스는 `package.json`의 `version`을 올리고 같은 이름의 태그(`v0.0.2`)를 푸시하면 됩니다.
