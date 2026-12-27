import test from 'node:test';
import assert from 'node:assert/strict';
import { groupReplayOvers, describeReplayDelivery } from '../src/features/replay/replayNavigation.js';

const delivery = (seq, over_number, values = {}) => ({
  seq, over_number, ball_number: 1, batter_runs: 0, extra_runs: 0,
  is_legal: true, is_wicket: false, ...values
});

test('Groups only recorded overs and preserves delivery indexes', () => {
  const balls = [delivery(10, 0), delivery(11, 0), delivery(12, 1)];
  const groups = groupReplayOvers(balls);
  assert.deepEqual(groups.map(group => group.over), [0, 1]);
  assert.deepEqual(groups.map(group => group.deliveries.map(item => item.index)), [[0, 1], [2]]);
});

test('Counts runs from extras, wickets and legal deliveries independently', () => {
  const groups = groupReplayOvers([
    delivery(10, 0, { batter_runs: 4 }),
    delivery(11, 0, { extra_runs: 1, is_legal: false, extra_type: 'wide' }),
    delivery(12, 0, { is_wicket: true })
  ]);
  const { runs, wickets, legalBalls } = groups[0];
  assert.deepEqual({ runs, wickets, legalBalls }, { runs: 5, wickets: 1, legalBalls: 2 });
});

test('Keeps repeated ball numbers individually identifiable', () => {
  const wide = delivery(10, 0, { ball_number: 3, extra_runs: 1, is_legal: false, extra_type: 'wide' });
  const noBall = delivery(11, 0, { ball_number: 3, extra_runs: 1, is_legal: false, extra_type: 'no_ball' });
  const legal = delivery(12, 0, { ball_number: 3, batter_runs: 1 });
  assert.equal(describeReplayDelivery(wide), 'Ball 3 · Wide · #10');
  assert.equal(describeReplayDelivery(noBall), 'Ball 3 · No-ball · #11');
  assert.equal(describeReplayDelivery(legal), 'Ball 3 · 1 run · #12');
  assert.deepEqual(groupReplayOvers([wide, noBall, legal])[0].deliveries.map(item => item.ball.seq), [10, 11, 12]);
});

test('Supports an empty snapshot and a partial over', () => {
  assert.deepEqual(groupReplayOvers(), []);
  const groups = groupReplayOvers([delivery(13, 2, { ball_number: 2 })]);
  assert.equal(groups[0].deliveries.length, 1);
  assert.equal(groups[0].over, 2);
});
