ARG UBUNTU_VERSION=24.04

FROM ubuntu:${UBUNTU_VERSION} AS base

ARG NODE_MAJOR=24
ARG DEBIAN_FRONTEND=noninteractive

ENV TZ="Etc/UTC"

# Packages installation
RUN <<EOT
set -e

apt-get update
apt-get -y upgrade

# Install tooling
apt-get -y install curl gnupg lsb-release

# Install CA certificates
apt-get -y install ca-certificates

# Set NodeJS repository
mkdir -p /etc/apt/keyrings
curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg
echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_${NODE_MAJOR}.x nodistro main" | tee /etc/apt/sources.list.d/nodesource.list

# Set Nginx repository
curl -fsSL https://nginx.org/keys/nginx_signing.key | gpg --dearmor -o /usr/share/keyrings/nginx-archive-keyring.gpg
echo "deb [signed-by=/usr/share/keyrings/nginx-archive-keyring.gpg] https://nginx.org/packages/ubuntu $(lsb_release -cs) nginx" | tee /etc/apt/sources.list.d/nginx.list

# Install packages
apt-get update
apt-get -y install nodejs nginx supervisor tzdata

# Remove unnecessary packages
apt-get -y purge gnupg lsb-release
apt-get -y autoremove
apt-get clean

# Clean
rm -rf /etc/nginx/sites-available/default /var/lib/apt/lists/*
rm -r /etc/apt/sources.list.d/nodesource.list /etc/apt/keyrings/nodesource.gpg
EOT

# Timezone setting
RUN <<EOT
set -e

ln -sf /usr/share/zoneinfo/$TZ /etc/localtime
echo $TZ > /etc/timezone
EOT

# Users setting
RUN <<EOT
set -e

useradd -r app
mkdir /opt/app
chown app:app /opt/app
EOT

FROM base AS deps

WORKDIR /opt/repository
COPY package.json package-lock.json lerna.json nx.json ./
COPY scripts ./scripts
COPY packages/components/package*.json ./packages/components/
COPY packages/interface-helpers/package*.json ./packages/interface-helpers/
COPY packages/javascript-wrapper/package*.json ./packages/javascript-wrapper/
COPY packages/ui/package*.json ./packages/ui/
RUN npm ci --ignore-scripts && node scripts/local-packages.mjs dependencies packages/ui

FROM deps AS builder

COPY . .
RUN node scripts/local-packages.mjs setup-app packages/ui
WORKDIR /opt/repository/packages/ui
COPY packages/ui/deploy/nginx /etc/nginx
COPY packages/ui/deploy/supervisor /etc/supervisor
ARG ANALYZE_BUNDLE
RUN ANALYZE_BUNDLE="$ANALYZE_BUNDLE" npm run build

FROM scratch AS statoscope-output

COPY --from=builder /opt/repository/packages/ui/dist/public/build/stats.json /stats.json

FROM builder AS production

RUN npm run deps:truncate

FROM base

WORKDIR /opt/app
COPY --from=production /opt/repository/packages/ui ./
COPY --from=production /etc/nginx /etc/nginx
COPY --from=production /etc/supervisor /etc/supervisor

RUN rm -rf /usr/lib/node_modules/npm && rm -f /usr/bin/npm /usr/bin/npx

EXPOSE 80
ENTRYPOINT ["/usr/bin/supervisord", "-c", "/etc/supervisor/supervisord.conf"]
