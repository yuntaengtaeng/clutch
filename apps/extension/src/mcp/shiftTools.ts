const TAIL = ' 부르면 바로 끝난다. 답은 오지 않고 대화는 터미널에서 이어진다.';

const str = { type: 'string' };
const strings = { type: 'array', items: str };

/** Pitstop처럼 목표만 적은 도구 설명, 칸의 뜻은 화면 위치로만 구분 */
export const SHIFT_TOOLS = [
  {
    name: 'shift_plan',
    description:
      '사람에게 계획을 보여 준다. 무엇을 왜 하려는지 한눈에 알아보게 쓰는 게 골이다.' +
      TAIL,
    inputSchema: {
      type: 'object',
      required: ['title'],
      properties: {
        title: str,
        goal: str,
        criteria: strings,
        decisions: {
          type: 'array',
          items: {
            type: 'object',
            required: ['question', 'decision'],
            properties: { question: str, decision: str, basis: str },
          },
        },
        checklist: {
          type: 'array',
          items: {
            type: 'object',
            required: ['text'],
            properties: { text: str, files: strings },
          },
        },
        markdown: str,
      },
    },
  },
  {
    name: 'shift_review',
    description:
      '리뷰 결과를 사람에게 보여 준다. 사람이 코드를 열지 않고도 지적을 이해하게 쓰는 게 골이다.' +
      TAIL,
    inputSchema: {
      type: 'object',
      required: ['title', 'findings'],
      properties: {
        title: str,
        round: { type: 'integer' },
        reviewer: str,
        findings: {
          type: 'array',
          items: {
            type: 'object',
            required: ['id', 'title'],
            properties: {
              id: str,
              title: str,
              labels: strings,
              detail: str,
              file: str,
              line: { type: 'integer' },
              snippet: {
                type: 'array',
                items: {
                  type: 'object',
                  required: ['line', 'text'],
                  properties: {
                    line: { type: 'integer' },
                    text: str,
                    highlight: { type: 'boolean' },
                  },
                },
              },
              path: str,
              guard: str,
              group: str,
              state: { enum: ['open', 'new', 'resolved'] },
              history: strings,
              extra: { type: 'object', additionalProperties: str },
            },
          },
        },
      },
    },
  },
  {
    name: 'shift_report',
    description:
      '작업을 마치고 이번 변경의 맥락을 보여 준다. 무엇이 왜 바뀌었는지 파악하게 쓰는 게 골이다.' +
      TAIL,
    inputSchema: {
      type: 'object',
      required: ['title'],
      properties: {
        title: str,
        stats: {
          type: 'object',
          properties: {
            commits: { type: 'integer' },
            files: { type: 'integer' },
            added: { type: 'integer' },
            removed: { type: 'integer' },
            tests: { type: 'integer' },
          },
        },
        built: {
          type: 'array',
          items: {
            type: 'object',
            required: ['title'],
            properties: { title: str, detail: str },
          },
        },
        flow: {
          type: 'object',
          required: ['columns', 'nodes', 'edges'],
          properties: {
            columns: strings,
            nodes: {
              type: 'array',
              items: {
                type: 'object',
                required: ['id', 'column'],
                properties: {
                  id: str,
                  column: { type: 'integer' },
                  change: { enum: ['new', 'changed', 'same'] },
                  pins: strings,
                },
              },
            },
            edges: {
              type: 'array',
              items: { type: 'array', items: str, minItems: 2, maxItems: 2 },
            },
          },
        },
        planVsActual: {
          type: 'array',
          items: {
            type: 'object',
            required: ['plan', 'actual', 'status'],
            properties: {
              plan: str,
              actual: str,
              status: { enum: ['same', 'different', 'unknown'] },
            },
          },
        },
        checks: {
          type: 'array',
          items: {
            type: 'object',
            required: ['id', 'title'],
            properties: { id: str, title: str, detail: str },
          },
        },
        tests: {
          type: 'array',
          items: {
            type: 'object',
            required: ['name', 'cases'],
            properties: { name: str, file: str, cases: strings },
          },
        },
        todos: {
          type: 'array',
          items: {
            type: 'object',
            required: ['where', 'text'],
            properties: { where: str, text: str },
          },
        },
        reportPath: str,
      },
    },
  },
] as const;

export type ShiftToolName = (typeof SHIFT_TOOLS)[number]['name'];
