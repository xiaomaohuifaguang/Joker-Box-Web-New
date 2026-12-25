"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";

// 滑块指示器：把指示元素平移/缩放到容器内 [data-nav-key=activeKey] 的元素上。
// 直接写 DOM style（不走 setState，避开 set-state-in-effect）；容器尺寸变化（字体加载、文字加粗）
// 或 layoutKey 变化（菜单树异步加载完成）时重算。
// 从隐藏到出现时原地淡入，不从容器左端滑过来；之后切换才滑动。
// 约定：data-nav-key 打在 offsetParent 为容器的元素上（容器需 relative）。
export function useSlidingIndicator<I extends HTMLElement>(
  containerRef: RefObject<HTMLElement | null>,
  activeKey: string | null,
  layoutKey?: string,
) {
  const indicatorRef = useRef<I>(null);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const indicator = indicatorRef.current;
    if (!container || !indicator) return;

    const place = () => {
      const target = activeKey
        ? container.querySelector<HTMLElement>(`[data-nav-key="${CSS.escape(activeKey)}"]`)
        : null;
      if (!target) {
        indicator.style.opacity = "0";
        return;
      }
      const wasHidden = indicator.style.opacity !== "1";
      if (wasHidden) indicator.style.transition = "none";
      indicator.style.width = `${target.offsetWidth}px`;
      indicator.style.transform = `translateX(${target.offsetLeft}px)`;
      if (wasHidden) {
        void indicator.offsetWidth; // 强制回流，让上面的瞬移不带过渡
        indicator.style.transition = "";
      }
      indicator.style.opacity = "1";
    };

    place();
    const ro = new ResizeObserver(place);
    ro.observe(container);
    return () => ro.disconnect();
  }, [containerRef, activeKey, layoutKey]);

  return indicatorRef;
}
