import { userInfo } from 'node:os';
import path from 'node:path';

import {
  CHAT_REPLY_SCHEMA,
  codeAround,
  decisionFromProposal,
  parseChatReply,
  proposalState,
  settledLine,
  type GearLocation,
} from '@clutch/core/gear/chatReply';
import { chatPrompt, type ChatAttachment } from '@clutch/core/gear/prompts';
import { isOpenNotice } from '@clutch/core/gear/records';
import { projectNameOf } from '@clutch/core/git/gitLocation';
import { messageOf } from '@clutch/core/messageOf';
import type { ChatEntry } from '@clutch/core/ports/GearStore';
import { relevantDecisions } from '@clutch/core/reverse/decisions';

import type { GearState } from './gearState';

const CHAT_CONTEXT = 10;

/** 기어와 나누는 대화와 기억, 기억이나 결정 기록 제안 포함 */
export const createChat = ({
  deps,
  data,
  settings,
  activity,
  loadDecisions,
  runReply,
}: GearState) => {
  const addChat = async (entry: ChatEntry): Promise<void> => {
    data.chat = [...data.chat, entry];
    await deps.store.chat.append(entry);
    deps.onChange();
  };

  /** 첨부 위치의 주변 코드와 걸린 결정 */
  const attachmentOf = async (
    location: GearLocation,
  ): Promise<ChatAttachment> => {
    const filePath = await deps.resolveFile(location.file);
    if (filePath === undefined) return { location, decisions: [] };
    const [text, repo] = await Promise.all([
      deps.files.readText(filePath),
      projectNameOf(path.dirname(filePath), deps.files),
    ]);
    return {
      location,
      ...(text !== undefined && { code: codeAround(text, location.line) }),
      decisions: relevantDecisions(data.decisions, {
        repo,
        file: location.file,
        symbol: location.symbol,
      }),
    };
  };

  const send = async (text: string, location?: GearLocation): Promise<void> => {
    if (!settings().gearEnabled || activity() !== undefined) return;
    const history = data.chat.slice(-CHAT_CONTEXT);
    await addChat({
      at: Date.now(),
      role: 'user',
      text,
      ...(location !== undefined && { location }),
    });
    let answer: ChatEntry;
    try {
      const attachment =
        location === undefined ? undefined : await attachmentOf(location);
      const output = await runReply(
        'chat',
        chatPrompt({
          memory: data.memory.join('\n'),
          notices: data.records
            .filter(isOpenNotice)
            .map((record) => record.title),
          history,
          message: text,
          attachment,
        }),
        { jsonSchema: CHAT_REPLY_SCHEMA },
      );
      const reply = parseChatReply(output.structured, location !== undefined);
      if (reply === undefined) throw new Error('기어 답의 모양이 다름');
      answer = {
        at: Date.now(),
        role: 'gear',
        text: reply.reply,
        ...(reply.proposal !== undefined && {
          proposal: reply.proposal,
          ...(reply.proposal.kind === 'knowledge' && { location }),
        }),
      };
    } catch (error) {
      answer = {
        at: Date.now(),
        role: 'gear',
        text: `연결 실패: ${messageOf(error)}`,
      };
    }
    await addChat(answer);
  };

  const setMemory = async (lines: string[]): Promise<void> => {
    data.memory = lines;
    await deps.store.memory.write(lines);
    deps.onChange();
  };

  /** 지식은 결정 기록에, 기억은 기억에 */
  const save = async (entry: ChatEntry): Promise<boolean> => {
    const { proposal, location } = entry;
    if (proposal?.kind === 'memory') {
      await setMemory([...data.memory, `${proposal.title}: ${proposal.text}`]);
      return true;
    }
    if (proposal === undefined || location === undefined) return false;
    const filePath = await deps.resolveFile(location.file);
    if (filePath === undefined) return false;
    await deps.decisions.append([
      decisionFromProposal(proposal, location, {
        at: new Date().toISOString(),
        author: userInfo().username,
        repo: await projectNameOf(path.dirname(filePath), deps.files),
      }),
    ]);
    await loadDecisions();
    deps.onDecisionsChange();
    return true;
  };

  /** 제안 카드의 기록, 아니요. 이어지는 기어 말은 정해진 말 */
  const settle = async (at: number, accepted: boolean): Promise<void> => {
    const entry = data.chat.find(
      (item) => item.at === at && item.proposal !== undefined,
    );
    if (
      !settings().gearEnabled ||
      entry?.proposal === undefined ||
      proposalState(data.chat, at) !== 'pending'
    ) {
      return;
    }
    if (accepted && !(await save(entry))) {
      await addChat({
        at: Date.now(),
        role: 'gear',
        text: '기록할 파일을 열린 폴더에서 찾지 못했어요',
      });
      return;
    }
    await addChat({
      at: Date.now(),
      role: 'gear',
      text: settledLine(entry.proposal, entry.location, accepted),
      settles: { at, accepted },
    });
  };

  return {
    send,
    acceptProposal: (at: number) => settle(at, true),
    declineProposal: (at: number) => settle(at, false),
    addMemory: (text: string) => setMemory([...data.memory, text]),
    removeMemory: (index: number) =>
      setMemory(data.memory.filter((_line, at) => at !== index)),
  };
};
