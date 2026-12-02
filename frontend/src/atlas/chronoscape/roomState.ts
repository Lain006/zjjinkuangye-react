/* Chronoscape, Copyright (c) 2026 Ijlal Ahmad. MIT. See /atlas/CHRONOSCAPE-LICENSE.txt.
 * Adapted from upstream at 488c861f9720a22b54f07192f7d936ce3759316b. */
import { create } from "zustand";

/** A label that follows the pointer over something in the room. */
const names: Record<string, string> = {
  "An armillary sphere": "浑仪",
  "An oil lamp": "油灯",
  "Inkwell and quill": "墨水瓶与鹅毛笔",
  "A stand of rolled charts": "测绘图卷桶",
  "A plan chest": "图版柜",
  "The writing drawer": "笔墨与封印抽屉",
  "The map maker's instruments": "测绘仪器抽屉",
  "Brass dividers": "黄铜分规",
  "A pocket compass": "袖珍罗盘",
  "A reading glass": "读图放大镜",
  "A goose quill and ink": "鹅毛笔与墨水",
  "A seal and sealing wax": "印章与封蜡",
  "A tallow candle": "油脂蜡烛",
  "A mariner's quadrant": "四分仪",
  "A cross-staff": "十字测高仪",
}

const instructions: Record<string, string> = {
  "Click to set it turning": "点击转动",
  "Click to draw one out": "点击抽出卷轴",
  "Click to close the drawer": "点击合上抽屉",
  "Click to open the top drawer": "点击打开上层抽屉",
  "Click to close": "点击关闭",
  "Click to pull it out": "点击拉开抽屉",
  "Click to walk them": "点击沿比例尺逐段丈量",
  "Click to jostle it": "点击拨动指针",
  "Click to read the chart": "点击移动放大镜读图",
  "Click to sign the slip": "点击用手稿笔签名",
  "Click to seal the slip": "点击给手稿封蜡",
  "Click to sight a star": "点击观测星体角度",
  "Click to slide the cross": "点击滑动横尺",
  "Click to put it out": "点击熄灯",
  "Click to light it for the evening": "点击点灯",
  "Click to snuff it": "点击吹灭",
  "Click to light it": "点击点亮",
}

export type Tip = { title: string; text?: string; hint?: string } | null;

/** The room's shared state: what is hovered, the pointer label, the lamp, the drawers, the register. */
export const useRoom = create<{
  still: boolean;
  setStill: (still: boolean) => void;
  tip: Tip;
  setTip: (t: Tip) => void;
  evening: boolean;
  toggleEvening: () => void;
  drawer: "writing" | "instruments" | null;
  setDrawer: (d: "writing" | "instruments" | null) => void;
  register: boolean;
  setRegister: (on: boolean) => void;
}>((set) => ({
  still: false,
  setStill: (still) => set({ still }),
  tip: null,
  setTip: (tip) => set({ tip: tip && { ...tip, title: names[tip.title] ?? tip.title, hint: tip.hint && (instructions[tip.hint] ?? tip.hint) } }),
  evening: false,
  toggleEvening: () => set((s) => ({ evening: !s.evening })),
  drawer: null,
  setDrawer: (drawer) => set({ drawer }),
  register: false,
  setRegister: (register) => set({ register }),
}));

/** Pointer-label helpers for a 3D object: show on over, clear on out (only if it is still ours). */
export function tipHandlers(tip: NonNullable<Tip>, cursor = "pointer") {
  return {
    onPointerOver: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      useRoom.getState().setTip(tip);
      document.body.style.cursor = cursor;
    },
    onPointerOut: () => {
      if (useRoom.getState().tip?.title === (names[tip.title] ?? tip.title)) useRoom.getState().setTip(null);
      document.body.style.cursor = "";
    },
  };
}
