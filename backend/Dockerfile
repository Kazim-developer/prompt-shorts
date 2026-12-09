
FROM node:24-bookworm-slim

RUN apt-get update && \
    apt-get install -y --no-install-recommends \
    ffmpeg \
    python3 \
    python3-venv \
    libegl1 \
    libgles2 \
    libglib2.0-0 \
    libgl1 \
    libstdc++6 \
    libgomp1 && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY . .

RUN python3 -m venv vision/.venv && \
    vision/.venv/bin/pip install --no-cache-dir -r vision/requirements.txt

RUN npm run build

EXPOSE 3001

CMD ["npm", "run", "start:prod"]
