BEGIN;

INSERT INTO matches (
    id,
    team_a,
    team_b,
    status,
    current_innings,
    last_seq
)
VALUES (
    'demo',
    'India',
    'Australia',
    'live',
    1,
    0
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO innings (
    match_id,
    innings_number,
    batting_team,
    bowling_team,
    status
)
VALUES (
    'demo',
    1,
    'India',
    'Australia',
    'live'
)
ON CONFLICT (match_id, innings_number) DO NOTHING;

COMMIT;