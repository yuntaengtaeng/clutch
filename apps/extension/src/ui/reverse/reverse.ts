import { homedir, userInfo } from 'node:os';
import path from 'node:path';

import * as vscode from 'vscode';

import { locateGit } from '@clutch/core/git/gitLocation';
import type { FileReader } from '@clutch/core/ports/FileReader';
import type {
  DecisionStore,
  ReverseSource,
} from '@clutch/core/ports/ReverseSource';
import type { SettingsStore } from '@clutch/core/ports/SettingsStore';
import {
  mergeDecisions,
  parseDecisions,
  relevantDecisions,
  serializeDecisions,
} from '@clutch/core/reverse/decisions';
import {
  historyMarkdown,
  isEmptyHistory,
} from '@clutch/core/reverse/lineHistory';
import { folderName } from '@clutch/core/sessions/session';
import { COMMANDS } from '../commands';

export interface ReverseDeps {
  source: ReverseSource;
  decisions: DecisionStore;
  files: Pick<FileReader, 'readText'>;
  settings: Pick<SettingsStore, 'read'>;
  /** 기어의 한 줄 요약, 기어가 꺼져 있으면 undefined */
  summarize: (evidence: string, where: string) => Promise<string | undefined>;
}

const DECISION_FILTERS = { '결정 기록': ['jsonl'] };
const NOT_REPO = '리버스: git 저장소의 파일만 볼 수 있음';

/** 커서나 선택한 낱말, 여러 줄 선택이면 undefined */
const symbolAt = (
  document: vscode.TextDocument,
  position: vscode.Position,
): string | undefined => {
  const range = document.getWordRangeAtPosition(position);
  return range === undefined ? undefined : document.getText(range);
};

const flatten = (symbols: vscode.DocumentSymbol[]): vscode.DocumentSymbol[] =>
  symbols.flatMap((symbol) => [symbol, ...flatten(symbol.children)]);

