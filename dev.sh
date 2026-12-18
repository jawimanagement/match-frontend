#!/bin/sh

cd server
npm run dev:v2 &
SERVER_PID=$!

cd ..

cleanup() {
    kill "$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
}

trap cleanup INT TERM EXIT

npm run dev