import type { ShiftChanges } from '@clutch/protocol';
import { css, cva, cx } from 'styled-system/css';

import { shiftVscode } from '../../shared/api/host';
import { ActionButton } from '../../shared/ui/ActionButton';
import { Section } from '../../shared/ui/Section';
import { codeBox, emptyText } from '../../shared/ui/styles';

/** 이보다 파일이 많으면 처음엔 모두 접은 상태 */
const OPEN_LIMIT = 5;

const diffLine = cva({
  base: { px: '3' },
  variants: {
    kind: {
      added: { color: 'accent' },
      removed: { color: 'fg.muted', bg: 'surface.hover' },
      hunk: { color: 'fg.muted' },
      same: {},
    },
  },
});

const kindOf = (line: string) =>
  line.startsWith('@@')
    ? 'hunk'
    : line.startsWith('+')
      ? 'added'
      : line.startsWith('-')
        ? 'removed'
        : 'same';

const openFile = (path: string) =>
  shiftVscode.postMessage({ type: 'openFile', path });

/** 변경: 기본 브랜치와 갈라진 곳부터 지금 작업 트리까지, git 직접 조회 */
export const ChangesView = ({
  changes,
}: {
  /** null이면 읽는 중 */
  changes: ShiftChanges | undefined | null;
}) => {
  if (changes === null)
    return <p className={cx(emptyText, css({ mt: '3' }))}>읽는 중</p>;
  if (changes === undefined)
    return (
      <p className={cx(emptyText, css({ mt: '3' }))}>
        저장소가 아니거나 git을 읽지 못함
      </p>
    );
  const { files, untracked } = changes;
  return (
    <>
      <div
        className={css({
          display: 'flex',
          alignItems: 'center',
          gap: '2',
          mt: '3',
          color: 'fg.muted',
        })}
      >
        <span className="changes-summary">
          {files.length} 파일 +
          {files.reduce((sum, file) => sum + file.added, 0)} −
          {files.reduce((sum, file) => sum + file.removed, 0)}
        </span>
        <span className={css({ ml: 'auto' })}>
          <ActionButton
            label="새로 읽기"
            onClick={() => shiftVscode.postMessage({ type: 'loadChanges' })}
          />
        </span>
      </div>
      {files.map((file) => (
        <details
          key={file.file}
          open={files.length <= OPEN_LIMIT}
          className={cx('changed-file', css({ mt: '3' }))}
        >
          <summary
            className={css({
              display: 'flex',
              alignItems: 'center',
              gap: '2',
              cursor: 'pointer',
            })}
          >
            <span className={css({ fontFamily: 'mono' })}>{file.file}</span>
            <span className={css({ color: 'accent' })}>+{file.added}</span>
            <span className={css({ color: 'fg.muted' })}>−{file.removed}</span>
            <button
              className={css({
                ml: 'auto',
                p: '0',
                borderWidth: 'none',
                bg: 'transparent',
                color: 'accent',
              })}
              onClick={(event) => {
                event.preventDefault();
                openFile(file.file);
              }}
            >
              에디터에서 열기
            </button>
          </summary>
          <div className={cx(codeBox, css({ mt: '2' }))}>
            {file.lines.map((line, index) => (
              <div key={index} className={diffLine({ kind: kindOf(line) })}>
                {line}
              </div>
            ))}
          </div>
        </details>
      ))}
      {untracked.length > 0 && (
        <Section title="새 파일 · git이 아직 추적하지 않음">
          {untracked.map((file) => (
            <button
              key={file}
              className={cx(
                'untracked-file',
                css({
                  display: 'block',
                  p: '0',
                  borderWidth: 'none',
                  bg: 'transparent',
                  fontFamily: 'mono',
                  _hover: { color: 'accent' },
                }),
              )}
              onClick={() => openFile(file)}
            >
              {file}
            </button>
          ))}
        </Section>
      )}
      {files.length === 0 && untracked.length === 0 && (
        <p className={cx(emptyText, css({ mt: '3' }))}>기본 브랜치와 같음</p>
      )}
    </>
  );
};
