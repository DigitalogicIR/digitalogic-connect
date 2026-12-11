use crate::common::is_valid_untrusted_peer_id;
use hbb_common::{
    config::{self, Config, DiscoveryPeer},
    log,
    tokio::sync::mpsc::UnboundedSender,
    ResultType,
};
use mdns_sd::{ServiceDaemon, ServiceEvent, ServiceInfo};
use socket2::{Domain, Protocol, Socket, Type};
use std::{
    collections::HashMap,
    io::{Read, Write},
    net::{IpAddr, Ipv4Addr, SocketAddr, TcpListener, UdpSocket},
    sync::atomic::{AtomicU16, Ordering},
    thread,
    time::{Duration, Instant},
};

const MDNS_GATE: &str = "allow-connect-mdns";
const SSDP_GATE: &str = "allow-connect-ssdp";
const SERVICE: &str = "_dlogic-connect._tcp.local.";
const ST: &str = "urn:digitalogic-ir:device:Connect:1";
const GROUP: Ipv4Addr = Ipv4Addr::new(239, 255, 255, 250);
const SSDP_PORT: u16 = 1900;
const TIMEOUT: Duration = Duration::from_secs(2);
const MAX_RESULTS: usize = 128;
static DIRECT_PORT: AtomicU16 = AtomicU16::new(0);

pub(crate) fn set_listener_port(port: u16) {
    DIRECT_PORT.store(port, Ordering::Release);
}

fn enabled(key: &str) -> bool {
    Config::get_option(key) == "Y"
}

fn private_ip(ip: Ipv4Addr) -> bool {
    ip.is_private() || ip.is_link_local()
}

pub(crate) fn is_on_lan(address: std::net::SocketAddrV4) -> bool {
    private_ip(*address.ip()) && address.port() != 0
        && local_addresses().iter().any(|&(ip, mask)| in_subnet(ip, *address.ip(), mask))
}

fn local_addresses() -> Vec<(Ipv4Addr, Ipv4Addr)> {
    default_net::get_interfaces()
        .into_iter()
        .flat_map(|interface| interface.ipv4)
        .filter_map(|addr| private_ip(addr.addr).then_some((addr.addr, addr.netmask)))
        .collect()
}

fn in_subnet(a: Ipv4Addr, b: Ipv4Addr, mask: Ipv4Addr) -> bool {
    let mask = u32::from(mask);
    mask != 0 && u32::from(a) & mask == u32::from(b) & mask
}

fn publish(
    tx: &UnboundedSender<DiscoveryPeer>,
    id: &str,
    name: &str,
    addr: Ipv4Addr,
    port: u16,
    local_id: &str,
) {
    if !private_ip(addr)
        || port == 0
        || id == local_id
        || !is_valid_untrusted_peer_id(id)
        || id.len() > 64
    {
        return;
    }
    let hostname: String = name.chars().filter(|c| !c.is_control()).take(63).collect();
    let _ = tx.send(DiscoveryPeer {
        id: id.into(),
        hostname,
        ip_mac: HashMap::from([(SocketAddr::from((addr, port)).to_string(), String::new())]),
        online: true,
        ..Default::default()
    });
}

pub(crate) fn browse(tx: &UnboundedSender<DiscoveryPeer>, local_id: &str) {
    for (gate, browser) in [
        (MDNS_GATE, browse_mdns as fn(UnboundedSender<DiscoveryPeer>, &str) -> ResultType<()>),
        (SSDP_GATE, browse_ssdp),
    ] {
        if enabled(gate) {
            let tx = tx.clone();
            let id = local_id.to_owned();
            thread::spawn(move || {
                if let Err(err) = browser(tx, &id) {
                    log::debug!("{gate} failed: {err}");
                }
            });
        }
    }
}

