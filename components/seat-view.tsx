// Схематичный вид на сцену с выбранного места (вместо VR 360° из макета, см. PRODUCT.md).
// Чем ближе ряд, тем шире сцена; у мест «видно не всё» колонна закрывает край сцены.
export function SeatView({ row, number, partial }: { row: number; number: number; partial: boolean }) {
  const stageWidth = 120 + (8 - row) * 20;
  const stageX = (320 - stageWidth) / 2;
  const columnOnLeft = number === 1;
  return (
    <figure className="rounded-card border border-line bg-canvas p-3">
      <svg viewBox="0 0 320 160" role="img" aria-label={partial ? "Колонна закрывает часть сцены" : "Сцена видна целиком"} className="h-auto w-full">
        <polygon points="0,160 320,160 260,70 60,70" className="fill-control" />
        <rect x={stageX} y={24} width={stageWidth} height={46} rx={8} className="fill-elevated" />
        <text x={160} y={52} textAnchor="middle" className="fill-secondary text-small">СЦЕНА</text>
        {partial && (
          <rect x={columnOnLeft ? 20 : 250} y={0} width={50} height={160} rx={8} className="fill-seat-column" />
        )}
      </svg>
      <figcaption className="mt-2 text-caption text-secondary">
        {partial ? "Колонна закрывает часть сцены" : "Сцена видна целиком"}
      </figcaption>
    </figure>
  );
}
