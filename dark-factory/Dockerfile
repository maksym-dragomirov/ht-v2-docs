FROM node:24-bookworm
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
WORKDIR /opt/kit/demo
COPY demo/package*.json ./
RUN apt-get update && apt-get install -y --no-install-recommends python3 \
 && npm ci --ignore-scripts --no-audit --no-fund \
 && npx --no-install playwright install --with-deps chromium \
 && python3 -c "import sys; assert sys.version_info >= (3, 11)" \
 && chmod -R a+rX /ms-playwright
COPY quality-gates/run.py /opt/kit/quality-gates/
COPY tests/test_runner.py tests/story.json /opt/kit/tests/
COPY demo/ ./
RUN mkdir -p .delivery && chown node:node .delivery
USER node
RUN python3 -m unittest discover -s ../tests
EXPOSE 43179
CMD ["python3","../quality-gates/run.py","verify","story.json","checks.json"]
