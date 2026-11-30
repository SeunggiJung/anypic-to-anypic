/** HEX 맞히기: 색을 보고 6자리 HEX를 6번 안에 */

export const MAX_GUESSES = 6;

export type HexDigitJudge = { status: "exact" | "near" | "far"; dir: "up" | "down" | null };

export function hexTarget(rand: () => number): string {
  return [0, 1, 2].map(() => Math.floor(rand() * 256).toString(16).padStart(2, "0")).join("").toUpperCase();
}

/** 공백·앞의 #·소문자를 허용하고 정확히 6자리 HEX만 받는다 (3자리 축약은 받지 않음) */
export function parseHexGuess(input: string): string | null {
  const s = input.trim().replace(/^#/, "");
  return /^[0-9a-fA-F]{6}$/.test(s) ? s.toUpperCase() : null;
}

/** 자리별 판정. 가까움 = 차이 2 이내. dir "up" = 정답 자리가 더 큼 */
export function judgeHex(guess: string, answer: string): HexDigitJudge[] {
  return [...answer].map((a, i) => {
    const d = parseInt(a, 16) - parseInt(guess[i], 16);
    if (d === 0) return { status: "exact", dir: null };
    return { status: Math.abs(d) <= 2 ? "near" : "far", dir: d > 0 ? "up" : "down" };
  });
}

export function hexShareRow(judge: HexDigitJudge[]): string {
  return judge.map((j) => (j.status === "exact" ? "🟩" : j.status === "near" ? "🟨" : "⬜")).join("");
}
