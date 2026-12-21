import { useEffect, useRef } from "preact/hooks";
import {
  ArcElement,
  Chart,
  DoughnutController,
  Legend,
  Tooltip,
} from "chart.js";

Chart.register(ArcElement, DoughnutController, Legend, Tooltip);

const ROLE_CONFIG = [
  { key: "customer", label: "Customer", cssVar: "--theme-bl" },
  { key: "vendor", label: "Vendor", cssVar: "--theme-ye" },
  { key: "rider", label: "Rider", cssVar: "--theme-gr" },
  { key: "administrator", label: "Administrator", cssVar: "--theme-re" },
];

export function UserChart({ users }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || users.length === 0) return;

    const styles = getComputedStyle(document.documentElement);
    const textColor = styles.getPropertyValue("--theme-tx-2").trim();
    const bgColor = styles.getPropertyValue("--theme-bg").trim();

    const counts = Object.fromEntries(ROLE_CONFIG.map((r) => [r.key, 0]));
    for (const u of users) {
      if (u.role in counts) counts[u.role] += 1;
    }

    const chart = new Chart(canvas, {
      type: "doughnut",
      data: {
        labels: ROLE_CONFIG.map((r) => r.label),
        datasets: [
          {
            data: ROLE_CONFIG.map((r) => counts[r.key]),
            backgroundColor: ROLE_CONFIG.map(
              (r) => styles.getPropertyValue(r.cssVar).trim() || r.fallback,
            ),
            borderColor: bgColor,
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "right",
            labels: { color: textColor },
          },
        },
      },
    });

    return () => chart.destroy();
  }, [users]);

  if (users.length === 0) {
    return (
      <div class="border-ui bg-bg-2/40 text-tx-2 rounded-xl border p-6 text-center text-sm">
        No user data available.
      </div>
    );
  }

  return (
    <div class="border-ui relative h-72 w-full max-w-md rounded-xl border p-4">
      <canvas ref={canvasRef} />
    </div>
  );
}
