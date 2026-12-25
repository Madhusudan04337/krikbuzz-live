import { useEffect, useState } from "react";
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
        const data = await matchApi.getMatches(controller.signal);

        setMatches(data.matches);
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

  if (loading) return <p>Loading matches...</p>;

  if (error) return <p>Error: {error}</p>;

  return (
    <main>
      <h1>Krikbuzz Live</h1>

      <UserSession />

      <hr />

      {matches.length === 0 ? (
        <p>No matches available.</p>
      ) : (
        matches.map((match) => <MatchCentre key={match.id} match={match} />)
      )}
    </main>
  );
}

export default App;
