FROM denoland/deno:debian-2.5.6

USER root

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        ca-certificates \
        curl \
        gnupg \
        python3 \
        python3-venv \
    && python3 -m venv /opt/yt-dlp \
    && /opt/yt-dlp/bin/pip install --no-cache-dir --upgrade pip yt-dlp \
    && ln -s /opt/yt-dlp/bin/yt-dlp /usr/local/bin/yt-dlp \
    && curl -fsSL https://deb.nodesource.com/setup_22.x | bash - \
    && apt-get install -y --no-install-recommends nodejs \
    && npm install -g --ignore-scripts @earendil-works/pi-coding-agent \
    && apt-get purge -y --auto-remove curl gnupg \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY yt-summarize.ts deno.json ./

RUN mkdir -p /data/.pi/agent \
    && chown -R deno:deno /app /data

ENV HOME=/data
ENV XDG_DATA_HOME=/data
ENV XDG_CACHE_HOME=/data/.cache

USER deno

VOLUME ["/data"]

ENTRYPOINT ["deno", "run", "--allow-all", "/app/yt-summarize.ts"]
CMD ["--help"]
