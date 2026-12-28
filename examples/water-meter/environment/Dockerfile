# The code of the example. It has no npm dependencies, and everything after `docker build` runs without network.
FROM node:24-alpine
RUN apk add --no-cache patch
WORKDIR /app
COPY meter/ /app/meter/
ENV TZ=UTC NO_COLOR=1
