#!/bin/sh

cd server
npm run start:v2 &
SERVER_PID=$!

cd ..

cleanup() {
    kill "$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
}

trap cleanup INT TERM EXIT

npm run build && npm run preview