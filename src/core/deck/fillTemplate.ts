/** ${key} 자리를 vars 값으로 치환, vars에 없는 key는 원문 유지 */
export const fillTemplate = (
  template: string,
  vars: Record<string, string>,
): string =>
  template.replace(/\$\{(\w+)\}/g, (match, key: string) => vars[key] ?? match);
