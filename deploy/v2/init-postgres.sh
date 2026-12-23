#!/bin/sh
set -eu

psql --no-psqlrc --set ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<'SQL'
\getenv app_password SCORING_APP_DB_PASSWORD
SELECT format('CREATE ROLE scoring_app LOGIN PASSWORD %L', :'app_password')
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'scoring_app')
\gexec
GRANT CONNECT, CREATE ON DATABASE scoring_v2 TO scoring_app;
ALTER SCHEMA public OWNER TO scoring_app;
CREATE SCHEMA IF NOT EXISTS log_service AUTHORIZATION scoring_app;
SQL
