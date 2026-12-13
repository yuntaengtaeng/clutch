import { useRef, useState } from 'react';
import { css, cx } from 'styled-system/css';

/** 둥근 입력 막대와 라임 보내기 버튼, Enter 보내기와 Shift+Enter 줄바꿈, 보낸 뒤 입력 칸 초기화 */
export const PillInput = ({
  placeholder,
  disabled = false,
  autoFocus = false,
  onSubmit,
}: {
  placeholder: string;
  disabled?: boolean;
  autoFocus?: boolean;
  onSubmit: (text: string) => void;
}) => {
  const [text, setText] = useState('');
  const [multiline, setMultiline] = useState(false);
  // 빈 입력창의 높이, 이보다 높으면 여러 줄
  const oneLine = useRef(0);
  const send = () => {
    if (text.trim() === '' || disabled) return;
    onSubmit(text.trim());
    setText('');
    setMultiline(false);
  };
  return (
    <form
      className={css({
        display: 'flex',
        alignItems: 'flex-end',
        gap: '2',
        py: '1',
        pr: '1',
        pl: '3',
        border: 'base',
        borderRadius: 'full',
        bg: 'surface',
        _focusWithin: { borderColor: 'accent' },
        '&[data-multiline=true]': { borderRadius: 'lg' },
      })}
      data-multiline={multiline}
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <textarea
        ref={(node) => {
          if (node !== null && oneLine.current === 0)
            oneLine.current = node.clientHeight;
        }}
        className={css({
          flex: '1',
          alignSelf: 'center',
          minW: '0',
          maxH: 'inputMax',
          p: '0',
          borderWidth: 'none',
          bg: 'transparent',
          color: 'fg',
          font: 'inherit',
          resize: 'none',
          fieldSizing: 'content',
          _focus: { outlineStyle: 'none' },
        })}
        rows={1}
        value={text}
        placeholder={placeholder}
        aria-label={placeholder}
        autoFocus={autoFocus}
        onChange={(event) => {
          setText(event.target.value);
          setMultiline(event.target.scrollHeight > oneLine.current);
        }}
        onKeyDown={(event) => {
          if (
            event.key !== 'Enter' ||
            event.shiftKey ||
            event.nativeEvent.isComposing
          )
            return;
          event.preventDefault();
          send();
        }}
      />
      <button
        type="submit"
        className={cx(
          'codicon codicon-arrow-up',
          css({
            flex: 'none',
            display: 'grid',
            placeItems: 'center',
            w: '6',
            h: '6',
            p: '0',
            borderWidth: 'none',
            borderRadius: 'full',
            bg: 'accent',
            color: 'accent.fg',
            _disabled: { opacity: 'disabled', cursor: 'not-allowed' },
          }),
        )}
        aria-label="보내기"
        disabled={disabled}
      />
    </form>
  );
};