fn browse_mdns(tx: UnboundedSender<DiscoveryPeer>, local_id: &str) -> ResultType<()> {
    let daemon = ServiceDaemon::new()?;
    let result = (|| -> ResultType<()> {
        let events = daemon.browse(SERVICE)?;
        let local = local_addresses();
        let start = Instant::now();
        for _ in 0..MAX_RESULTS {
            let Some(remaining) = TIMEOUT.checked_sub(start.elapsed()) else {
                break;
            };
            let Ok(event) = events.recv_timeout(remaining) else {
                break;
            };
            if let ServiceEvent::ServiceResolved(peer) = event {
                if peer.get_port() == 0 {
                    continue;
                }
                if let Some(id) = peer.get_property_val_str("id") {
                    for addr in peer.get_addresses_v4() {
                        if local.iter().any(|&(ip, mask)| in_subnet(ip, addr, mask)) {
                            let name = peer.get_property_val_str("name").unwrap_or(peer.get_hostname());
                            publish(&tx, id, name, addr, peer.get_port(), local_id);
                        }
                    }
                }
            }
        }
        Ok(())
    })();
    let _ = daemon.shutdown();
    result
}

fn field<'a>(message: &'a str, name: &str) -> Option<&'a str> {
    message.lines().skip(1).take_while(|line| !line.trim().is_empty()).find_map(|line| {
        let (key, value) = line.split_once(':')?;
        key.eq_ignore_ascii_case(name).then_some(value.trim())
    })
}

fn browse_ssdp(tx: UnboundedSender<DiscoveryPeer>, local_id: &str) -> ResultType<()> {
    let locals = local_addresses();
    let encoded = format!(
        "M-SEARCH * HTTP/1.1\r\nHOST: {GROUP}:{SSDP_PORT}\r\nMAN: \"ssdp:discover\"\r\nMX: 1\r\nST: {ST}\r\n\r\n"
    );
    let mut sockets = Vec::new();
    for (ip, mask) in locals {
        let socket = Socket::new(Domain::IPV4, Type::DGRAM, Some(Protocol::UDP))?;
        socket.bind(&SocketAddr::from((ip, 0)).into())?;
        socket.set_multicast_if_v4(&ip)?;
        socket.set_multicast_ttl_v4(1)?;
        socket.set_nonblocking(true)?;
        let socket = UdpSocket::from(socket);
        if socket.send_to(encoded.as_bytes(), (GROUP, SSDP_PORT)).is_ok() {
            sockets.push((socket, ip, mask));
        }
    }
    if sockets.is_empty() {
        return Ok(());
    }
    let mut buf = [0; 1500];
    let start = Instant::now();
    for _ in 0..MAX_RESULTS {
        if start.elapsed() >= TIMEOUT {
            break;
        }
        for (socket, ip, mask) in &sockets {
            if let Ok((len, SocketAddr::V4(src))) = socket.recv_from(&mut buf) {
                if !in_subnet(*ip, *src.ip(), *mask) {
                    continue;
                }
                if let Ok(msg) = std::str::from_utf8(&buf[..len]) {
                    if msg.starts_with("HTTP/1.1 200 OK\r\n") && field(msg, "ST") == Some(ST) {
                        let port = field(msg, "X-Digitalogic-Port").and_then(|p| p.parse::<u16>().ok());
                        if let (Some(id), Some(port)) = (field(msg, "X-Digitalogic-ID"), port) {
                            publish(&tx, id, field(msg, "X-Digitalogic-Name").unwrap_or(id), *src.ip(), port, local_id);
                        }
                    }
                }
            }
        }
        thread::sleep(Duration::from_millis(16));
    }
    Ok(())
}

