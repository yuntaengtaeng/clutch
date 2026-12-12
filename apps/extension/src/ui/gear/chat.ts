import { chatPrompt } from '@clutch/core/gear/prompts';
import { isOpenNotice } from '@clutch/core/gear/records';
import { messageOf } from '@clutch/core/messageOf';
import type { ChatEntry } from '@clutch/core/ports/GearStore';

import type { GearState } from './gearState';

const CHAT_CONTEXT = 10;

/** 기어와 나누는 대화와 기억 */
export const createChat = ({
  deps,
  data,
  settings,
  activity,
  run,
}: GearState) => {
  const addChat = async (entry: ChatEntry): Promise<void> => {
    data.chat = [...data.chat, entry];
    await deps.store.chat.append(entry);
    deps.onChange();
  };

  const send = async (text: string): Promise<void> => {
    if (!settings().gearEnabled || activity() !== undefined) return;
    const history = data.chat.slice(-CHAT_CONTEXT);
    await addChat({ at: Date.now(), role: 'user', text });
    let answer: string;
    try {
      answer = await run(
        'chat',
        chatPrompt({
          memory: data.memory.join('\n'),
          notices: data.records
            .filter(isOpenNotice)
            .map((record) => record.title),
          history,
          message: text,
        }),
      );
    } catch (error) {
      answer = `연결 실패: ${messageOf(error)}`;
    }
    await addChat({ at: Date.now(), role: 'gear', text: answer });
  };

  const setMemory = async (lines: string[]): Promise<void> => {
    data.memory = lines;
    await deps.store.memory.write(lines);
    deps.onChange();
  };

  return {
    send,
    addMemory: (text: string) => setMemory([...data.memory, text]),
    removeMemory: (index: number) =>
      setMemory(data.memory.filter((_line, at) => at !== index)),
  };
};
