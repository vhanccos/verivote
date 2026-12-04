# Stage 1: Build React frontend
FROM node:22-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json* ./
RUN npm ci --no-audit --no-fund || npm install --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# Stage 2: Build Rust backend (latest stable Rust on Bookworm to match Cargo.lock v4 & glibc)
FROM rust:slim-bookworm AS backend-builder
WORKDIR /app
RUN apt-get update && apt-get install -y pkg-config build-essential && rm -rf /var/lib/apt/lists/*
ENV CARGO_BUILD_JOBS=2
COPY Cargo.toml Cargo.lock* ./
COPY crates/ ./crates/
RUN cargo build --release --bin verivote-server

# Stage 3: Minimal runtime
FROM debian:bookworm-slim
WORKDIR /app
RUN apt-get update && apt-get install -y ca-certificates && rm -rf /var/lib/apt/lists/*
COPY --from=backend-builder /app/target/release/verivote-server /app/verivote-server
COPY --from=frontend-builder /app/frontend/dist /app/frontend/dist

ENV PORT=7860
EXPOSE 7860
CMD ["/app/verivote-server"]
