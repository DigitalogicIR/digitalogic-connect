// Preserve hostnames, ports and relay suffixes exactly as typed.
String normalizeConnectId(String value) {
  if (!RegExp(r'^[\s0-9۰-۹٠-٩]+$').hasMatch(value)) return value;
  return value.replaceAllMapped(RegExp('[۰-۹٠-٩]'), (match) {
    final code = match[0]!.codeUnitAt(0);
    return String.fromCharCode(0x30 + (code & 0x0f));
  });
}
