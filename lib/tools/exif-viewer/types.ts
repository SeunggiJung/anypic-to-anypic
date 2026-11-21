import type { ParsedTiff } from "./tiff";

export type ContainerFormat = "jpg" | "png" | "webp" | "heic";

/**
 * 파일 안에서 찾은 메타데이터 덩어리.
 * - exif: EXIF(TIFF) 블록, xmp: Adobe XMP, iptc: Photoshop/IPTC(APP13), comment: JPEG 주석(COM)
 * - mpf: 다중 사진 정보(APP2 MPF), thumbnail: JFIF 확장 썸네일, text: PNG 텍스트 청크, time: PNG tIME
 * - app: 그 밖의 APPn, trailing: 이미지 끝(EOI) 뒤에 붙은 데이터
 * - icc/jfif/adobe: 색·디코딩에 필요한 정보라 지우지 않는다(removable=false)
 */
export type MetaKind =
  | "exif"
  | "xmp"
  | "iptc"
  | "comment"
  | "mpf"
  | "thumbnail"
  | "text"
  | "time"
  | "app"
  | "trailing"
  | "icc"
  | "jfif"
  | "adobe";

export interface MetaBlock {
  kind: MetaKind;
  /** 블록 크기(바이트, 마커·헤더 포함) */
  bytes: number;
  /** 사람이 읽을 보조 정보: APP 번호, PNG 텍스트 키워드 등 */
  detail?: string;
  /** 지우기 대상인가 (색 프로필처럼 화면 표시에 필요한 것은 false) */
  removable: boolean;
}

export interface MetadataReport {
  format: ContainerFormat;
  /** 해석한 EXIF. EXIF가 없거나 읽을 수 없으면 null */
  tiff: ParsedTiff | null;
  blocks: MetaBlock[];
  /** 구조를 끝까지 읽지 못했을 때(잘린 파일 등) */
  damaged: boolean;
}

export type StripMode =
  /** 무손실: 메타데이터를 모두 지우되, 회전 방향(Orientation)만 담은 최소 EXIF를 다시 넣는다 (방향이 1이면 아무것도 넣지 않음) */
  | "keepOrientation"
  /** 무손실: 회전 방향까지 모두 지운다 (세로 사진이 눕혀 보일 수 있음) */
  | "all";

export interface StripResult {
  bytes: Uint8Array;
  removed: MetaBlock[];
  /** keepOrientation 모드에서 다시 넣은 방향 값 (넣지 않았으면 null) */
  keptOrientation: number | null;
}

export class StripError extends Error {
  constructor(public code: "unsupported" | "damaged") {
    super(code);
  }
}
