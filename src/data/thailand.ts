export const STORAGE_KEY = 'np26-santa';
export const TOTAL_GIFTS = 5_000_000;
export const LOOP_DURATION_MS = 1_200_000; // 20 minutes per full loop
export const LEG_DURATION_SEC = 300; // 5 minutes per leg
export const SLEIGH_SPEED_KMH = 1_420;

export const DELIVERY_START_MS = Date.parse('2026-12-24T00:00:00+07:00');
export const DELIVERY_END_MS = Date.parse('2027-01-03T00:00:00+07:00');

export interface RouteStop {
  id: string;
  name: string;
  shortLabel: string;
  lon: number;
  lat: number;
  labelX: number;
  labelY: number;
  landmarks: string;
}

export const ROUTE_STOPS: RouteStop[] = [
  {
    id: 'isan',
    name: 'ภาคอีสาน',
    shortLabel: 'ภาคอีสาน',
    lon: 103,
    lat: 16.2,
    labelX: 256,
    labelY: 162,
    landmarks: 'ขอนแก่น · นครราชสีมา · อุบลราชธานี',
  },
  {
    id: 'central',
    name: 'กรุงเทพฯ/ภาคกลาง',
    shortLabel: 'กรุงเทพฯ/กลาง',
    lon: 100.5,
    lat: 13.75,
    labelX: 136,
    labelY: 252,
    landmarks: 'กรุงเทพฯ · พระนครศรีอยุธยา · ชลบุรี',
  },
  {
    id: 'north',
    name: 'ภาคเหนือ',
    shortLabel: 'ภาคเหนือ',
    lon: 99,
    lat: 18.8,
    labelX: 88,
    labelY: 58,
    landmarks: 'เชียงใหม่ · เชียงราย · ลำปาง',
  },
  {
    id: 'south',
    name: 'ภาคใต้',
    shortLabel: 'ภาคใต้',
    lon: 99.6,
    lat: 8.6,
    labelX: 108,
    labelY: 520,
    landmarks: 'ภูเก็ต · สุราษฎร์ธานี · สงขลา',
  },
];

export const THAILAND_COORDS: [number, number][] = [
  [99.9, 20.45],
  [100.5, 20.2],
  [100.6, 19.5],
  [101.25, 19.5],
  [101, 18.4],
  [101.15, 17.45],
  [102.1, 18.2],
  [102.7, 17.85],
  [103.4, 18.4],
  [104, 18.3],
  [104.75, 17.5],
  [104.75, 16.6],
  [105.6, 15.7],
  [105.5, 14.35],
  [104.8, 14.4],
  [103, 14.35],
  [102.35, 13.55],
  [102.9, 11.65],
  [102.3, 12.2],
  [101.7, 12.65],
  [100.9, 12.65],
  [100.9, 13.5],
  [100, 13.4],
  [99.95, 12.5],
  [99.2, 10.5],
  [99.25, 9.3],
  [99.9, 9.3],
  [100, 8.5],
  [100.6, 7.2],
  [101.3, 6.85],
  [102.1, 6.25],
  [101.8, 5.75],
  [101.1, 5.65],
  [100.75, 6.45],
  [100.1, 6.4],
  [99.3, 7.3],
  [98.3, 8.2],
  [98.4, 9],
  [98.6, 9.9],
  [99.2, 11],
  [99.6, 11.8],
  [99.1, 13.2],
  [98.2, 15.1],
  [98.9, 16.35],
  [97.7, 17.7],
  [97.4, 18.5],
  [97.8, 19.6],
  [98.9, 19.75],
];

export function projectToMap(lon: number, lat: number): [number, number] {
  return [(lon - 97) * 40, (20.8 - lat) * 40];
}

export const THAILAND_POLYGON_POINTS = THAILAND_COORDS.map(([lon, lat]) =>
  projectToMap(lon, lat).join(',')
).join(' ');

export const ROUTE_POLYLINE_POINTS = [...ROUTE_STOPS, ROUTE_STOPS[0]]
  .map((stop) => projectToMap(stop.lon, stop.lat).join(','))
  .join(' ');

export interface FlightSnapshot {
  now: number;
  legIndex: number;
  legProgress: number;
  fromStop: RouteStop;
  toStop: RouteStop;
  lon: number;
  lat: number;
  x: number;
  y: number;
  secondsLeft: number;
  giftsRemaining: number;
  giftsRatio: number;
  thaiTime: string;
}

