export interface Choice<T> {
  label: string;
  description?: string;
  /** 바뀔 때마다 그 이름의 구분선을 위에 표시 */
  group?: string;
  value: T;
}

export interface ChoicePrompt {
  pick: <T>(
    choices: readonly Choice<T>[],
    placeholder: string,
  ) => Promise<T | undefined>;
  /** 취소하거나 비워 두면 undefined */
  input: (prompt: string, placeholder: string) => Promise<string | undefined>;
  withProgress: <T>(title: string, task: () => Promise<T>) => Promise<T>;
}
