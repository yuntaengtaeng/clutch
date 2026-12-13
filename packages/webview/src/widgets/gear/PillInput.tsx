import { type FormEvent, useState } from 'react';
import { css, cx } from 'styled-system/css';

/** 둥근 입력 막대와 라임 보내기 버튼, 보낸 뒤 입력 칸 초기화 */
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
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (text.trim() === '' || disabled) return;
    onSubmit(text.trim());
    setText('');
  };
  return (
    <form
      className={css({
        display: 'flex',
        alignItems: 'center',
        gap: '2',
        py: '1',
        pr: '1',
        pl: '3',
        border: 'base',
        borderRadius: 'full',
        bg: 'surface',
        _focusWithin: { borderColor: 'accent' },
      })}
      onSubmit={submit}
    >
      <input
        className={css({
          flex: '1',
          minW: '0',
          p: '0',
          borderWidth: 'none',
          bg: 'transparent',
          color: 'fg',
          _focus: { outlineStyle: 'none' },
        })}
        value={text}
        placeholder={placeholder}
        aria-label={placeholder}
        autoFocus={autoFocus}
        onChange={(event) => setText(event.target.value)}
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
