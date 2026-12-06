export interface LayoutGateway {
  /** 왼쪽에 소스 컨트롤과 그래프, 가운데에 diff, 오른쪽 패널과 하단 터미널은 닫힌 배치 */
  showGitLayout: () => Promise<void>;
  /** 왼쪽 탐색기, 하단 터미널, 오른쪽 Clutch 패널, Git 배치에서 열린 diff 탭은 닫고 이전 파일로 복귀 */
  showCodingLayout: () => Promise<void>;
}
