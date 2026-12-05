export interface Choice<T> {
  label: string;
  description?: string;
  value: T;
}

export interface ChoicePrompt {
  pick: <T>(
    choices: readonly Choice<T>[],
    placeholder: string,
  ) => Promise<T | undefined>;
  withProgress: <T>(title: string, task: () => Promise<T>) => Promise<T>;
}
