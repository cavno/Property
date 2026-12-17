import { BarElement, CategoryScale, Chart as ChartJS, Legend, LineElement, LinearScale, PointElement, Tooltip } from "chart.js";
import { Bar, Line } from "react-chartjs-2";
import { cityBaseline, data } from "../data";

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Tooltip, Legend);
ChartJS.defaults.font.family = getComputedStyle(document.documentElement).fontFamily;
ChartJS.defaults.font.size = 11;
ChartJS.defaults.color = "#63615b";
ChartJS.defaults.borderColor = "#e3e0d5";

const legend = { position: "bottom" as const, labels: { boxWidth: 10, boxHeight: 10 } };

export function SchoolRatesChart() {
  const list = [...data.schools].sort((a, b) => b.publicHighRate - a.publicHighRate);
  return (
    <div className="h-72">
      <Bar
        data={{
          labels: list.map((s) => s.shortName.replace(/学校$/, "")),
          datasets: [
            { label: "公办普高率", data: list.map((s) => s.publicHighRate), backgroundColor: "#141413", borderRadius: 3 },
            { label: "十大率", data: list.map((s) => s.top10Rate), backgroundColor: "#d97757", borderRadius: 3 },
            { label: "四大率", data: list.map((s) => s.top4Rate), backgroundColor: "#cfccc0", borderRadius: 3 },
          ],
        }}
        options={{
          indexAxis: "y",
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend, tooltip: { callbacks: { label: (c) => `${c.dataset.label} ${c.parsed.x}%` } } },
          scales: { x: { min: 0, max: 90, ticks: { callback: (v) => `${v}%` } }, y: { ticks: { autoSkip: false } } },
        }}
      />
    </div>
  );
}

// 暖色系，与 cavno.org 配色一致
const TREND_COLORS = ["#141413", "#d97757", "#5f7046", "#9a7429", "#4e6a73", "#8a5a44", "#b9a27a", "#7d5a6b", "#63615b", "#c15f3c"];

export function SchoolTrendChart() {
  return (
    <div className="h-72">
      <Line
        data={{
          labels: cityBaseline.years.map((y) => `${y}中考`),
          datasets: [
            ...data.schools.map((s, i) => ({
              label: s.shortName,
              data: s.trend3Y,
              borderColor: TREND_COLORS[i % TREND_COLORS.length],
              backgroundColor: TREND_COLORS[i % TREND_COLORS.length],
              tension: 0.25,
            })),
            { label: cityBaseline.label, data: cityBaseline.publicHighRate, borderColor: "#8f8c83", backgroundColor: "#8f8c83", borderDash: [5, 5], pointRadius: 2 },
          ],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend },
          scales: { y: { min: 45, max: 86, ticks: { callback: (v) => `${v}%` } } },
        }}
      />
    </div>
  );
}

export function ResilienceChart({ zoneName }: { zoneName?: string }) {
  const list = data.communities
    .filter((c) => !c.isNewBuild && (!zoneName || c.zone === zoneName))
    .sort((a, b) => a.drawdownPct - b.drawdownPct);
  return (
    <div style={{ height: Math.max(160, list.length * 24 + 60) }}>
      <Bar
        data={{
          labels: list.map((c) => c.name),
          datasets: [
            {
              label: "2021 峰值至今回撤（越小越抗跌）",
              data: list.map((c) => c.drawdownPct),
              backgroundColor: list.map((c) => (c.drawdownPct <= 23 ? "#5f7046" : c.drawdownPct <= 27 ? "#63615b" : "#d97757")),
              borderRadius: 3,
            },
          ],
        }}
        options={{
          indexAxis: "y",
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend, tooltip: { callbacks: { label: (c) => `回撤 -${c.parsed.x}%` } } },
          scales: { x: { min: 0, max: 40, ticks: { callback: (v) => `-${v}%` } }, y: { ticks: { autoSkip: false } } },
        }}
      />
    </div>
  );
}
