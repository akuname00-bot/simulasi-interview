// File: src/app/admin/_components/DailyBarChart.js
'use client';

import { useState } from 'react';

export default function DailyBarChart({
  data = [],
  unitLabel = 'Data',
  emptyText = 'Belum ada aktivitas pada rentang waktu ini.',
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const values = data.map((d) => Number(d.value) || 0);
  const maxRaw = Math.max(...values, 0);
  const yMax = maxRaw <= 4 ? 4 : Math.ceil(maxRaw / 4) * 4;
  const ticks = [yMax, Math.round(yMax * 0.75), Math.round(yMax * 0.5), Math.round(yMax * 0.25), 0];

  const activeItem = hoveredIdx !== null ? data[hoveredIdx] : null;
  const totalInRange = values.reduce((acc, v) => acc + v, 0);

  return (
    <div className="space-y-4">
      {/* Info Hover / Ringkasan Rentang */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="text-neutral-500">
          {activeItem ? (
            <span className="inline-flex flex-wrap items-center gap-1.5 text-neutral-800 font-medium">
              <span className="w-2 h-2 rounded-full bg-blue-600 inline-block" />
              <strong className="font-bold">{activeItem.fullDate}:</strong>
              <span className="text-blue-600 font-bold">
                {activeItem.value} {unitLabel}
              </span>
              {activeItem.meta && (
                <span className="text-neutral-400">({activeItem.meta})</span>
              )}
            </span>
          ) : (
            <span>Arahkan kursor atau ketuk batang grafik untuk melihat detail harian.</span>
          )}
        </div>
        <span className="px-3 py-1 rounded-full bg-[#f5f5f7] text-neutral-700 font-semibold">
          Total periode: {totalInRange} {unitLabel}
        </span>
      </div>

      {/* Area Grafik Responsif */}
      <div className="w-full overflow-x-auto pb-2">
        <div
          className="flex items-stretch gap-3"
          style={{ minWidth: data.length > 10 ? `${data.length * 42}px` : '100%' }}
        >
          {/* Sumbu Y */}
          <div className="w-8 sm:w-10 flex flex-col justify-between text-right text-[10px] font-mono text-neutral-400 pb-7 pt-1 shrink-0 select-none">
            {ticks.map((t, i) => (
              <span key={i}>{t}</span>
            ))}
          </div>

          {/* Batang Grafik & Garis Grid */}
          <div className="flex-1 flex flex-col">
            <div className="relative h-56 sm:h-64 flex items-end justify-between gap-1.5 sm:gap-2.5 border-b border-neutral-200 px-1 pt-2">
              {/* Garis Panduan Horizontal */}
              <div className="pointer-events-none absolute inset-0 flex flex-col justify-between pt-2">
                {ticks.map((_, i) => (
                  <div
                    key={i}
                    className={`w-full border-t ${
                      i === ticks.length - 1 ? 'border-transparent' : 'border-dashed border-neutral-200/80'
                    }`}
                  />
                ))}
              </div>

              {/* Daftar Batang Harian */}
              {data.map((item, idx) => {
                const val = Number(item.value) || 0;
                const heightPct = yMax > 0 ? (val / yMax) * 100 : 0;
                const isHovered = hoveredIdx === idx;

                return (
                  <button
                    key={item.dateKey || idx}
                    type="button"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    onFocus={() => setHoveredIdx(idx)}
                    onBlur={() => setHoveredIdx(null)}
                    onClick={() => setHoveredIdx(isHovered ? null : idx)}
                    className="relative z-10 flex-1 h-full flex flex-col items-center justify-end group focus:outline-none"
                    aria-label={`${item.fullDate}: ${val} ${unitLabel}`}
                  >
                    {/* Angka di Atas Batang */}
                    <span
                      className={`mb-1 text-[10px] font-bold transition-all ${
                        val > 0 || isHovered
                          ? isHovered || item.isToday
                            ? 'text-blue-600 opacity-100'
                            : 'text-neutral-500 opacity-90'
                          : 'opacity-0'
                      }`}
                    >
                      {val}
                    </span>

                    {/* Batang */}
                    <div className="w-full max-w-[38px] flex items-end justify-center h-[calc(100%-18px)]">
                      <div
                        className={`w-full rounded-t-xl transition-all duration-300 ${
                          val === 0
                            ? 'bg-neutral-200/70'
                            : item.isToday
                              ? 'bg-[#141416] group-hover:bg-blue-600'
                              : isHovered
                                ? 'bg-blue-600'
                                : 'bg-blue-500/85 group-hover:bg-blue-600'
                        }`}
                        style={{
                          height: val === 0 ? '4px' : `${Math.max(heightPct, 4)}%`,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Label Sumbu X (Tanggal) */}
            <div className="flex items-center justify-between gap-1.5 sm:gap-2.5 px-1 pt-2">
              {data.map((item, idx) => (
                <div
                  key={item.dateKey || idx}
                  className={`flex-1 text-center text-[10px] font-medium truncate ${
                    item.isToday ? 'text-blue-600 font-bold' : 'text-neutral-400'
                  }`}
                  title={item.fullDate}
                >
                  {item.isToday ? 'Hari Ini' : item.label}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {totalInRange === 0 && (
        <p className="text-center text-xs text-neutral-400 pt-1">{emptyText}</p>
      )}
    </div>
  );
}