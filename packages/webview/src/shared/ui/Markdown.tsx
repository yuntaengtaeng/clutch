import { marked, type Token, type Tokens } from 'marked';
import { useMemo, type ReactNode } from 'react';
import { css } from 'styled-system/css';

const body = css({
  '& h1, & h2, & h3, & h4, & h5, & h6': {
    mt: '4',
    mb: '2',
    fontSize: 'md',
    fontWeight: 'semibold',
  },
  '& h1': { fontSize: 'lg' },
  '& p': { m: '0', mb: '2' },
  '& ul, & ol': { m: '0', mb: '2', pl: '6' },
  '& li > input': { mr: '2' },
  '& code': {
    px: '1',
    borderRadius: 'md',
    bg: 'surface',
    fontFamily: 'mono',
  },
  '& pre': {
    m: '0',
    mb: '2',
    p: '3',
    border: 'base',
    borderRadius: 'md',
    bg: 'surface',
    overflowX: 'auto',
  },
  '& pre code': { p: '0', bg: 'transparent' },
  '& blockquote': {
    m: '0',
    mb: '2',
    pl: '3',
    borderLeft: 'base',
    color: 'fg.muted',
  },
  '& table': { mb: '2', borderCollapse: 'collapse' },
  '& th, & td': { py: '1', px: '2', border: 'base', textAlign: 'left' },
  '& hr': { my: '4', borderWidth: 'none', borderTop: 'base' },
});

const inline = (tokens: Token[] | undefined): ReactNode =>
  tokens?.map((token, index) => <Inline key={index} token={token} />);

const Inline = ({ token }: { token: Token }): ReactNode => {
  switch (token.type) {
    case 'strong':
      return <strong>{inline(token.tokens)}</strong>;
    case 'em':
      return <em>{inline(token.tokens)}</em>;
    case 'del':
      return <del>{inline(token.tokens)}</del>;
    case 'codespan':
      return <code>{token.text}</code>;
    case 'br':
      return <br />;
    // 웹뷰 안에서 이동하지 않도록 주소는 툴팁으로만
    case 'link':
      return <u title={(token as Tokens.Link).href}>{inline(token.tokens)}</u>;
    case 'text':
      return token.tokens === undefined ? token.text : inline(token.tokens);
    default:
      return token.raw;
  }
};

const Block = ({ token }: { token: Token }): ReactNode => {
  switch (token.type) {
    case 'space':
      return null;
    case 'heading': {
      const Tag = `h${(token as Tokens.Heading).depth}` as 'h1';
      return <Tag>{inline(token.tokens)}</Tag>;
    }
    case 'paragraph':
      return <p>{inline(token.tokens)}</p>;
    case 'text':
      return inline(token.tokens) ?? token.text;
    case 'checkbox':
      return (
        <input
          type="checkbox"
          checked={(token as Tokens.Checkbox).checked}
          disabled
        />
      );
    case 'list': {
      const list = token as Tokens.List;
      const items = list.items.map((item, index) => (
        <li key={index}>{blocks(item.tokens)}</li>
      ));
      return list.ordered ? (
        <ol start={Number(list.start) || 1}>{items}</ol>
      ) : (
        <ul>{items}</ul>
      );
    }
    case 'code':
      return (
        <pre>
          <code>{token.text}</code>
        </pre>
      );
    case 'blockquote':
      return <blockquote>{blocks(token.tokens)}</blockquote>;
    case 'hr':
      return <hr />;
    case 'table': {
      const table = token as Tokens.Table;
      return (
        <table>
          <thead>
            <tr>
              {table.header.map((cell, index) => (
                <th key={index}>{inline(cell.tokens)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {row.map((cell, index) => (
                  <td key={index}>{inline(cell.tokens)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
    }
    default:
      return <p>{token.raw}</p>;
  }
};

const blocks = (tokens: Token[] | undefined): ReactNode =>
  tokens?.map((token, index) => <Block key={index} token={token} />);

/** 마크다운을 HTML 문자열 없이 React 요소로, 원본 HTML 태그는 글자로 표시 */
export const Markdown = ({ text }: { text: string }) => {
  const tokens = useMemo(() => marked.lexer(text), [text]);
  return <div className={body}>{blocks(tokens)}</div>;
};