/** 코드가 왜 이렇게 됐나: 줄 아래 펼침, CodeLens, hover, 결정 기록 내보내기와 가져오기 */
export const createReverse = (deps: ReverseDeps) => {
  const controller = vscode.comments.createCommentController(
    'clutch.reverse',
    '리버스',
  );
  const threads = new Set<vscode.CommentThread>();
  const lensChanged = new vscode.EventEmitter<void>();

  const repoOf = async (filePath: string): Promise<string> => {
    const dir = path.dirname(filePath);
    return (await locateGit(dir, deps.files))?.project ?? folderName(dir);
  };

  const closeAt = (uri: vscode.Uri, line: number): void => {
    for (const thread of threads) {
      if (
        thread.uri.toString() === uri.toString() &&
        thread.range?.start.line === line
      ) {
        thread.dispose();
        threads.delete(thread);
      }
    }
  };

  /** CodeLens, hover 링크는 문자열 주소와 줄(0부터), 단축키와 메뉴는 인자 없이 커서 줄 */
  const ask = async (
    target?: vscode.Uri | string,
    line?: number,
    symbol?: string,
  ): Promise<void> => {
    const editor = vscode.window.activeTextEditor;
    const uri =
      typeof target === 'string'
        ? vscode.Uri.parse(target)
        : (target ?? editor?.document.uri);
    if (uri?.scheme !== 'file') return;
    const document = await vscode.workspace.openTextDocument(uri);
    const position =
      line === undefined && editor !== undefined
        ? editor.selection.active
        : new vscode.Position(line ?? 0, 0);
    const name = symbol ?? symbolAt(document, position);
    try {
      const { markdown, label } = await vscode.window.withProgress(
        { location: vscode.ProgressLocation.Window, title: 'R 리버스 찾는 중' },
        async () => {
          const [history, records, repo] = await Promise.all([
            deps.source.lineHistory(uri.fsPath, position.line + 1, name),
            deps.decisions.list(),
            repoOf(uri.fsPath),
          ]);
          const decisions = relevantDecisions(records, {
            repo,
            file: history.relativePath,
            symbol: name,
          });
          const found = { ...history, decisions };
          const evidence = historyMarkdown(found);
          const summary = isEmptyHistory(found)
            ? undefined
            : await deps.summarize(
                evidence,
                `${history.relativePath}:${position.line + 1}`,
              );
          return {
            markdown:
              summary === undefined
                ? evidence
                : `**기어 요약** ${summary}\n\n---\n\n${evidence}`,
            label: [
              'R 리버스',
              decisions.length > 0 && `결정 ${decisions.length}`,
              history.pr !== undefined && `PR #${history.pr.number}`,
            ]
              .filter(Boolean)
              .join(' · '),
          };
        },
      );
      closeAt(uri, position.line);
      const thread = controller.createCommentThread(
        uri,
        new vscode.Range(position.line, 0, position.line, 0),
        [
          {
            body: new vscode.MarkdownString(markdown),
            mode: vscode.CommentMode.Preview,
            author: { name: 'R 리버스' },
          },
        ],
      );
      thread.canReply = false;
      thread.label = label;
      thread.collapsibleState = vscode.CommentThreadCollapsibleState.Expanded;
      threads.add(thread);
    } catch {
      void vscode.window.showWarningMessage(NOT_REPO);
    }
  };

  const close = (thread: vscode.CommentThread): void => {
    thread.dispose();
    threads.delete(thread);
  };

  const codeLensProvider: vscode.CodeLensProvider = {
    onDidChangeCodeLenses: lensChanged.event,
    provideCodeLenses: async (document) => {
      if (
        deps.settings.read('reverse.codeLens') === false ||
        document.uri.scheme !== 'file'
      ) {
        return [];
      }
      const records = await deps.decisions.list();
      if (records.length === 0) return [];
      const repo = await repoOf(document.uri.fsPath);
      const mine = records.filter((record) => record.repo === repo);
      const file = vscode.workspace.asRelativePath(document.uri, false);
      const lens = (line: number, count: number, symbol?: string) =>
        new vscode.CodeLens(new vscode.Range(line, 0, line, 0), {
          title: `R 리버스 · 결정 ${count}`,
          command: COMMANDS.reverseAsk,
          arguments: [document.uri.toString(), line, symbol],
        });
      const lenses: vscode.CodeLens[] = [];
      const fileCount = relevantDecisions(mine, { repo, file }).length;
      if (fileCount > 0) lenses.push(lens(0, fileCount));
      const names = new Set(mine.flatMap((record) => record.symbols ?? []));
      if (names.size === 0) return lenses;
      const symbols =
        (await vscode.commands.executeCommand<
          vscode.DocumentSymbol[] | undefined
        >('vscode.executeDocumentSymbolProvider', document.uri)) ?? [];
      for (const symbol of flatten(symbols)) {
        if (!names.has(symbol.name)) continue;
        const count = mine.filter((record) =>
          record.symbols?.includes(symbol.name),
        ).length;
        lenses.push(lens(symbol.selectionRange.start.line, count, symbol.name));
      }
      return lenses;
    },
  };

  /** 아무 줄이나 hover 맨 아래 "R 리버스" 링크 */
  const hoverProvider: vscode.HoverProvider = {
    provideHover: (document, position) => {
      if (document.uri.scheme !== 'file') return undefined;
      const args = encodeURIComponent(
        JSON.stringify([document.uri.toString(), position.line]),
      );
      const link = new vscode.MarkdownString(
        `[R 리버스](command:${COMMANDS.reverseAsk}?${args})`,
      );
      link.isTrusted = { enabledCommands: [COMMANDS.reverseAsk] };
      return new vscode.Hover(link);
    },
  };

  const saveDecision = async (): Promise<void> => {
    const editor = vscode.window.activeTextEditor;
    if (editor?.document.uri.scheme !== 'file') return;
    const question = await vscode.window.showInputBox({
      title: '결정으로 저장',
      prompt: '무엇을 정했나',
      placeHolder: '예: 재시도 간격',
    });
    if (!question) return;
    const decision = await vscode.window.showInputBox({
      title: '결정으로 저장',
      prompt: question,
      placeHolder: '예: 1500ms, 서버 제한과 맞춤',
    });
    if (!decision) return;
    const symbol = symbolAt(editor.document, editor.selection.active);
    await deps.decisions.append([
      {
        at: new Date().toISOString(),
        author: userInfo().username,
        repo: await repoOf(editor.document.uri.fsPath),
        files: [vscode.workspace.asRelativePath(editor.document.uri, false)],
        ...(symbol !== undefined && { symbols: [symbol] }),
        question,
        decision,
        source: '내 기록',
      },
    ]);
    lensChanged.fire();
    void vscode.window.showInformationMessage('결정 저장');
  };

  const exportDecisions = async (): Promise<void> => {
    const mine = (await deps.decisions.list()).filter(
      (record) => record.imported !== true,
    );
    if (mine.length === 0) {
      void vscode.window.showInformationMessage('내보낼 내 결정 없음');
      return;
    }
    const target = await vscode.window.showSaveDialog({
      defaultUri: vscode.Uri.file(
        path.join(homedir(), 'clutch-decisions.jsonl'),
      ),
      filters: DECISION_FILTERS,
    });
    if (target === undefined) return;
    await vscode.workspace.fs.writeFile(
      target,
      new TextEncoder().encode(serializeDecisions(mine)),
    );
    void vscode.window.showInformationMessage(`결정 ${mine.length}개 내보냄`);
  };

  const importDecisions = async (): Promise<void> => {
    const [source] =
      (await vscode.window.showOpenDialog({
        canSelectMany: false,
        filters: DECISION_FILTERS,
      })) ?? [];
    if (source === undefined) return;
    const incoming = parseDecisions(
      new TextDecoder().decode(await vscode.workspace.fs.readFile(source)),
    ).map((record) => ({ ...record, imported: true }));
    const existing = await deps.decisions.list();
    const merged = mergeDecisions(existing, incoming);
    await deps.decisions.replace(merged);
    lensChanged.fire();
    void vscode.window.showInformationMessage(
      `결정 ${merged.length - existing.length}개 가져옴`,
    );
  };

  return {
    /** 설정을 바꾸면 CodeLens 다시 그리기 */
    refreshLenses: (): void => lensChanged.fire(),
    disposables: [
      controller,
      lensChanged,
      vscode.languages.registerCodeLensProvider(
        { scheme: 'file' },
        codeLensProvider,
      ),
      vscode.languages.registerHoverProvider({ scheme: 'file' }, hoverProvider),
      vscode.commands.registerCommand(COMMANDS.reverseAsk, ask),
      vscode.commands.registerCommand(COMMANDS.reverseClose, close),
      vscode.commands.registerCommand(
        COMMANDS.reverseSaveDecision,
        saveDecision,
      ),
      vscode.commands.registerCommand(COMMANDS.reverseExport, exportDecisions),
      vscode.commands.registerCommand(COMMANDS.reverseImport, importDecisions),
    ],
  };
};
