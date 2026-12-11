#!/usr/bin/env bash
set -euo pipefail

version=1.1.16
digest=0565c41affe6c3f409b0bddfaf5a24ccbf3f64f5f8e3fec250b69a0d5f6bdbcf
app=/opt/digitalogic-connect
state=/var/lib/digitalogic-connect
conf=/etc/digitalogic-connect
domain=${1:?Usage: install-server.sh rendezvous-hostname}
[[ "$domain" =~ ^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$ ]]
[[ "$(uname -m)" == x86_64 ]]

stage=$(mktemp -d)
trap 'rm -rf -- "$stage"' EXIT
curl --fail --silent --show-error --location --retry 3 --proto '=https' \
    "https://github.com/rustdesk/rustdesk-server/releases/download/$version/rustdesk-server-linux-amd64.zip" \
    --output "$stage/server.zip"
printf '%s  %s\n' "$digest" "$stage/server.zip" | sha256sum --check
unzip -q "$stage/server.zip" -d "$stage"
"$stage/amd64/hbbs" --version
"$stage/amd64/hbbr" --version

getent passwd digitalogic-connect >/dev/null ||
    useradd --system --user-group --home-dir "$state" --shell /usr/sbin/nologin digitalogic-connect
install -d -m 0755 "$app/$version" "$conf"
install -d -m 0700 -o digitalogic-connect -g digitalogic-connect "$state"
install -m 0755 "$stage/amd64/"{hbbs,hbbr} "$app/$version/"
if [[ ! -e "$conf/access.nft" ]]; then
    cat > "$conf/access.nft" <<'NFT'
table inet digitalogic_connect {
    set clients_v4 { type ipv4_addr; flags interval; }
    set clients_v6 { type ipv6_addr; flags interval; }
    chain input {
        type filter hook input priority -5; policy accept;
        iifname "lo" accept
        ip saddr @clients_v4 tcp dport { 21115, 21116, 21117 } accept
        ip saddr @clients_v4 udp dport 21116 accept
        ip6 saddr @clients_v6 tcp dport { 21115, 21116, 21117 } accept
        ip6 saddr @clients_v6 udp dport 21116 accept
        tcp dport 21115-21119 drop
        udp dport 21116 drop
    }
}
NFT
fi
printf 'CONNECT_RELAY=%s:21117\n' "$domain" > "$conf/server.env"

cat > /etc/systemd/system/digitalogic-connect-access.service <<'UNIT'
[Unit]
Description=Digitalogic Connect port access policy
Before=digitalogic-connect-hbbs.service digitalogic-connect-hbbr.service
After=nftables.service
[Service]
Type=oneshot
RemainAfterExit=yes
ExecStart=/usr/sbin/nft -f /etc/digitalogic-connect/access.nft
UNIT

for role in hbbs hbbr; do
    if [[ $role == hbbs ]]; then
        args='-k _ -r ${CONNECT_RELAY}'
        after=network-online.target
        extra=
    else
        args='-k _'
        after=digitalogic-connect-hbbs.service
        extra=$'Requires=digitalogic-connect-hbbs.service\n'
    fi
    cat > "/etc/systemd/system/digitalogic-connect-$role.service" <<UNIT
[Unit]
Description=Digitalogic Connect $role
Wants=network-online.target
Requires=digitalogic-connect-access.service
${extra}After=digitalogic-connect-access.service $after network-online.target
[Service]
Type=simple
User=digitalogic-connect
Group=digitalogic-connect
WorkingDirectory=$state
EnvironmentFile=$conf/server.env
ExecStart=$app/$version/$role $args
Restart=on-failure
RestartSec=3
UMask=0077
NoNewPrivileges=yes
PrivateTmp=yes
ProtectHome=yes
ProtectSystem=strict
ReadWritePaths=$state
[Install]
WantedBy=multi-user.target
UNIT
done

systemctl daemon-reload
systemctl start digitalogic-connect-hbbs.service
for (( second=0; second<15; second++ )); do
    [[ -s "$state/id_ed25519.pub" ]] && break
    sleep 1
done
test -s "$state/id_ed25519.pub"
systemctl start digitalogic-connect-hbbr.service
systemctl is-active --quiet digitalogic-connect-hbbs.service digitalogic-connect-hbbr.service
systemctl enable digitalogic-connect-hbbs.service digitalogic-connect-hbbr.service
