// Вид на сцену с выбранного места (вместо VR 360° из макета: реальных снимков зала нет, см. PRODUCT.md).
// Рисунок считается из ряда и номера места:
// — чем дальше ряд, тем меньше сцена и тем больше голов зрителей впереди;
// — с крайних мест сцена смещена в сторону, как если смотреть сбоку;
// — у мест «видно не всё» колонна закрывает край сцены.
// Цвета — только токены UI-кита (fill-*), без своих значений.

const ROWS = 8;
const SEATS = 12;

function distanceLabel(row: number) {
  if (row <= 2) return "Сцена совсем близко";
  if (row <= 4) return "Сцена хорошо видна";
  if (row <= 6) return "Средняя дистанция";
  return "Сцена далеко, зато виден весь состав";
}

export function SeatView({ row, number, partial }: { row: number; number: number; partial: boolean }) {
  // 1-й ряд — сцена крупная, 8-й — в два раза меньше
  const scale = 1.25 - ((row - 1) * 0.63) / (ROWS - 1);
  const stageW = 210 * scale;
  const stageH = 64 * scale;
  // Место слева видит сцену правее центра, и наоборот
  const side = number - (SEATS + 1) / 2;
  const stageCx = 160 - side * 7;
  const stageTop = 26 + (row - 1) * 4;
  const stageX = stageCx - stageW / 2;
  const floorY = stageTop + stageH;

  // Ряды голов перед зрителем: показываем до трёх ближайших
  const headRows = Math.min(row - 1, 3);
  const heads: { x: number; y: number; r: number }[] = [];
  for (let k = headRows; k >= 1; k--) {
    const r = [22, 16, 12][k - 1] ?? 12;
    const y = [186, 168, 155][k - 1] ?? 155;
    const step = [60, 46, 36][k - 1] ?? 36;
    const shift = (k % 2 === 0 ? step / 2 : 0) - side * 3;
    for (let x = -step + shift; x < 320 + step; x += step) heads.push({ x, y, r });
  }

  const columnOnLeft = number === 1;
  const caption = `${distanceLabel(row)}${partial ? ". Колонна закрывает часть сцены" : ""}`;

  return (
    <figure className="rounded-card border border-line bg-canvas p-3">
      <svg
        viewBox="0 0 320 180"
        role="img"
        aria-label={`Вид с ${row} ряда, ${number} места. ${caption}.`}
        className="h-auto w-full overflow-hidden rounded-skeleton"
      >
        {/* Зал и пол */}
        <rect x={0} y={0} width={320} height={180} className="fill-canvas" />
        <rect x={0} y={floorY} width={320} height={180 - floorY} className="fill-control" />

        {/* Сцена: задник, площадка и край */}
        <rect x={stageX} y={stageTop} width={stageW} height={stageH} rx={6 * scale} className="fill-elevated" />
        <rect x={stageX} y={floorY - 8 * scale} width={stageW} height={8 * scale} className="fill-seat-column" />
        {/* Музыканты — силуэты на сцене */}
        {[0.25, 0.42, 0.58, 0.75].map((p) => {
          const x = stageX + stageW * p;
          const h = 26 * scale;
          return (
            <g key={p} className="fill-secondary">
              <circle cx={x} cy={floorY - 8 * scale - h - 4 * scale} r={4.5 * scale} />
              <rect x={x - 5 * scale} y={floorY - 8 * scale - h} width={10 * scale} height={h} rx={3 * scale} />
            </g>
          );
        })}

        {/* Свет прожекторов */}
        {[0.2, 0.5, 0.8].map((p) => {
          const x = stageX + stageW * p;
          return (
            <polygon
              key={p}
              points={`${x - 3},0 ${x + 3},0 ${x + 26 * scale},${floorY} ${x - 26 * scale},${floorY}`}
              className="fill-primary opacity-20"
            />
          );
        })}

        {/* Головы зрителей впереди */}
        {heads.map((h, i) => (
          <g key={i} className="fill-canvas">
            <circle cx={h.x} cy={h.y - h.r * 0.6} r={h.r * 0.62} />
            <ellipse cx={h.x} cy={h.y + h.r * 0.7} rx={h.r * 1.15} ry={h.r * 0.9} />
          </g>
        ))}

        {/* Колонна у крайних мест рядов 5–8 */}
        {partial && (
          <rect x={columnOnLeft ? 0 : 262} y={0} width={58} height={180} className="fill-seat-column" />
        )}
      </svg>
      <figcaption className="mt-2 text-caption text-secondary">{caption}</figcaption>
    </figure>
  );
}
