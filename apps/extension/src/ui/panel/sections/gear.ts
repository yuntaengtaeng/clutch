import type { GearRecord } from '@clutch/core/gear/records';
import type { Gear } from '../../gear/gear';
import type { PanelSection, PostMessage } from '../panelSection';

/** 패널의 기어 한 줄과 시트 */
export const createGearSection = (deps: {
  post: PostMessage;
  gear: Gear;
  /** 알림이 가리키는 세션의 시프트 탭 */
  openShift: (sessionId: string) => Promise<void> | void;
  /** 맡긴 일의 claude -w 터미널 */
  openTask: (record: GearRecord) => Promise<void>;
}) => {
  const postGear = () => deps.post({ type: 'gear', gear: deps.gear.card() });
  const section = {
    handlers: {
      gearSend: ({ text, location }) => deps.gear.send(text, location),
      gearAcceptProposal: ({ at }) => deps.gear.acceptProposal(at),
      gearDeclineProposal: ({ at }) => deps.gear.declineProposal(at),
      gearOpenRecord: async ({ id }) => {
        const record = deps.gear.record(id);
        if (record?.kind === 'task') await deps.openTask(record);
        else if (record?.sessionId !== undefined)
          await deps.openShift(record.sessionId);
        if (record?.topic === 'conflict') await deps.gear.closeRecords([id]);
      },
      gearDispatch: ({ text }) => deps.gear.dispatch(text),
      gearCloseRecord: ({ id }) => deps.gear.closeRecords([id]),
      gearSeen: () => deps.gear.closeSeen(),
      gearAddMemory: ({ text }) => deps.gear.addMemory(text),
      gearRemoveMemory: ({ index }) => deps.gear.removeMemory(index),
    },
    onReady: postGear,
  } satisfies PanelSection;
  return { ...section, postGear };
};
