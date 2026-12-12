import {
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useRef,
  useState,
} from 'react';

/** 손가락이 이만큼 움직여야 끌기로 보고, 그 전에는 클릭 */
const DRAG_START_PX = 4;

export interface SortDrag {
  from: number;
  over: number;
}

/**
 * 포인터로 끌어 순서 바꾸기, 놓은 자리에 가장 가까운 항목 위치로 이동
 * 손잡이에서 위, 아래(왼쪽, 오른쪽) 화살표 키로도 한 칸씩 이동
 */
export const useSortable = (
  count: number,
  onMove: (from: number, to: number) => void,
) => {
  const items = useRef<(HTMLElement | null)[]>([]);
  const dragged = useRef(false);
  const [drag, setDrag] = useState<SortDrag | undefined>();

  const nearest = (x: number, y: number): number => {
    let best = 0;
    let bestDistance = Infinity;
    items.current.slice(0, count).forEach((element, index) => {
      if (element === null) return;
      const rect = element.getBoundingClientRect();
      const distance = Math.hypot(
        rect.left + rect.width / 2 - x,
        rect.top + rect.height / 2 - y,
      );
      if (distance < bestDistance) {
        best = index;
        bestDistance = distance;
      }
    });
    return best;
  };

  const itemRef = (index: number) => (element: HTMLElement | null) => {
    items.current[index] = element;
  };

  const handleProps = (index: number) => ({
    onPointerDown: (event: ReactPointerEvent) => {
      if (event.button !== 0) return;
      const startX = event.clientX;
      const startY = event.clientY;
      let over: number | undefined;
      const move = (moved: PointerEvent) => {
        if (
          over === undefined &&
          Math.hypot(moved.clientX - startX, moved.clientY - startY) <
            DRAG_START_PX
        )
          return;
        over = nearest(moved.clientX, moved.clientY);
        setDrag({ from: index, over });
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        setDrag(undefined);
        dragged.current = over !== undefined;
        if (over !== undefined && over !== index) onMove(index, over);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    },
    onKeyDown: (event: KeyboardEvent) => {
      const step =
        event.key === 'ArrowUp' || event.key === 'ArrowLeft'
          ? -1
          : event.key === 'ArrowDown' || event.key === 'ArrowRight'
            ? 1
            : 0;
      const to = index + step;
      if (step === 0 || to < 0 || to >= count) return;
      event.preventDefault();
      onMove(index, to);
    },
  });

  /** 방금 끌기로 끝난 포인터면 true, 그 뒤 오는 클릭을 무시할 때 사용 */
  const consumeDrag = (): boolean => {
    const was = dragged.current;
    dragged.current = false;
    return was;
  };

  return { drag, itemRef, handleProps, consumeDrag };
};
