import type { GearRecord, GearRecordKind } from '@clutch/core/gear/records';
import type { GearCard } from '@clutch/protocol';
import { css, cx } from 'styled-system/css';

import { vscode } from '../../shared/api/host';
import { iconButton } from '../../shared/ui/Section';

const button = css({
  py: '1',
  px: '3',
  border: 'base',
  borderRadius: 'md',
  bg: 'transparent',
  color: 'fg',
  textAlign: 'center',
  _hover: { borderColor: 'accent', color: 'accent' },
});

const primaryButton = css({
  py: '1',
  px: '3',
  border: 'base',
  borderColor: 'accent',
  borderRadius: 'md',
  bg: 'accent',
  color: 'accent.fg',
  fontWeight: 'semibold',
  textAlign: 'center',
  _hover: { opacity: 'dim' },
});

export const muted = css({ m: '0', color: 'fg.muted', whiteSpace: 'pre-wrap' });

const openLabel = (record: GearRecord): string | undefined => {
  if (record.kind === 'task') return '터미널 열기';
  if (record.sessionId === undefined) return undefined;
  return record.topic === 'conflict' ? '계획에서 보기' : '시프트 열기';
};

/** 닫기 버튼 글자, 기록만 흐리게 내리고 코드나 작업은 그대로 */
const doneLabel = (record: GearRecord): string =>
  record.kind === 'task' ? '다 했어요' : '확인했어요';

/** 여는 버튼과 닫기 버튼 */
const RecordActions = ({ record }: { record: GearRecord }) => {
  const open = openLabel(record);
  if (open === undefined && record.state === 'closed') return null;
  return (
    <div
      className={css({
        display: 'flex',
        flexDirection: 'column',
        gap: '1',
        mt: '2',
        p: '2',
        border: 'base',
        borderRadius: 'md',
        bg: 'sheet',
      })}
    >
      {open !== undefined && (
        <button
          className={primaryButton}
          onClick={() =>
            vscode.postMessage({ type: 'gearOpenRecord', id: record.id })
          }
        >
          {open}
        </button>
      )}
      {record.state === 'open' && (
        <button
          className={button}
          title="목록에서 흐리게 내려요. 코드나 작업은 그대로예요"
          onClick={() =>
            vscode.postMessage({ type: 'gearCloseRecord', id: record.id })
          }
        >
          {doneLabel(record)}
        </button>
      )}
    </div>
  );
};

export const RecordBody = ({ record }: { record: GearRecord }) => (
  <>
    <strong className={css({ fontWeight: 'semibold' })}>{record.title}</strong>
    {record.detail !== undefined && (
      <p className={cx(muted, css({ mt: '1' }))}>{record.detail}</p>
    )}
    <RecordActions record={record} />
  </>
);

const cardStyle = css({
  p: '3',
  border: 'base',
  borderRadius: 'lg',
  bg: 'surface',
  '&[data-state=closed]': { opacity: 'disabled' },
});

export const RecordsView = ({
  gear,
  kind,
}: {
  gear: GearCard;
  kind: GearRecordKind;
}) => {
  const items = gear.records.filter((record) => record.kind === kind);
  if (items.length === 0) return <p className={muted}>아직 없어요</p>;
  return (
    <>
      {items.map((record) => (
        <div
          key={record.id}
          className={cx('gear-record', cardStyle)}
          data-state={record.state}
        >
          <RecordBody record={record} />
        </div>
      ))}
    </>
  );
};

export const MemoryView = ({ gear }: { gear: GearCard }) =>
  gear.memory.length === 0 ? (
    <p className={muted}>기억해 둔 것이 없어요</p>
  ) : (
    <>
      {gear.memory.map((line, index) => (
        <div
          key={`${index}:${line}`}
          className={cx(
            cardStyle,
            css({ display: 'flex', alignItems: 'center', gap: '2', py: '2' }),
          )}
        >
          <span className={css({ flex: '1' })}>{line}</span>
          <button
            className={cx('codicon codicon-close', iconButton)}
            aria-label="잊기"
            title="잊기"
            onClick={() =>
              vscode.postMessage({ type: 'gearRemoveMemory', index })
            }
          />
        </div>
      ))}
    </>
  );
