import {
  appendFile,
  mkdir,
  readFile,
  rename,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';

import { parseJson } from '@clutch/core/parseJson';

/** 없거나 읽지 못하면 빈 글 */
export const readText = async (file: string): Promise<string> => {
  try {
    return await readFile(file, 'utf8');
  } catch {
    return '';
  }
};

/** 없거나 올바르지 않은 JSON은 undefined */
export const readJson = async (file: string): Promise<unknown> =>
  parseJson(await readText(file));

/** 폴더가 없으면 만들고 끝에 추가 */
export const appendText = async (file: string, text: string): Promise<void> => {
  await mkdir(path.dirname(file), { recursive: true });
  await appendFile(file, text);
};

/** 같은 프로세스 안에서도 임시 파일 이름이 겹치지 않도록 붙이는 번호 */
let tempCount = 0;

/** 같은 파일을 여러 hook이 동시에 써도 반쯤 쓴 내용을 읽지 않도록 임시 파일에 쓰고 이름 변경 */
export const writeTextAtomic = async (
  file: string,
  text: string,
): Promise<void> => {
  await mkdir(path.dirname(file), { recursive: true });
  tempCount += 1;
  const temp = `${file}.${process.pid}.${tempCount}.tmp`;
  await writeFile(temp, text);
  await rename(temp, file);
};

export const writeJsonAtomic = (file: string, value: unknown): Promise<void> =>
  writeTextAtomic(file, JSON.stringify(value, null, 2));
