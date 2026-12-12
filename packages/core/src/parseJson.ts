/** 비어 있거나 올바르지 않은 JSON은 undefined */
export const parseJson = (text: string | undefined): unknown => {
  try {
    return JSON.parse(text ?? '');
  } catch {
    return undefined;
  }
};
