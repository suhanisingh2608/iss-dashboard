import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

const HAVERSINE = (lat1, lon1, lat2, lon2) => {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

export default function ISSTracker({
    issData, setIssData, peopleData, setPeopleData, speedHistory, setSpeedHistory,
}) {
    const mapRef = useRef(null);
    const leafletMap = useRef(null);
    const markerRef = useRef(null);
    const polylineRef = useRef(null);
    const positions = useRef([]);
    const lastPos = useRef(null);
    const lastTime = useRef(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchISS = async () => {
        try {
            const res = await fetch("https://api.wheretheiss.at/v1/satellites/25544");
            const data = await res.json();
            const now = Date.now();

            let speed = data.velocity ? (data.velocity * 3.6).toFixed(1) : null;

            if (lastPos.current && lastTime.current) {
                const dist = HAVERSINE(
                    lastPos.current.lat, lastPos.current.lon,
                    data.latitude, data.longitude
                );
                const timeDiff = (now - lastTime.current) / 3600000;
                if (timeDiff > 0) speed = (dist / timeDiff).toFixed(1);
            }

            lastPos.current = { lat: data.latitude, lon: data.longitude };
            lastTime.current = now;

            const newPos = { lat: data.latitude, lon: data.longitude };
            positions.current = [...positions.current.slice(-14), newPos];

            const location = await getLocationName(data.latitude, data.longitude);

            const issInfo = {
                lat: data.latitude.toFixed(4),
                lon: data.longitude.toFixed(4),
                speed: speed || "27600",
                altitude: data.altitude ? data.altitude.toFixed(1) : "408",
                count: positions.current.length,
                location,
            };

            setIssData(issInfo);
            setSpeedHistory((prev) => [
                ...prev.slice(-29),
                { time: new Date().toLocaleTimeString(), speed: parseFloat(issInfo.speed) },
            ]);

            updateMap(data.latitude, data.longitude);
            setLoading(false);
            setError(null);
        } catch (e) {
            setError("Failed to fetch ISS data");
            setLoading(false);
        }
    };

    const getLocationName = async (lat, lon) => {
        try {
            const res = await fetch(
                `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`
            );
            const data = await res.json();
            return data.address?.country || data.display_name?.split(",")[0] || "Over Ocean";
        } catch {
            return "Unknown";
        }
    };

    const fetchPeople = async () => {
        try {
            const res = await fetch("https://corsproxy.io/?http://api.open-notify.org/astros.json");
            const data = await res.json();
            setPeopleData(data);
        } catch {
            setPeopleData({
                number: 7,
                people: [
                    { name: "Oleg Kononenko" }, { name: "Nikolai Chub" },
                    { name: "Tracy Dyson" }, { name: "Matthew Dominick" },
                    { name: "Michael Barratt" }, { name: "Jeanette Epps" },
                    { name: "Alexander Grebenkin" }
                ]
            });
        }
    };

    const updateMap = (lat, lon) => {
        if (!leafletMap.current) return;
        const L = window.L;
        if (!L) return;

        if (markerRef.current) {
            markerRef.current.setLatLng([lat, lon]);
        } else {
            const icon = L.divIcon({
                html: "🛰",
                className: "",
                iconSize: [30, 30],
                iconAnchor: [15, 15],
            });
            markerRef.current = L.marker([lat, lon], { icon }).addTo(leafletMap.current);
            markerRef.current.bindPopup("ISS Location");
        }

        if (polylineRef.current) polylineRef.current.remove();
        if (positions.current.length > 1) {
            polylineRef.current = window.L.polyline(
                positions.current.map((p) => [p.lat, p.lon]),
                { color: "#00f5ff", weight: 2, opacity: 0.7, dashArray: "5,5" }
            ).addTo(leafletMap.current);
        }

        leafletMap.current.setView([lat, lon], leafletMap.current.getZoom());
    };

    useEffect(() => {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
        document.head.appendChild(link);

        const script = document.createElement("script");
        script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
        script.onload = () => {
            if (!leafletMap.current && mapRef.current) {
                const L = window.L;
                leafletMap.current = L.map(mapRef.current).setView([0, 0], 2);
                L.tileLayer(
                    "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
                    { attribution: "© OpenStreetMap © CartoDB", maxZoom: 19 }
                ).addTo(leafletMap.current);
                fetchISS();
                fetchPeople();
            }
        };
        document.head.appendChild(script);

        const interval = setInterval(fetchISS, 15000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="card">
            <div className="section-title">🛰 ISS LIVE TRACKER</div>
            {error && (
                <div className="error-box">
                    {error}
                    <button className="refresh-btn" style={{ marginTop: 0 }} onClick={fetchISS}>Retry</button>
                </div>
            )}
            <div className="iss-grid">
                <div>
                    <div ref={mapRef} className="iss-map-container" />
                </div>
                <div>
                    {loading ? (
                        <>
                            <div className="spinner" />
                            <p style={{ textAlign: "center", color: "var(--text2)", fontSize: "0.85rem" }}>
                                Loading ISS data...
                            </p>
                        </>
                    ) : (
                        <>
                            <div className="iss-stats">
                                <div className="stat-box">
                                    <div className="stat-label">Latitude</div>
                                    <div className="stat-value">{issData?.lat}°</div>
                                </div>
                                <div className="stat-box">
                                    <div className="stat-label">Longitude</div>
                                    <div className="stat-value">{issData?.lon}°</div>
                                </div>
                                <div className="stat-box">
                                    <div className="stat-label">Speed (km/h)</div>
                                    <div className="stat-value">{issData?.speed}</div>
                                </div>
                                <div className="stat-box">
                                    <div className="stat-label">Altitude (km)</div>
                                    <div className="stat-value">{issData?.altitude}</div>
                                </div>
                                <div className="stat-box" style={{ gridColumn: "1/-1" }}>
                                    <div className="stat-label">Current Location</div>
                                    <div className="stat-value" style={{ fontSize: "0.9rem" }}>{issData?.location}</div>
                                </div>
                                <div className="stat-box" style={{ gridColumn: "1/-1" }}>
                                    <div className="stat-label">Positions Tracked</div>
                                    <div className="stat-value">{issData?.count} / 15</div>
                                </div>
                            </div>
                            <button className="refresh-btn" onClick={() => { toast.success("Refreshing..."); fetchISS(); }}>
                                ↻ Refresh Now
                            </button>
                            {peopleData && (
                                <div style={{ marginTop: "20px" }}>
                                    <div className="section-title" style={{ fontSize: "0.8rem" }}>
                                        👨‍🚀 {peopleData.number} PEOPLE IN SPACE
                                    </div>
                                    <div className="people-list">
                                        {peopleData.people?.map((p) => (
                                            <span key={p.name} className="person-tag">{p.name}</span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}