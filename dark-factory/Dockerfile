FROM node:24-bookworm
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
WORKDIR /opt/kit/demo
COPY hackathon-kit/demo/package*.json ./
RUN apt-get update && apt-get install -y --no-install-recommends python3 \
 && npm ci --ignore-scripts --no-audit --no-fund \
 && npx --no-install playwright install --with-deps chromium \
 && python3 -c "import sys; assert sys.version_info >= (3, 11)" \
 && chmod -R a+rX /ms-playwright
COPY hackathon-kit/hackathon/ /opt/kit/hackathon/
COPY hackathon-kit/tests/ /opt/kit/tests/
COPY hackathon-kit/demo/ ./
RUN mkdir -p .delivery && chown node:node .delivery
USER node
RUN python3 -m unittest discover -s ../tests
EXPOSE 43179
CMD ["python3","../hackathon/run.py","verify","story.json","checks.json"]
