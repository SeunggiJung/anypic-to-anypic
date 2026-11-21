import { num, str, type Ifd, type ParsedTiff, type Rational, type TagEntry } from "./tiff";

/**
 * 해석한 EXIF를 화면에 보여 줄 항목으로 정리한다.
 * 값은 언어와 무관한 형태(숫자·단위)로 만들고, 항목 이름과 Orientation·Flash 설명은 화면 쪽 문자열에서 붙인다.
 */

export type FieldId =
  | "Make"
  | "Model"
  | "LensMake"
  | "LensModel"
  | "BodySerialNumber"
  | "LensSerialNumber"
  | "DateTimeOriginal"
  | "ExposureTime"
  | "FNumber"
  | "ISO"
  | "FocalLength"
  | "ExposureBias"
  | "Flash"
  | "Dimensions"
  | "Orientation"
  | "Software"
  | "DateTime"
  | "Latitude"
  | "Longitude"
  | "Altitude"
  | "GPSDateTime"
  | "ImgDirection"
  | "Artist"
  | "Copyright"
  | "CameraOwnerName"
  | "ImageDescription"
  | "UserComment"
  | "HostComputer"
  | "MakerNote"
  | "Thumbnail";

export interface Field {
  id: FieldId;
  value: string;
  /** Orientation(1~8), Flash(발광 여부 0/1), MakerNote·Thumbnail(바이트 수)처럼 화면에서 다시 풀어 쓸 숫자 */
  raw?: number;
}

export interface GpsPosition {
  lat: number;
  lon: number;
  alt: number | null;
}

export interface FieldGroups {
  camera: Field[];
  capture: Field[];
  image: Field[];
  location: Field[];
  other: Field[];
  gps: GpsPosition | null;
  /** 세 IFD(IFD0·Exif·GPS)에 들어 있는 태그 수 합계 */
  tagCount: number;
}

function round(x: number, digits: number): string {
  return String(Number(x.toFixed(digits)));
}

function exifDate(s: string | null, offset: string | null): string | null {
  if (!s) return null;
  const m = /^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}:\d{2}:\d{2})/.exec(s);
  const base = m ? `${m[1]}-${m[2]}-${m[3]} ${m[4]}` : s;
  return offset ? `${base} (UTC${offset})` : base;
}

function rationals(e: TagEntry | undefined): Rational[] | null {
  const v = e?.value;
  if (!Array.isArray(v) || v.length === 0 || typeof v[0] === "number") return null;
  return v as Rational[];
}

/** 도·분·초 유리수 3개 → 10진수 도. 분모가 0이면 null */
export function dmsToDecimal(dms: Rational[] | null, ref: string | null): number | null {
  if (!dms || dms.length < 1) return null;
  let total = 0;
  const scale = [1, 60, 3600];
  for (let i = 0; i < Math.min(3, dms.length); i++) {
    const { num: n, den } = dms[i];
    if (den === 0) {
      if (n === 0) continue; // 0/0은 값 없음으로 본다
      return null;
    }
    total += n / den / scale[i];
  }
  const r = (ref ?? "").toUpperCase();
  return r === "S" || r === "W" ? -total : total;
}

function gpsPosition(gps: Ifd): GpsPosition | null {
  const lat = dmsToDecimal(rationals(gps.get(0x0002)), str(gps.get(0x0001)));
  const lon = dmsToDecimal(rationals(gps.get(0x0004)), str(gps.get(0x0003)));
  if (lat === null || lon === null) return null;
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  let alt = num(gps.get(0x0006));
  if (alt !== null && num(gps.get(0x0005)) === 1) alt = -alt;
  return { lat, lon, alt };
}

function exposure(seconds: number): string {
  if (seconds <= 0) return `${seconds} s`;
  if (seconds < 1) {
    const inv = 1 / seconds;
    return Math.abs(inv - Math.round(inv)) < 0.05 ? `1/${Math.round(inv)} s` : `${round(seconds, 4)} s`;
  }
  return `${round(seconds, 1)} s`;
}

function userComment(e: TagEntry | undefined, little: boolean): string | null {
  const v = e?.value;
  if (!(v instanceof Uint8Array) || v.length <= 8) return null;
  const code = String.fromCharCode(...v.subarray(0, 8)).replace(/\0+$/, "");
  const body = v.subarray(8);
  let text: string;
  if (code === "UNICODE") text = new TextDecoder(little ? "utf-16le" : "utf-16be").decode(body);
  else if (code === "ASCII" || code === "") text = new TextDecoder("utf-8").decode(body);
  else return `(${body.length} bytes)`;
  text = text.replace(/\0/g, "").trim();
  return text || null;
}

