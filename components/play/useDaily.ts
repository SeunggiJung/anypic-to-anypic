"use client";

import { useEffect, useState } from "react";
import { puzzleNumber } from "@/lib/play/daily";
import { PLAY_STORAGE_KEY } from "@/lib/play/storage";

/** 오늘의 문제 번호와 저장소 사용 가능 여부. 서버 렌더링 중에는 null(로딩 표시) — 날짜는 기기마다 달라서 */
export function useDaily(): { n: number; storageOk: boolean } | null {
  const [v, setV] = useState<{ n: number; storageOk: boolean } | null>(null);
  useEffect(() => {
    let storageOk = false;
    try {
      const probe = `${PLAY_STORAGE_KEY}.probe`;
      localStorage.setItem(probe, "1");
      localStorage.removeItem(probe);
      storageOk = true;
    } catch {
      storageOk = false;
    }
    // 페이지를 연 순간의 번호를 고정한다(자정을 넘겨도 열린 문제는 그대로)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 기기 날짜는 클라이언트에서만 알 수 있다
    setV({ n: puzzleNumber(new Date()), storageOk });
  }, []);
  return v;
}