export function getFlightSnapshot(now: number = Date.now()): FlightSnapshot {
  const t = ((now % LOOP_DURATION_MS) / LOOP_DURATION_MS) * ROUTE_STOPS.length;
  const legIndex = Math.floor(t);
  const legProgress = t - legIndex;
  const fromStop = ROUTE_STOPS[legIndex];
  const toStop = ROUTE_STOPS[(legIndex + 1) % ROUTE_STOPS.length];

  const lon = fromStop.lon + (toStop.lon - fromStop.lon) * legProgress;
  const lat = fromStop.lat + (toStop.lat - fromStop.lat) * legProgress;
  const [x, y] = projectToMap(lon, lat);
  const secondsLeft = Math.ceil((1 - legProgress) * LEG_DURATION_SEC);

  const giftsRatio = Math.min(
    1,
    Math.max(0, (DELIVERY_END_MS - now) / (DELIVERY_END_MS - DELIVERY_START_MS))
  );
  const giftsRemaining = Math.ceil(TOTAL_GIFTS * giftsRatio);

  let thaiTime = '';
  try {
    thaiTime = new Date(now).toLocaleTimeString('en-GB', {
      timeZone: 'Asia/Bangkok',
    });
  } catch {
    const bangkok = new Date(now + 7 * 3600 * 1000);
    thaiTime = `${String(bangkok.getUTCHours()).padStart(2, '0')}:${String(
      bangkok.getUTCMinutes()
    ).padStart(2, '0')}:${String(bangkok.getUTCSeconds()).padStart(2, '0')}`;
  }

  return {
    now,
    legIndex,
    legProgress,
    fromStop,
    toStop,
    lon,
    lat,
    x,
    y,
    secondsLeft,
    giftsRemaining,
    giftsRatio,
    thaiTime,
  };
}

export function formatCountdown(secondsLeft: number): string {
  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export const THAI_PROVINCES: string[] = [
  'กรุงเทพมหานคร', 'กระบี่', 'กาญจนบุรี', 'กาฬสินธุ์', 'กำแพงเพชร',
  'ขอนแก่น', 'จันทบุรี', 'ฉะเชิงเทรา', 'ชลบุรี', 'ชัยนาท',
  'ชัยภูมิ', 'ชุมพร', 'เชียงราย', 'เชียงใหม่', 'ตรัง',
  'ตราด', 'ตาก', 'นครนายก', 'นครปฐม', 'นครพนม',
  'นครราชสีมา', 'นครศรีธรรมราช', 'นครสวรรค์', 'นนทบุรี', 'นราธิวาส',
  'น่าน', 'บึงกาฬ', 'บุรีรัมย์', 'ปทุมธานี', 'ประจวบคีรีขันธ์',
  'ปราจีนบุรี', 'ปัตตานี', 'พระนครศรีอยุธยา', 'พะเยา', 'พังงา',
  'พัทลุง', 'พิจิตร', 'พิษณุโลก', 'เพชรบุรี', 'เพชรบูรณ์',
  'แพร่', 'ภูเก็ต', 'มหาสารคาม', 'มุกดาหาร', 'แม่ฮ่องสอน',
  'ยโสธร', 'ยะลา', 'ร้อยเอ็ด', 'ระนอง', 'ระยอง',
  'ราชบุรี', 'ลพบุรี', 'ลำปาง', 'ลำพูน', 'เลย',
  'ศรีสะเกษ', 'สกลนคร', 'สงขลา', 'สตูล', 'สมุทรปราการ',
  'สมุทรสงคราม', 'สมุทรสาคร', 'สระแก้ว', 'สระบุรี', 'สิงห์บุรี',
  'สุโขทัย', 'สุพรรณบุรี', 'สุราษฎร์ธานี', 'สุรินทร์', 'หนองคาย',
  'หนองบัวลำภู', 'อ่างทอง', 'อำนาจเจริญ', 'อุดรธานี', 'อุตรดิตถ์',
  'อุทัยธานี', 'อุบลราชธานี',
];

export const NICKNAME_MAX = 20;
export const PROVINCE_MAX = 30;
export const WISH_MAX = 50;
export const WISH_CODE_REGEX = /^NP26-TH-[1-9][0-9]{3}$/;

export interface WishPass {
  n: string; // ชื่อเล่น
  p: string; // จังหวัด
  w: string; // สิ่งที่อยากได้
  c: string; // รหัส NP26-TH-XXXX
  createdAt?: number;
}

export interface WishRecord {
  id: string;
  nickname: string;
  province: string;
  wish: string;
  code: string;
  createdAt: number | null;
}
