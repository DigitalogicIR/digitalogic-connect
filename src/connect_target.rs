/// A hostname-only direct target. Plain one-label names remain RustDesk IDs.
pub(crate) fn direct_hostname(peer: &str, default_port: i32) -> Option<String> {
    let (host, explicit) = match peer.strip_prefix("host:") {
        Some(host) => (host, true),
        None => (peer, false),
    };
    let labels = host.strip_suffix('.').unwrap_or(host);
    if host.len() > 254
        || (!explicit && !labels.contains('.'))
        || labels.parse::<std::net::IpAddr>().is_ok()
        || !labels.split('.').all(|label| {
            let bytes = label.as_bytes();
            !bytes.is_empty()
                && bytes.len() <= 63
                && bytes[0].is_ascii_alphanumeric()
                && bytes[bytes.len() - 1].is_ascii_alphanumeric()
                && bytes.iter().all(|c| c.is_ascii_alphanumeric() || *c == b'-')
        })
    {
        return None;
    }
    Some(format!("{host}:{default_port}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hostnames_do_not_reclassify_ids_or_relay_selectors() {
        for input in ["Desktop_01", "MyId", "125642", "site.net:0", "id@site.net", "foo..bar", "bad-.lan", "host:"] {
            assert_eq!(direct_hostname(input, 21118), None, "{input}");
        }
        assert_eq!(direct_hostname("Desk-01.office.local", 21118).as_deref(), Some("Desk-01.office.local:21118"));
        assert_eq!(direct_hostname("desk.office.", 21118).as_deref(), Some("desk.office.:21118"));
        assert_eq!(direct_hostname("host:DESK-01", 21118).as_deref(), Some("DESK-01:21118"));
    }
}
