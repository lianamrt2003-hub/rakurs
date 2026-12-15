"use client";
import { useState, type ReactNode } from "react";
import { SeatView } from "@/components/seat-view";
import { ZONES, formatRub, priceBreakdown, type Seat } from "@/lib/hall";

// Иконка icon/eye-off из UI-кита для мест «видно не всё»
function EyeOff() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <path d="M2 2l12 12M6.5 6.6A2 2 0 0 0 9.4 9.5M4.2 4.3C2.9 5.2 2 6.5 1.5 8c1.2 3 3.8 4.5 6.5 4.5 1.2 0 2.4-.3 3.4-.9M7 3.6c.3 0 .7-.1 1-.1 2.7 0 5.3 1.5 6.5 4.5-.3.8-.7 1.5-1.2 2.1" />
    </svg>
  );
}

function seatLabel(seat: Seat) {
  const status = seat.taken ? "занято" : seat.partial ? "свободно, видно не всё" : "свободно";
  return `Ряд ${seat.row}, место ${seat.number}, ${formatRub(seat.price)}, ${status}`;
}

// Схема зала. Что делать с выбранным местом (забронировать, перенести, войти),
// решает экран через renderAction — так одна схема служит и брони, и переносу.
export function HallMap({
  seats,
  renderAction,
  selectedId: controlledId,
  onSelect,
}: {
  seats: Seat[];
  renderAction: (seat: Seat) => ReactNode;
  /** Выбранное место снаружи (например, из подбора ИИ); без этих props схема помнит выбор сама */
  selectedId?: string | null;
  onSelect?: (seatId: string | null) => void;
}) {
  const [innerId, setInnerId] = useState<string | null>(null);
  const selectedId = controlledId !== undefined ? controlledId : innerId;
  const setSelectedId = onSelect ?? setInnerId;
  const [onlyGood, setOnlyGood] = useState(false);
  const selected = seats.find((seat) => seat.id === selectedId) ?? null;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section aria-label="Схема зала" className="min-w-0 rounded-panel bg-surface p-3">
        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 text-body text-ink">
          Только хороший обзор
          <input
            type="checkbox"
            role="switch"
            className="size-5 accent-primary"
            checked={onlyGood}
            onChange={(e) => {
              setOnlyGood(e.target.checked);
              if (e.target.checked && selected?.partial) setSelectedId(null);
            }}
          />
        </label>

        <div className="mt-3 rounded-tag bg-elevated py-1 text-center text-small text-secondary">СЦЕНА</div>

        <div className="mt-4 space-y-1">
          {ZONES.map((zone) => (
            <div key={zone.label} className="space-y-1">
              <p className="pt-2 text-small text-secondary">
                {zone.label}
                {(() => {
                  const price = seats.find((seat) => seat.row === zone.rows[0])?.price;
                  return price ? `, ${formatRub(price)}` : "";
                })()}
              </p>
              {zone.rows.map((row) => (
                <div key={row}>
                  {row === 5 && (
                    <div aria-hidden="true" className="flex justify-between pb-1 pl-6">
                      <span className="block h-3 w-5.5 rounded-skeleton bg-seat-column" />
                      <span className="block h-3 w-5.5 rounded-skeleton bg-seat-column" />
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <span className="w-4 shrink-0 text-right text-small text-secondary">{row}</span>
                    <div className="flex flex-1 justify-between gap-1">
                      {seats
                        .filter((seat) => seat.row === row)
                        .map((seat) => {
                          const blocked = seat.taken || (onlyGood && seat.partial);
                          const isSelected = seat.id === selectedId;
                          return (
                            <button
                              key={seat.id}
                              type="button"
                              disabled={blocked}
                              aria-pressed={isSelected}
                              aria-label={seatLabel(seat)}
                              onClick={() => setSelectedId(isSelected ? null : seat.id)}
                              className={`flex size-5.5 shrink-0 items-center justify-center rounded-seat text-small ${
                                seat.taken
                                  ? "bg-seat-taken text-seat-taken-mark"
                                  : isSelected
                                    ? "bg-seat-selected text-on-primary"
                                    : blocked
                                      ? "bg-seat-free text-disabled opacity-30"
                                      : "bg-seat-free text-disabled hover:opacity-80"
                              }`}
                            >
                              {seat.taken ? "×" : seat.partial && !isSelected ? <EyeOff /> : null}
                            </button>
                          );
                        })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>

        <ul aria-label="Обозначения" className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-small text-secondary">
          <li className="flex items-center gap-2"><span className="size-4 rounded-seat bg-seat-free" />свободно</li>
          <li className="flex items-center gap-2"><span className="size-4 rounded-seat bg-seat-taken" />занято</li>
          <li className="flex items-center gap-2"><span className="flex size-4 items-center justify-center rounded-seat bg-seat-free text-disabled"><EyeOff /></span>видно не всё</li>
          <li className="flex items-center gap-2"><span className="h-3 w-4 rounded-skeleton bg-seat-column" />колонна</li>
        </ul>
      </section>

      <section id="selected-seat" aria-label="Выбранное место" aria-live="polite" className="min-w-0 scroll-mt-4">
        {selected ? (
          <div className="space-y-4 rounded-panel bg-surface p-4">
            <div>
              <h2 className="text-title font-bold text-ink">
                Ряд {selected.row}, место {selected.number}
              </h2>
              {selected.partial && (
                <p className="mt-2 inline-flex rounded-tag bg-control px-3 py-1 text-small text-secondary">видно не всё</p>
              )}
            </div>
            <SeatView row={selected.row} number={selected.number} partial={selected.partial} />
            <dl className="space-y-2 text-body">
              {(() => {
                const p = priceBreakdown(selected.price);
                return (
                  <>
                    <div className="flex justify-between text-secondary"><dt>Билет</dt><dd>{formatRub(p.price)}</dd></div>
                    <div className="flex justify-between text-secondary"><dt>Сервисный сбор 15%</dt><dd>{formatRub(p.fee)}</dd></div>
                    <div className="flex justify-between font-semibold text-ink"><dt>Итого</dt><dd>{formatRub(p.total)}</dd></div>
                  </>
                );
              })()}
            </dl>
            {renderAction(selected)}
          </div>
        ) : (
          <p className="rounded-panel bg-surface p-4 text-body text-secondary">
            Нажмите на свободное место, чтобы увидеть вид на сцену и цену.
          </p>
        )}
      </section>
    </div>
  );
}
