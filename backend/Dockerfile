
FROM node:24-bookworm-slim

# Install FFmpeg, Python and native libraries required by MediaPipe/OpenCV.
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
    ffmpeg \
    python3 \
    python3-venv \
    libgl1 \
    libglib2.0-0 \
    libgomp1 && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./

RUN npm ci

COPY . .

# Create the Python environment at the exact path used by MediaService.
RUN python3 -m venv vision/.venv && \
    vision/.venv/bin/pip install --no-cache-dir -r vision/requirements.txt

RUN npm run build

EXPOSE 3001

CMD ["npm", "run", "start:prod"]
