import type { ShiftTabKey } from '@clutch/protocol';
import type { GearRecord } from '@clutch/core/gear/records';
import type { Gear } from '../../gear/gear';
import type { PanelSection, PostMessage } from '../panelSection';

/** 패널의 기어 한 줄과 시트 */
export const createGearSection = (deps: {
  post: PostMessage;
  gear: Gear;
  /** 알림이 가리키는 세션의 시프트 탭 */
  openShift: (sessionId: string, tab?: ShiftTabKey) => Promise<void> | void;
  /** 맡긴 일의 claude -w 터미널 */
  openTask: (record: GearRecord) => Promise<void>;
  /** 문서 주소와 줄(0부터)의 리버스 */
  openReverse: (
    uri: string,
    line: number,
    symbol?: string,
  ) => Thenable<unknown>;
  showPanel: () => Thenable<unknown>;
  panelVisible: () => boolean;
}) => {
  const postGear = () => deps.post({ type: 'gear', gear: deps.gear.card() });
  let openChatOnReady = false;

  /** 패널을 보이고 기어 시트를 대화 화면으로, 웹뷰를 새로 만들면 준비 신호 뒤에 */
  const openChat = async (): Promise<void> => {
    const visible = deps.panelVisible();
    await deps.showPanel();
    if (visible) await deps.post({ type: 'gearOpenChat' });
    else openChatOnReady = true;
  };
  const section = {
    handlers: {
      gearSend: ({ text, location }) => deps.gear.send(text, location),
      gearAcceptProposal: ({ at }) => deps.gear.acceptProposal(at),
      gearDeclineProposal: ({ at }) => deps.gear.declineProposal(at),
      gearOpenRecord: async ({ id }) => {
        const record = deps.gear.record(id);
        if (record?.kind === 'task') await deps.openTask(record);
        else if (record?.sessionId !== undefined)
          await deps.openShift(
            record.sessionId,
            record.topic === 'conflict' ? 'plan' : undefined,
          );
        if (record?.topic === 'conflict') await deps.gear.closeRecords([id]);
      },
      gearDispatch: ({ text }) => deps.gear.dispatch(text),
      gearCloseRecord: ({ id }) => deps.gear.closeRecords([id]),
      openReverse: async ({ uri, line, symbol }) => {
        await deps.openReverse(uri, line, symbol);
      },
      gearSeen: () => deps.gear.closeSeen(),
      gearAddMemory: ({ text }) => deps.gear.addMemory(text),
      gearRemoveMemory: ({ index }) => deps.gear.removeMemory(index),
    },
    onReady: async () => {
      await postGear();
      if (!openChatOnReady) return;
      openChatOnReady = false;
      await deps.post({ type: 'gearOpenChat' });
    },
  } satisfies PanelSection;
  return { ...section, postGear, openChat };
};
