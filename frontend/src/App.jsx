import { useEffect, useState } from "react";

import {
  Activity,
  Radio,
  LoaderCircle,
  AlertCircle,
  CalendarX,
} from "lucide-react";

import { matchApi } from "./services/match.api";
import UserSession from "./features/auth/UserSession";
import MatchCentre from "./pages/MatchCentre";

function App() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadMatches() {
      try {
        const data = await matchApi.getMatches(
          controller.signal
        );

        if (!controller.signal.aborted) {
          setMatches(data.matches);
        }
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadMatches();

    return () => controller.abort();
  }, []);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="container header-inner">
          <div className="brand">
            <div className="brand-icon">
              <Activity size={25} aria-hidden="true" />
            </div>

            <div>
              <h1 className="brand-name">
                Krikbuzz<span> Live</span>
              </h1>

              <p className="brand-description">
                Your real-time cricket match centre
              </p>
            </div>
          </div>

          <div className="status-badge">
            <Radio size={15} aria-hidden="true" />
            MATCH CENTRE
          </div>
        </div>
      </header>

      <main className="container app-main">
        <div className="panel session-panel">
          <UserSession />
        </div>

        {loading ? (
          <div className="panel state-panel" role="status">
            <LoaderCircle
              size={32}
              className="spinner"
              aria-hidden="true"
            />

            <h2>Loading matches</h2>
            <p>Connecting to the match centre...</p>
          </div>
        ) : error ? (
          <div className="panel state-panel" role="alert">
            <AlertCircle size={32} aria-hidden="true" />

            <h2>Unable to load matches</h2>

            <p>{error}</p>

            <button
              className="btn-primary"
              onClick={() => window.location.reload()}
            >
              Try again
            </button>
          </div>
        ) : matches.length === 0 ? (
          <div className="panel state-panel">
            <CalendarX size={32} aria-hidden="true" />

            <h2>No matches available</h2>
            <p>Check back later for live cricket action.</p>
          </div>
        ) : (
          matches.map((match) => (
            <MatchCentre
              key={match.id}
              match={match}
            />
          ))
        )}
      </main>

      <footer className="app-footer">
        <div className="container">
          Krikbuzz Live · Real-time simulated cricket experience
        </div>
      </footer>
    </div>
  );
}

export default App;