export function describeTiff(t: ParsedTiff | null): FieldGroups {
  const groups: FieldGroups = { camera: [], capture: [], image: [], location: [], other: [], gps: null, tagCount: 0 };
  if (!t) return groups;
  const { ifd0, exif, gps } = t;
  groups.tagCount = ifd0.size + exif.size + gps.size;

  const add = (list: Field[], id: FieldId, value: string | null, raw?: number) => {
    if (value !== null && value !== "") list.push(raw === undefined ? { id, value } : { id, value, raw });
  };

  // 카메라
  add(groups.camera, "Make", str(ifd0.get(0x010f)));
  add(groups.camera, "Model", str(ifd0.get(0x0110)));
  add(groups.camera, "LensMake", str(exif.get(0xa433)));
  add(groups.camera, "LensModel", str(exif.get(0xa434)));
  add(groups.camera, "BodySerialNumber", str(exif.get(0xa431)));
  add(groups.camera, "LensSerialNumber", str(exif.get(0xa435)));

  // 촬영 설정
  add(groups.capture, "DateTimeOriginal", exifDate(str(exif.get(0x9003)), str(exif.get(0x9011))));
  const et = num(exif.get(0x829a));
  if (et !== null) add(groups.capture, "ExposureTime", exposure(et));
  const fn = num(exif.get(0x829d));
  if (fn !== null) add(groups.capture, "FNumber", `f/${round(fn, 1)}`);
  const iso = num(exif.get(0x8827));
  if (iso !== null) add(groups.capture, "ISO", `ISO ${iso}`);
  const fl = num(exif.get(0x920a));
  if (fl !== null) {
    const f35 = num(exif.get(0xa405));
    add(groups.capture, "FocalLength", `${round(fl, 1)} mm${f35 ? ` (35 mm: ${f35} mm)` : ""}`);
  }
  const eb = num(exif.get(0x9204));
  if (eb !== null) add(groups.capture, "ExposureBias", `${eb > 0 ? "+" : ""}${round(eb, 1)} EV`);
  const flash = num(exif.get(0x9209));
  if (flash !== null) add(groups.capture, "Flash", String(flash & 1), flash & 1);

  // 이미지
  const w = num(exif.get(0xa002)) ?? num(ifd0.get(0x0100));
  const h = num(exif.get(0xa003)) ?? num(ifd0.get(0x0101));
  if (w && h) add(groups.image, "Dimensions", `${w} × ${h}`);
  const orientation = num(ifd0.get(0x0112));
  if (orientation !== null) add(groups.image, "Orientation", String(orientation), orientation);
  add(groups.image, "Software", str(ifd0.get(0x0131)));
  add(groups.image, "DateTime", exifDate(str(ifd0.get(0x0132)), str(exif.get(0x9010))));

  // 위치
  groups.gps = gpsPosition(gps);
  if (groups.gps) {
    add(groups.location, "Latitude", round(groups.gps.lat, 6));
    add(groups.location, "Longitude", round(groups.gps.lon, 6));
    if (groups.gps.alt !== null) add(groups.location, "Altitude", `${round(groups.gps.alt, 1)} m`);
  }
  const gpsDate = str(gps.get(0x001d));
  const gpsTime = rationals(gps.get(0x0007));
  if (gpsDate || gpsTime) {
    const hms = gpsTime
      ? gpsTime
          .slice(0, 3)
          .map((r) => String(Math.floor(r.den ? r.num / r.den : 0)).padStart(2, "0"))
          .join(":")
      : "";
    add(groups.location, "GPSDateTime", `${(gpsDate ?? "").replace(/:/g, "-")} ${hms} UTC`.trim());
  }
  const dir = num(gps.get(0x0011));
  if (dir !== null) add(groups.location, "ImgDirection", `${round(dir, 1)}°`);

  // 그 밖에 사람을 특정할 수 있는 정보
  add(groups.other, "Artist", str(ifd0.get(0x013b)));
  add(groups.other, "Copyright", str(ifd0.get(0x8298)));
  add(groups.other, "CameraOwnerName", str(exif.get(0xa430)));
  add(groups.other, "ImageDescription", str(ifd0.get(0x010e)));
  add(groups.other, "UserComment", userComment(exif.get(0x9286), t.littleEndian));
  add(groups.other, "HostComputer", str(ifd0.get(0x013c)));
  const mn = exif.get(0x927c);
  if (mn) add(groups.other, "MakerNote", `${mn.count}`, mn.count);
  if (t.thumbnailBytes > 0) add(groups.other, "Thumbnail", `${t.thumbnailBytes}`, t.thumbnailBytes);

  return groups;
}
