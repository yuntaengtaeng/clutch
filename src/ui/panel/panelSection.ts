import type { FromWebview, ToWebview } from './messages';

export type PostMessage = (message: ToWebview) => Promise<void>;

/** ready는 PanelProvider가 받아 각 섹션의 onReady로 전달 */
export type SectionMessage = Exclude<FromWebview, { type: 'ready' }>;
type SectionMessageType = SectionMessage['type'];

export type MessageHandlers = {
  [K in SectionMessageType]: (
    message: Extract<SectionMessage, { type: K }>,
  ) => Promise<void> | void;
};

/** 패널에 끼워 넣는 기능 단위, 맡은 메시지와 웹뷰 생명주기에 반응 */
export interface PanelSection {
  handlers?: Partial<MessageHandlers>;
  /** 웹뷰가 새로 만들어져 메시지를 받을 준비 완료 */
  onReady?: () => Promise<void>;
  onVisibilityChange?: (visible: boolean) => void;
  dispose?: () => void;
}

type HandledBy<Section> = Section extends { handlers: infer Handlers }
  ? keyof Handlers
  : never;

/** 등록한 섹션 중 누구도 처리하지 않는 메시지 종류 */
export type UnhandledMessages<Sections extends PanelSection[]> = Exclude<
  SectionMessageType,
  HandledBy<Sections[number]>
>;
