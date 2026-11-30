/** 도트 빈칸 채우기: 하루 5문제, 보기 4개 중 빠진 색 고르기 */
export const PIXEL_QUESTIONS = 5;
export const PIXEL_SCALE = 8;

export function pixelEmoji(correct: boolean): "🟩" | "⬜" {
  return correct ? "🟩" : "⬜";
}