pub(crate) fn start_advertising() {
    // The RustDesk server starts once per process; changing either gate takes effect without a restart.
    thread::spawn(|| {
        let mut mdns: Option<(ServiceDaemon, _)> = None;
        let mut ssdp = None;
        loop {
            let port = DIRECT_PORT.load(Ordering::Acquire);
            let visible = port != 0 && config::option2bool(
                "enable-lan-discovery",
                &Config::get_option("enable-lan-discovery"),
            ) && enabled("direct-server")
                && !enabled("stop-service");
            let advertise_mdns_enabled = visible && enabled(MDNS_GATE);
            let advertise_ssdp_enabled = visible && enabled(SSDP_GATE);
            if !advertise_mdns_enabled && !advertise_ssdp_enabled {
                if let Some((daemon, _)) = mdns.take() {
                    let _ = ServiceDaemon::shutdown(&daemon);
                }
                ssdp = None;
                thread::sleep(Duration::from_secs(1));
                continue;
            }
            let id = Config::get_id();
            if !is_valid_untrusted_peer_id(&id) || id.len() > 64 {
                thread::sleep(Duration::from_secs(1));
                continue;
            }
            let name = crate::whoami_hostname();
            let name: String = name.chars().filter(|c| !c.is_control()).take(63).collect();
            let addrs = local_addresses();
            if !advertise_mdns_enabled || addrs.is_empty() {
                if let Some((daemon, _)) = mdns.take() {
                    let _ = ServiceDaemon::shutdown(&daemon);
                }
            } else {
                let state = (id.clone(), port, addrs.clone());
                if !addrs.is_empty() && mdns.as_ref().map(|(_, previous)| previous) != Some(&state) {
                    if let Some((daemon, _)) = mdns.take() {
                        let _ = ServiceDaemon::shutdown(&daemon);
                    }
                    match advertise_mdns(&id, &name, port, &addrs) {
                        Ok(daemon) => mdns = Some((daemon, state)),
                        Err(err) => log::trace!("DNS-SD advertisement: {err}"),
                    }
                }
            }
            if !advertise_ssdp_enabled || addrs.is_empty() {
                ssdp = None;
            } else if !addrs.is_empty() {
                if ssdp.as_ref().map(|responder: &Ssdp| &responder.interfaces) != Some(&addrs) {
                    ssdp = Ssdp::new(addrs).ok();
                }
                if let Some(responder) = &ssdp {
                    responder.handle(&id, &name, port);
                }
            }
            thread::sleep(Duration::from_millis(250));
        }
    });
}

fn instance_uuid(id: &str) -> String {
    use sha2::{Digest, Sha256};
    let mut digest = Sha256::digest(format!("Digitalogic Connect:{id}").as_bytes());
    digest[6] = (digest[6] & 15) | 0x80;
    digest[8] = (digest[8] & 63) | 0x80;
    let mut bytes = [0; 16];
    bytes.copy_from_slice(&digest[..16]);
    uuid::Uuid::from_bytes(bytes).to_string()
}

fn advertise_mdns(
    id: &str, name: &str, port: u16, interfaces: &[(Ipv4Addr, Ipv4Addr)],
) -> ResultType<ServiceDaemon> {
    let daemon = ServiceDaemon::new()?;
    let addresses: Vec<IpAddr> = interfaces.iter().map(|(ip, _)| IpAddr::V4(*ip)).collect();
    let instance = instance_uuid(id);
    let result = ServiceInfo::new(
        SERVICE,
        &instance,
        &format!("connect-{instance}.local."),
        &addresses[..],
        port,
        &[("id", id), ("name", name)][..],
    ).and_then(|service| daemon.register(service));
    if let Err(err) = result {
        let _ = daemon.shutdown();
        return Err(err.into());
    }
    Ok(daemon)
}

struct Ssdp {
    socket: UdpSocket,
    http: TcpListener,
    interfaces: Vec<(Ipv4Addr, Ipv4Addr)>,
}

