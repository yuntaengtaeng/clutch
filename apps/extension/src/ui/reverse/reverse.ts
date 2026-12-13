import { homedir } from 'node:os';
import path from 'node:path';

import * as vscode from 'vscode';

import type { GearLocation } from '@clutch/core/gear/chatReply';
import { projectNameOf } from '@clutch/core/git/gitLocation';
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
  symbolDecisions,
  serializeDecisions,
  type DecisionRecord,
} from '@clutch/core/reverse/decisions';
import {
  decisionsHoverMarkdown,
  historyMarkdown,
  isEmptyHistory,
} from '@clutch/core/reverse/lineHistory';
import { COMMANDS } from '../commands';

export interface ReverseDeps {
  source: ReverseSource;
  decisions: DecisionStore;
  files: Pick<FileReader, 'readText'>;
  settings: Pick<SettingsStore, 'read'>;
  /** 기어의 한 줄 요약, 기어가 꺼져 있으면 undefined */
  summarize: (evidence: string) => Promise<string | undefined>;
  /** 메모리에 둔 결정 기록, hover마다 파일을 읽지 않도록 */
  knownDecisions: () => DecisionRecord[];
  /** 기어에게 기록 링크는 기어가 켜져 있을 때만 */
  gearEnabled: () => boolean;
  /** 가져오기로 결정 기록이 바뀐 뒤 */
  onDecisionsChange: () => void;
  /** 리버스를 연 뒤, 기어 대화에 활동 줄로 */
  onAsked: (input: {
    uri: string;
    location: GearLocation;
    summary?: string;
    empty: boolean;
  }) => Promise<void>;
}

const DECISION_FILTERS = { '결정 기록': ['jsonl'] };
const NOT_REPO = '리버스: git 저장소의 파일만 볼 수 있음';

/** 커서나 선택한 낱말, 여러 줄 선택이면 undefined */
export const symbolAt = (
  document: vscode.TextDocument,
  position: vscode.Position,
): string | undefined => {
  const range = document.getWordRangeAtPosition(position);
  return range === undefined ? undefined : document.getText(range);
};

/** 문서 주소, 줄(0부터), 심볼을 넘기는 명령 링크 */
const commandLink = (
  label: string,
  command: string,
  uri: vscode.Uri,
  line: number,
  symbol?: string,
): string => {
  const args = [
    uri.toString(),
    line,
    ...(symbol === undefined ? [] : [symbol]),
  ];
  return `[${label}](command:${command}?${encodeURIComponent(JSON.stringify(args))})`;
};

const RECORD_LABEL = '기어에게 기록';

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

  const repoOf = (filePath: string): Promise<string> =>
    projectNameOf(path.dirname(filePath), deps.files);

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
      const { markdown, label, empty, summary, file } =
        await vscode.window.withProgress(
          {
            location: vscode.ProgressLocation.Window,
            title: 'R 리버스 찾는 중',
          },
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
            const empty = isEmptyHistory(found);
            const summary = empty ? undefined : await deps.summarize(evidence);
            return {
              empty,
              summary,
              file: history.relativePath,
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
      const recordLink = empty && deps.gearEnabled();
      const body = new vscode.MarkdownString(
        recordLink
          ? `${markdown}\n\n${commandLink(RECORD_LABEL, COMMANDS.gearRecordAt, uri, position.line, name)}`
          : markdown,
      );
      if (recordLink)
        body.isTrusted = { enabledCommands: [COMMANDS.gearRecordAt] };
      const thread = controller.createCommentThread(
        uri,
        new vscode.Range(position.line, 0, position.line, 0),
        [
          {
            body,
            mode: vscode.CommentMode.Preview,
            author: { name: 'R 리버스' },
          },
        ],
      );
      thread.canReply = false;
      thread.label = label;
      thread.collapsibleState = vscode.CommentThreadCollapsibleState.Expanded;
      threads.add(thread);
      await deps.onAsked({
        uri: uri.toString(),
        location: {
          file,
          line: position.line + 1,
          ...(name !== undefined && { symbol: name }),
        },
        ...(summary !== undefined && { summary }),
        empty,
      });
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

  /** 그 자리에 걸린 결정 기록과 맨 아래 리버스, 기어에게 기록 링크, 모델 호출 제외 */
  const hoverProvider: vscode.HoverProvider = {
    provideHover: async (document, position) => {
      const { uri } = document;
      if (uri.scheme !== 'file') return undefined;
      const symbol = symbolAt(document, position);
      const records = deps.knownDecisions();
      const decisions =
        records.length === 0
          ? []
          : symbolDecisions(records, {
              repo: await repoOf(uri.fsPath),
              file: vscode.workspace.asRelativePath(uri, false),
              symbol,
            });
      const gearOn = deps.gearEnabled();
      const links = new vscode.MarkdownString(
        [
          commandLink('R 리버스', COMMANDS.reverseAsk, uri, position.line),
          ...(gearOn
            ? [
                commandLink(
                  RECORD_LABEL,
                  COMMANDS.gearRecordAt,
                  uri,
                  position.line,
                  symbol,
                ),
              ]
            : []),
        ].join(' · '),
      );
      links.isTrusted = {
        enabledCommands: gearOn
          ? [COMMANDS.reverseAsk, COMMANDS.gearRecordAt]
          : [COMMANDS.reverseAsk],
      };
      const above = decisionsHoverMarkdown(decisions);
      return new vscode.Hover(
        above === undefined ? links : [new vscode.MarkdownString(above), links],
      );
    },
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
    deps.onDecisionsChange();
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
      vscode.commands.registerCommand(COMMANDS.reverseExport, exportDecisions),
      vscode.commands.registerCommand(COMMANDS.reverseImport, importDecisions),
    ],
  };
};
