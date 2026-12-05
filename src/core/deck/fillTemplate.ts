/** ${key} 자리를 vars 값으로 바꿈, vars에 없는 key는 그대로 둠 */
export const fillTemplate = (
  template: string,
  vars: Record<string, string>,
): string =>
  template.replace(/\$\{(\w+)\}/g, (match, key: string) => vars[key] ?? match);