impl Ssdp {
    fn new(interfaces: Vec<(Ipv4Addr, Ipv4Addr)>) -> ResultType<Self> {
        let socket = Socket::new(Domain::IPV4, Type::DGRAM, Some(Protocol::UDP))?;
        socket.set_reuse_address(true)?;
        #[cfg(unix)]
        socket.set_reuse_port(true)?;
        socket.bind(&SocketAddr::from((Ipv4Addr::UNSPECIFIED, SSDP_PORT)).into())?;
        for (ip, _) in &interfaces {
            socket.join_multicast_v4(&GROUP, ip)?;
        }
        socket.set_nonblocking(true)?;
        let http = TcpListener::bind((Ipv4Addr::UNSPECIFIED, 0))?;
        http.set_nonblocking(true)?;
        Ok(Self { socket: socket.into(), http, interfaces })
    }

    fn handle(&self, id: &str, name: &str, direct_port: u16) {
        let mut buf = [0; 1500];
        let uuid = instance_uuid(id);
        // Keep the responder bounded even if another LAN device floods multicast.
        for _ in 0..8 {
            let Ok((len, SocketAddr::V4(src))) = self.socket.recv_from(&mut buf) else {
                break;
            };
            let Some((ip, _)) = self.interfaces.iter().find(|(ip, mask)| in_subnet(*ip, *src.ip(), *mask)) else {
                continue;
            };
            let Ok(msg) = std::str::from_utf8(&buf[..len]) else {
                continue;
            };
            if msg.starts_with("M-SEARCH * HTTP/1.1\r\n")
                && field(msg, "MAN").is_some_and(|v| v.eq_ignore_ascii_case("\"ssdp:discover\""))
                && field(msg, "ST") == Some(ST)
            {
                if let Ok(endpoint) = self.http.local_addr() {
                    let port = endpoint.port();
                    let out = format!("HTTP/1.1 200 OK\r\nCACHE-CONTROL: max-age=60\r\nEXT:\r\nSERVER: Digitalogic/1.0 UPnP/1.1 Connect/1.0\r\nLOCATION: http://{ip}:{port}/connect.xml\r\nST: {ST}\r\nUSN: uuid:{uuid}::{ST}\r\nX-Digitalogic-ID: {id}\r\nX-Digitalogic-Port: {direct_port}\r\nX-Digitalogic-Name: {name}\r\n\r\n");
                    let _ = self.socket.send_to(out.as_bytes(), src);
                }
            }
        }
        if let Ok((mut stream, SocketAddr::V4(addr))) = self.http.accept() {
            if !self.interfaces.iter().any(|(ip, mask)| in_subnet(*ip, *addr.ip(), *mask)) {
                return;
            }
            if stream.set_read_timeout(Some(Duration::from_millis(200))).is_err()
                || stream.set_write_timeout(Some(Duration::from_millis(200))).is_err()
            {
                return;
            }
            if let Ok(len) = stream.read(&mut buf) {
                if buf[..len].starts_with(b"GET /connect.xml HTTP/1.") {
                    let body = format!(r#"<?xml version="1.0"?><root xmlns="urn:schemas-upnp-org:device-1-0"><specVersion><major>1</major><minor>1</minor></specVersion><device><deviceType>{ST}</deviceType><friendlyName>Digitalogic Connect</friendlyName><manufacturer>Digitalogic</manufacturer><modelName>Digitalogic Connect</modelName><UDN>uuid:{uuid}</UDN></device></root>"#);
                    let _ = write!(stream, "HTTP/1.1 200 OK\r\nContent-Type: application/xml\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}", body.len());
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn header_lookup_is_case_insensitive_and_does_not_read_message_body() {
        assert_eq!(field("HTTP/1.1 200 OK\r\nst: example\r\n\r\nX-Id: bad", "ST"), Some("example"));
        assert_eq!(field("HTTP/1.1 200 OK\r\n\r\nX-Id: bad", "X-ID"), None);
    }
    #[test]
    fn discovery_uses_private_on_link_addresses() {
        assert!(private_ip("192.168.10.11".parse().unwrap()));
        assert!(!private_ip("1.1.1.1".parse().unwrap()));
        let same = in_subnet("192.168.10.11".parse().unwrap(), "192.168.10.12".parse().unwrap(), "255.255.255.0".parse().unwrap());
        assert!(same);
    }
}
