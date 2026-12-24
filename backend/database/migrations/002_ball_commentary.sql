BEGIN;

ALTER TABLE balls
ADD COLUMN commentary_source VARCHAR(10)
CHECK (commentary_source IN ('ai', 'fallback'));

ALTER TABLE balls
ADD COLUMN commentary_updated_at TIMESTAMPTZ;

COMMIT;