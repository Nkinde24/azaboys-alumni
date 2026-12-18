"use client";

import { useEffect, useState } from "react";
import { ArcElement, BarElement, CategoryScale, Chart as ChartJS, Legend, LinearScale, Tooltip } from "chart.js";
import { Bar, Doughnut } from "react-chartjs-2";
import type { AreaStat } from "@/lib/types";

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);
ChartJS.defaults.font.family = "Manrope, sans-serif";
ChartJS.defaults.color = "#5d6b80";

const navy = "#16324f";
const gold = "#c4892a";

export function DashboardCharts({ male, female, areas }: { male: number; female: number; areas: AreaStat[] }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (male + female === 0 && areas.length === 0) {
    return (
      <div className="charts">
        <section className="card card-section">
          <h2>Gender</h2>
          <p className="lede">Approved members will appear here.</p>
        </section>
        <section className="card card-section">
          <h2>Members by area</h2>
          <p className="lede">Residential areas are counted after a record is approved.</p>
        </section>
      </div>
    );
  }
  if (!ready) return <div className="charts"><div className="card card-section chart-box" /><div className="card card-section chart-box" /></div>;

  return (
    <div className="charts">
      <section className="card card-section">
        <h2>Gender</h2>
        <div className="chart-box">
          <Doughnut
            data={{
              labels: ["Male", "Female"],
              datasets: [{ data: [male, female], backgroundColor: [navy, gold], borderWidth: 0, hoverOffset: 6 }],
            }}
            options={{ responsive: true, maintainAspectRatio: false, cutout: "68%", plugins: { legend: { position: "bottom" } } }}
          />
        </div>
      </section>
      <section className="card card-section">
        <h2>Members by area</h2>
        <div className="chart-box">
          <Bar
            data={{
              labels: areas.map((area) => (area.area.length > 12 ? `${area.area.slice(0, 11)}…` : area.area)),
              datasets: [{ label: "Members", data: areas.map((area) => area.total), backgroundColor: navy, borderRadius: 8, maxBarThickness: 36 }],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              scales: {
                y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: "#eef2f6" } },
                x: { grid: { display: false }, ticks: { autoSkip: true, maxRotation: 40, minRotation: 0 } },
              },
            }}
          />
        </div>
      </section>
    </div>
  );
}
