import * as vscode from 'vscode';

export interface SummaryCounts {
  servers: number;
  mcp: number;
  sessions: number;
}

/** 상태바 요약 (서버, MCP, claude 세션 수), 누르면 패널 열기 */
export const createStatusSummary = (openPanelCommand: string) => {
  const item = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Left,
  );
  item.command = openPanelCommand;
  const counts: Partial<SummaryCounts> = {};
  const show = (value: number | undefined): string =>
    value === undefined ? '-' : String(value);

  const update = (next: Partial<SummaryCounts>): void => {
    Object.assign(counts, next);
    item.text = `$(server) ${show(counts.servers)}  $(plug) ${show(counts.mcp)}  $(sparkle) ${show(counts.sessions)}`;
    // 서버 수는 패널이 보일 때만 갱신
    item.tooltip = `Clutch: 개발 서버 ${show(counts.servers)}, MCP ${show(counts.mcp)}, claude 세션 ${show(counts.sessions)}\n서버 수는 패널을 열어 둔 동안 갱신`;
    item.show();
  };

  return { update, dispose: () => item.dispose() };
};
