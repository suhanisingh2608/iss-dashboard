export default function Header({ darkMode, setDarkMode }) {
    return (
        <header className="header">
            <div className="header-title">
                🛰 ISS<span>TRACK</span> · LIVE
            </div>
            <button className="toggle-btn" onClick={() => setDarkMode(!darkMode)}>
                {darkMode ? "☀️ Light" : "🌙 Dark"}
            </button>
        </header>
    );
}