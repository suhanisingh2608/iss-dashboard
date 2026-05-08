import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    ArcElement,
    Title,
    Tooltip,
    Legend,
    Filler,
} from "chart.js";
import { Line, Doughnut } from "react-chartjs-2";

ChartJS.register(
    CategoryScale, LinearScale, PointElement, LineElement,
    ArcElement, Title, Tooltip, Legend, Filler
);

const COLORS = ["#00f5ff", "#7c3aed", "#ff6b35", "#10b981"];

export default function ChartsSection({ speedHistory, newsData }) {
    const speedData = {
        labels: speedHistory.map((s) => s.time),
        datasets: [
            {
                label: "ISS Speed (km/h)",
                data: speedHistory.map((s) => s.speed),
                borderColor: "#00f5ff",
                backgroundColor: "rgba(0,245,255,0.08)",
                borderWidth: 2,
                pointRadius: 3,
                pointBackgroundColor: "#00f5ff",
                fill: true,
                tension: 0.4,
            },
        ],
    };

    const speedOptions = {
        responsive: true,
        plugins: {
            legend: { labels: { color: "#8ab4d4", font: { size: 11 } } },
            tooltip: { backgroundColor: "#0a1628", borderColor: "#1a3a5c", borderWidth: 1 },
        },
        scales: {
            x: { ticks: { color: "#8ab4d4", font: { size: 10 } }, grid: { color: "#1a3a5c" } },
            y: { ticks: { color: "#8ab4d4", font: { size: 10 } }, grid: { color: "#1a3a5c" } },
        },
    };

    const categories = Object.keys(newsData);
    const newsCount = categories.map((c) => newsData[c]?.length || 0);

    const donutData = {
        labels: categories.map((c) => c.toUpperCase()),
        datasets: [
            {
                data: newsCount,
                backgroundColor: COLORS.slice(0, categories.length),
                borderColor: "#0a1628",
                borderWidth: 2,
                hoverOffset: 8,
            },
        ],
    };

    const donutOptions = {
        responsive: true,
        plugins: {
            legend: {
                position: "bottom",
                labels: { color: "#8ab4d4", padding: 12, font: { size: 11 } },
            },
            tooltip: { backgroundColor: "#0a1628", borderColor: "#1a3a5c", borderWidth: 1 },
        },
    };

    return (
        <div className="charts-grid">
            <div className="chart-card">
                <div className="chart-title">📈 ISS SPEED HISTORY</div>
                {speedHistory.length > 1 ? (
                    <Line data={speedData} options={speedOptions} />
                ) : (
                    <div style={{ textAlign: "center", color: "var(--text2)", padding: "40px 0", fontSize: "0.85rem" }}>
                        Collecting speed data... ({speedHistory.length}/2 needed)
                    </div>
                )}
            </div>
            <div className="chart-card">
                <div className="chart-title">🗂 NEWS BY CATEGORY</div>
                {categories.length > 0 && newsCount.some((n) => n > 0) ? (
                    <Doughnut data={donutData} options={donutOptions} />
                ) : (
                    <div style={{ textAlign: "center", color: "var(--text2)", padding: "40px 0", fontSize: "0.85rem" }}>
                        Loading news data...
                    </div>
                )}
            </div>
        </div>
    );
}