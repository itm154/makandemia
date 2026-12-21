import { useEffect, useRef } from "preact/hooks";
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";

Chart.register(
  BarController,
  BarElement,
  CategoryScale,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
);

function formatBucketLabel(iso, granularity) {
  const date = new Date(iso);
  const options =
    granularity === "hour"
      ? { month: "short", day: "numeric", hour: "numeric" }
      : granularity === "month"
        ? { year: "numeric", month: "short" }
        : { month: "short", day: "numeric" };
  return new Intl.DateTimeFormat("en-MY", {
    ...options,
    timeZone: "Asia/Kuching",
  }).format(date);
}

export function TransactionsChart({ stats, granularity }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || stats.length === 0) return;

    const styles = getComputedStyle(document.documentElement);
    const revenueColor = styles.getPropertyValue("--theme-gr").trim();
    const ordersColor = styles.getPropertyValue("--theme-bl").trim();
    const textColor = styles.getPropertyValue("--theme-tx-2").trim();
    const gridColor = styles.getPropertyValue("--theme-ui").trim();

    const chart = new Chart(canvas, {
      type: "bar",
      data: {
        labels: stats.map((row) =>
          formatBucketLabel(row.period_start, granularity),
        ),
        datasets: [
          {
            type: "line",
            label: "Revenue (RM)",
            data: stats.map((row) => Number(row.total_revenue)),
            borderColor: revenueColor,
            backgroundColor: revenueColor,
            tension: 0.25,
            yAxisID: "yRevenue",
          },
          {
            type: "bar",
            label: "Orders",
            data: stats.map((row) => Number(row.total_orders)),
            backgroundColor: `${ordersColor}66`,
            borderColor: ordersColor,
            borderWidth: 1,
            borderRadius: 4,
            yAxisID: "yOrders",
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: {
            labels: { color: textColor },
          },
        },
        scales: {
          x: {
            ticks: { color: textColor },
            grid: { color: gridColor },
          },
          yRevenue: {
            type: "linear",
            position: "left",
            beginAtZero: true,
            title: { display: true, text: "Revenue (RM)", color: textColor },
            ticks: { color: textColor },
            grid: { color: gridColor },
          },
          yOrders: {
            type: "linear",
            position: "right",
            beginAtZero: true,
            title: { display: true, text: "Orders", color: textColor },
            ticks: { color: textColor, precision: 0 },
            grid: { drawOnChartArea: false },
          },
        },
      },
    });

    return () => chart.destroy();
  }, [stats, granularity]);

  if (stats.length === 0) {
    return (
      <div class="border-ui bg-bg-2/40 text-tx-2 rounded-xl border p-6 text-center text-sm">
        No chart data for the selected range.
      </div>
    );
  }

  return (
    <div class="border-ui relative h-72 w-full rounded-2xl border p-4">
      <canvas ref={canvasRef} />
    </div>
  );
}
