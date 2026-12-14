import React, { useMemo } from "react";
import { format, subDays, startOfWeek, addDays } from "date-fns";

interface HeatmapProps {
  data: { date: string; count: number }[];
}

export function ActivityHeatmap({ data }: HeatmapProps) {
  const weeks = 26;
  const days = weeks * 7;

  const heatmapData = useMemo(() => {
    const today = new Date();
    const startDate = startOfWeek(subDays(today, days - 1), { weekStartsOn: 0 });

    const countsMap = data.reduce((acc, curr) => {
      acc[curr.date] = curr.count;
      return acc;
    }, {} as Record<string, number>);

    const grid = [];
    for (let i = 0; i < days; i++) {
      const currentDate = addDays(startDate, i);
      const dateString = format(currentDate, "yyyy-MM-dd");
      grid.push({
        date: currentDate,
        dateString,
        count: countsMap[dateString] || 0,
      });
    }
    return grid;
  }, [data]);

  const maxCount = Math.max(...heatmapData.map((d) => d.count), 1);

  const getColor = (count: number) => {
    if (count === 0) return "bg-slate-100 dark:bg-slate-800/80";
    const intensity = count / maxCount;
    if (intensity <= 0.25) return "bg-blue-200 dark:bg-blue-900/70";
    if (intensity <= 0.5) return "bg-blue-400 dark:bg-blue-700";
    if (intensity <= 0.75) return "bg-blue-500 dark:bg-blue-600";
    return "bg-[#3B82F6] dark:bg-blue-400";
  };

  const monthLabels = useMemo(() => {
    const labels = [];
    let lastMonth = -1;
    for (let w = 0; w < weeks; w++) {
      const firstDayOfWeek = heatmapData[w * 7]?.date;
      if (!firstDayOfWeek) continue;
      const m = firstDayOfWeek.getMonth();
      if (m !== lastMonth) {
        labels.push({ weekIndex: w, label: format(firstDayOfWeek, "MMM") });
        lastMonth = m;
      }
    }
    return labels;
  }, [heatmapData]);

  return (
    <div className="w-full overflow-x-auto pb-1">
      <div className="min-w-fit">
        <div className="flex relative h-4 mb-1.5" style={{ marginLeft: "30px" }}>
          {monthLabels.map((m, i) => (
            <div
              key={i}
              className="absolute text-[11px] font-medium text-slate-500 dark:text-slate-400"
              style={{ left: `${m.weekIndex * 18}px` }}
            >
              {m.label}
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <div className="flex flex-col justify-between text-[10px] font-medium text-slate-400 dark:text-slate-500 h-[122px] py-0.5">
            <span>Sun</span>
            <span>Tue</span>
            <span>Thu</span>
            <span>Sat</span>
          </div>
          <div
            className="grid grid-flow-col gap-1"
            style={{ gridTemplateRows: "repeat(7, 1fr)" }}
          >
            {heatmapData.map((day) => (
              <div
                key={day.dateString}
                title={`${day.count} ${day.count === 1 ? "event" : "events"} on ${format(day.date, "MMM d, yyyy")}`}
                className={`w-3.5 h-3.5 rounded-[3px] ${getColor(day.count)} transition-colors hover:ring-1 hover:ring-[#3B82F6]`}
              />
            ))}
          </div>
        </div>
        <div className="flex items-center justify-end gap-1.5 mt-3 text-[11px] text-slate-500 dark:text-slate-400">
          <span>Less</span>
          <span className="w-3 h-3 rounded-[3px] bg-slate-100 dark:bg-slate-800/80" />
          <span className="w-3 h-3 rounded-[3px] bg-blue-200 dark:bg-blue-900/70" />
          <span className="w-3 h-3 rounded-[3px] bg-blue-400 dark:bg-blue-700" />
          <span className="w-3 h-3 rounded-[3px] bg-blue-500 dark:bg-blue-600" />
          <span className="w-3 h-3 rounded-[3px] bg-[#3B82F6] dark:bg-blue-400" />
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
