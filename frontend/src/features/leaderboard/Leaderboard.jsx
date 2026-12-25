export default function Leaderboard({ leaderboard }) {
  return (
    <section aria-label="Prediction leaderboard">
      <h2>Live Leaderboard</h2>

      {leaderboard.length === 0 ? (
        <p>No settled predictions yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th scope="col">Rank</th>
              <th scope="col">Fan</th>
              <th scope="col">Points</th>
              <th scope="col">Predictions</th>
              <th scope="col">Correct</th>
              <th scope="col">Adjacent</th>
            </tr>
          </thead>

          <tbody>
            {leaderboard.map((player) => (
              <tr key={player.userId}>
                <td>{player.rank}</td>
                <td>{player.name}</td>
                <td>{player.points}</td>
                <td>{player.totalPredictions}</td>
                <td>{player.correctPredictions}</td>
                <td>{player.adjacentPredictions}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}