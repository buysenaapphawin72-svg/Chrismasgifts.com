import {
  FlightSnapshot,
  ROUTE_POLYLINE_POINTS,
  ROUTE_STOPS,
  RouteStop,
  SLEIGH_SPEED_KMH,
  THAILAND_POLYGON_POINTS,
  TOTAL_GIFTS,
  formatCountdown,
  projectToMap,
} from '../data/thailand';

interface ThailandRadarMapProps {
  snapshot: FlightSnapshot;
  selectedStopId: string | null;
  onSelectStop: (id: string | null) => void;
}

const GRID_VERTICAL = [0, 60, 120, 180, 240, 300, 360];
const GRID_HORIZONTAL = [0, 62, 124, 186, 248, 310, 372, 434, 496, 558, 620];

export function ThailandRadarMap({
  snapshot,
  selectedStopId,
  onSelectStop,
}: ThailandRadarMapProps) {
  const [fromX, fromY] = projectToMap(snapshot.fromStop.lon, snapshot.fromStop.lat);
  const [toX, toY] = projectToMap(snapshot.toStop.lon, snapshot.toStop.lat);

  const selectedStop: RouteStop | undefined = ROUTE_STOPS.find(
    (s) => s.id === selectedStopId
  );

  const giftsPercent = Math.round(snapshot.giftsRatio * 100);

  return (
    <section
      aria-label="แผนที่เรดาร์ตามรอยซานต้า"
      className="flex flex-col rounded-2xl border-2 border-amber-400/90 bg-[#FFFDF7] p-4 shadow-xl sm:p-5"
    >
      {/* Map top summary */}
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b border-amber-200/80 pb-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-red-700">
            เรดาร์เหนือน่านฟ้าไทย
          </h2>
          <p className="mt-0.5 text-sm font-medium text-slate-800">
            ออกจาก{snapshot.fromStop.name} · ถึง{snapshot.toStop.name}ในอีก{' '}
            <span className="font-mono font-semibold text-red-700 tabular-nums">
              {formatCountdown(snapshot.secondsLeft)}
            </span>{' '}
            นาที
          </p>
        </div>
        <div className="font-mono text-xs text-slate-600 tabular-nums">
          {snapshot.lat.toFixed(4)}° N, {snapshot.lon.toFixed(4)}° E
        </div>
      </div>

      {/* SVG Map Canvas */}
      <div className="relative overflow-hidden rounded-xl border border-sky-200 bg-gradient-to-b from-sky-200 via-sky-100 to-fuchsia-100">
        <svg
          viewBox="-10 -5 390 635"
          role="img"
          aria-label="แผนที่ประเทศไทยและตำแหน่งซานต้า"
          className="mx-auto block h-auto max-h-[500px] w-full select-none"
        >
          <defs>
            <radialGradient id="sleighGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#DC2626" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#DC2626" stopOpacity="0" />
            </radialGradient>
            <filter id="landShadow" x="-10%" y="-10%" width="120%" height="120%">
              <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#14532D" floodOpacity="0.22" />
            </filter>
          </defs>

          {/* Radar grid and range rings */}
          <g stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="1" fill="none">
            {GRID_VERTICAL.map((x) => (
              <path key={`v-${x}`} d={`M${x} 0V620`} />
            ))}
            {GRID_HORIZONTAL.map((y) => (
              <path key={`h-${y}`} d={`M0 ${y}H370`} />
            ))}
            <circle cx="180" cy="300" r="100" strokeDasharray="4 6" />
            <circle cx="180" cy="300" r="200" strokeDasharray="4 6" />
          </g>

          {/* Thailand polygon */}
          <polygon
            points={THAILAND_POLYGON_POINTS}
            fill="#86EFAC"
            stroke="#15803D"
            strokeWidth="2"
            strokeLinejoin="round"
            filter="url(#landShadow)"
          />

          {/* Full closed flight route */}
          <polyline
            points={ROUTE_POLYLINE_POINTS}
            fill="none"
            stroke="#1D4ED8"
            strokeWidth="2"
            strokeDasharray="4 7"
            opacity="0.45"
          />

          {/* Completed part of active leg */}
          <line
            x1={fromX}
            y1={fromY}
            x2={snapshot.x}
            y2={snapshot.y}
            stroke="#DC2626"
            strokeWidth="2.8"
            strokeLinecap="round"
            opacity="0.85"
          />

          {/* Remaining part of active leg */}
          <line
            x1={snapshot.x}
            y1={snapshot.y}
            x2={toX}
            y2={toY}
            stroke="#B91C1C"
            strokeWidth="2.2"
            strokeDasharray="5 5"
            className="animate-dash-flow"
          />

          {/* Region waypoints & labels */}
          {ROUTE_STOPS.map((stop, idx) => {
            const [sx, sy] = projectToMap(stop.lon, stop.lat);
            const isFrom = idx === snapshot.legIndex;
            const isTo = idx === (snapshot.legIndex + 1) % ROUTE_STOPS.length;
            const isSelected = selectedStopId === stop.id;

            return (
              <g
                key={stop.id}
                role="button"
                tabIndex={0}
                aria-label={`ดูรายละเอียด${stop.name}`}
                className="cursor-pointer focus:outline-none"
                onClick={() => onSelectStop(isSelected ? null : stop.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectStop(isSelected ? null : stop.id);
                  }
                }}
              >
                <circle
                  cx={sx}
                  cy={sy}
                  r={isSelected ? 10 : isTo ? 7.5 : 5.5}
                  fill={isFrom ? '#15803D' : isTo ? '#DC2626' : '#1E3A8A'}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <text
                  x={stop.labelX}
                  y={stop.labelY}
                  fontSize="13.5"
                  fontWeight={isFrom || isTo || isSelected ? '700' : '600'}
                  textAnchor="middle"
                  fill={isTo ? '#991B1B' : isFrom ? '#14532D' : '#0F172A'}
                  stroke="#FFFFFF"
                  strokeWidth="3.5"
                  paintOrder="stroke"
                >
                  {stop.shortLabel}
                </text>
              </g>
            );
          })}

          {/* Santa sleigh marker */}
          <g transform={`translate(${snapshot.x}, ${snapshot.y})`}>
            <circle r="22" fill="url(#sleighGlow)" />
            <circle
              r="14"
              fill="#DC2626"
              opacity="0.3"
              className="animate-radar-pulse"
            />
            <circle r="5.5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.5" />
            <g className="animate-santa-bob">
              <text
                y="-12"
                fontSize="26"
                textAnchor="middle"
                style={{ filter: 'drop-shadow(0 2px 3px rgba(15,23,42,0.28))' }}
              >
                🦌🛷🎅
              </text>
            </g>
          </g>
        </svg>

        {/* Optional selected stop popover inside map */}
        {selectedStop && (
          <div className="absolute right-3 bottom-3 left-3 flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-white/95 px-3.5 py-2.5 text-sm shadow-md backdrop-blur-sm">
            <div className="min-w-0">
              <div className="font-bold text-slate-900">{selectedStop.name}</div>
              <div className="truncate text-xs text-slate-600">
                {selectedStop.landmarks}
              </div>
            </div>
            <div className="shrink-0 font-mono text-xs text-slate-500 tabular-nums">
              {selectedStop.lat.toFixed(2)}°N {selectedStop.lon.toFixed(2)}°E
            </div>
          </div>
        )}
      </div>

      {/* Live metrics footer row (unboxed tabular layout) */}
      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-amber-200/80 pt-3.5 sm:grid-cols-3">
        <div>
          <div className="text-xs text-slate-500">ความเร็วเลื่อน</div>
          <div className="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums">
            {SLEIGH_SPEED_KMH.toLocaleString('en-US')} km/h
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">เวลาไทยปัจจุบัน</div>
          <div className="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums">
            {snapshot.thaiTime}
          </div>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <div className="text-xs text-slate-500">ของขวัญในเลื่อนซานต้า</div>
          <div className="mt-0.5 font-mono text-base font-semibold text-emerald-700 tabular-nums">
            {snapshot.giftsRemaining.toLocaleString('en-US')} ชิ้น
          </div>
        </div>
      </div>

      {/* Subtle gift inventory bar */}
      <div className="mt-3">
        <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
          <span>ปริมาณของขวัญคงเหลือ</span>
          <span className="font-mono tabular-nums">
            {giftsPercent}% จาก {TOTAL_GIFTS.toLocaleString('en-US')} ชิ้น
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-200/90">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-600 via-amber-500 to-red-600 transition-all duration-500"
            style={{ width: `${Math.max(2, giftsPercent)}%` }}
          />
        </div>
      </div>

      {/* Quick clickable route strip */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {ROUTE_STOPS.map((stop, idx) => {
          const isActiveLegFrom = idx === snapshot.legIndex;
          const isNextStop = idx === (snapshot.legIndex + 1) % ROUTE_STOPS.length;
          const isSelected = selectedStopId === stop.id;
          return (
            <button
              key={stop.id}
              type="button"
              onClick={() => onSelectStop(isSelected ? null : stop.id)}
              className={`min-h-[44px] rounded-xl border px-2.5 py-2 text-left text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 ${
                isSelected
                  ? 'border-red-600 bg-red-50 text-red-900'
                  : isNextStop
                    ? 'border-red-300 bg-red-50/60 text-red-900 hover:bg-red-50'
                    : isActiveLegFrom
                      ? 'border-emerald-300 bg-emerald-50/70 text-emerald-900 hover:bg-emerald-50'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <div className="truncate font-semibold">{stop.shortLabel}</div>
              <div className="mt-0.5 truncate text-[11px] opacity-80">
                {isActiveLegFrom ? 'เพิ่งออกเดินทาง' : isNextStop ? 'กำลังมุ่งหน้า' : `จุดแวะที่ ${idx + 1}`}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
