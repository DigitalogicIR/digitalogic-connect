import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

/// A bounded entrance transition. Do not retain a second copy of session fields.
class ConnectEntrance extends StatelessWidget {
  const ConnectEntrance({super.key, required this.child, this.delay = 0});
  final Widget child;
  final double delay;
  @override
  Widget build(BuildContext context) {
    final quiet = MediaQuery.disableAnimationsOf(context) ||
        MediaQuery.highContrastOf(context);
    if (quiet) return child;
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0.0, end: 1.0),
      duration: const Duration(milliseconds: 390),
      curve: Interval(delay, 1, curve: Curves.easeOutCubic),
      child: child,
      builder: (_, t, content) => Transform.translate(
        offset: Offset(0, 10 * (1 - t)),
        child: Opacity(opacity: t, child: content),
      ),
    );
  }
}

class ConnectSurface extends StatelessWidget {
  const ConnectSurface(
      {super.key,
      required this.child,
      this.padding = EdgeInsets.zero,
      this.focused = false});
  final Widget child;
  final EdgeInsetsGeometry padding;
  final bool focused;

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    final hc = MediaQuery.highContrastOf(context);
    final edge = dark ? const Color(0xff364566) : const Color(0xffd5e0f6);
    return AnimatedContainer(
      duration: MediaQuery.disableAnimationsOf(context)
          ? Duration.zero
          : const Duration(milliseconds: 180),
      curve: Curves.easeOutCubic,
      padding: padding,
      decoration: BoxDecoration(
        color: hc
            ? Theme.of(context).colorScheme.surface
            : dark
                ? const Color(0xff17233d)
                : Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(
            width: 1.25,
            color: hc
                ? Theme.of(context).colorScheme.onSurface
                : focused
                    ? (dark ? const Color(0xff87f1fa) : const Color(0xff2856de))
                    : edge),
        boxShadow: hc
            ? null
            : [
                BoxShadow(
                    color: Color(focused ? 0x232654de : 0x0d152e63),
                    blurRadius: focused ? 20 : 14,
                    offset: const Offset(0, 5))
              ],
      ),
      child: Material(type: MaterialType.transparency, child: child),
    );
  }
}

/// Painted at the available size so the artwork never competes with the text.
class _SignalPainter extends CustomPainter {
  const _SignalPainter();
  @override
  void paint(Canvas canvas, Size size) {
    final origin = Offset(size.width * .15, size.height * .95);
    final line = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1
      ..color = const Color(0x298edffd);
    for (final radius in [24.0, 46.0, 68.0, 90.0, 112.0]) {
      canvas.drawCircle(origin, radius, line);
    }
    final dot = Paint()..color = const Color(0x9982edf8);
    canvas.drawCircle(origin.translate(0, -46), 3, dot);
    canvas.drawCircle(origin.translate(59, -34), 2.4, dot);
    canvas.drawCircle(origin.translate(90, 0), 2.4, dot);
  }

  @override
  bool shouldRepaint(_SignalPainter oldDelegate) => false;
}

class ConnectBrand extends StatelessWidget {
  const ConnectBrand({super.key, required this.fa, required this.icon});
  final bool fa;
  final Widget icon;
  @override
  Widget build(BuildContext context) => ClipRRect(
        borderRadius: BorderRadius.circular(17),
        child: DecoratedBox(
          decoration: const BoxDecoration(
              gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [
                Color(0xff493fa2),
                Color(0xff15275e),
                Color(0xff0f1b3c)
              ])),
          child: CustomPaint(
            painter: const _SignalPainter(),
            child: Padding(
                padding:
                    const EdgeInsets.symmetric(horizontal: 15, vertical: 17),
                child: Row(children: [
                  DecoratedBox(
                      decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(12)),
                      child: Padding(
                          padding: const EdgeInsets.all(6), child: icon)),
                  const SizedBox(width: 11),
                  Expanded(
                      child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                        Text(fa ? 'دیجی کانکت' : 'Digi Connect',
                            style: const TextStyle(
                                fontWeight: FontWeight.w800,
                                fontSize: 20,
                                height: 1.35,
                                color: Colors.white)),
                        Text(fa ? 'پشتیبانی از راه دور' : 'Remote support',
                            style: const TextStyle(
                                color: Color(0xff8cf3fa),
                                fontSize: 12.5,
                                height: 1.7)),
                      ])),
                ])),
          ),
        ),
      );
}

/// One application notice outside the credential and session panels.
/// This is informational. Windows always controls the elevation prompt.
class ConnectUacNotice extends StatelessWidget {
  const ConnectUacNotice({super.key, required this.fa, this.onInstall});
  final bool fa;
  final VoidCallback? onInstall;

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    final fg = dark ? const Color(0xffffdf9b) : const Color(0xff6d460e);
    return DecoratedBox(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
            color: dark ? const Color(0xff685438) : const Color(0xffe6d3aa)),
        color: dark ? const Color(0xff332d28) : const Color(0xfffff8e9),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
        child: Row(children: [
          Icon(Icons.shield_outlined, size: 20, color: fg),
          const SizedBox(width: 9),
          Expanded(
              child: Text(
                  fa
                      ? 'در نسخهٔ قابل حمل، پیام امنیتی ویندوز (UAC) را باید روی همین دستگاه تأیید کنید.'
                      : 'Portable mode requires someone at this computer to approve Windows security prompts (UAC).',
                  style: TextStyle(color: fg, height: 1.55, fontSize: 13))),
          if (onInstall != null)
            TextButton(
                onPressed: onInstall,
                child: Text(fa ? 'نصب برنامه' : 'Install',
                    style: TextStyle(color: fg, fontWeight: FontWeight.w700))),
        ]),
      ),
    );
  }
}

/// The runner decides whether DWM is available. Remote session canvases stay opaque.
class ConnectBackdrop extends StatefulWidget {
  const ConnectBackdrop(
      {super.key, required this.child, required this.windows});
  final Widget child;
  final bool windows;
  @override
  State<ConnectBackdrop> createState() => _ConnectBackdropState();
}

class _ConnectBackdropState extends State<ConnectBackdrop> {
  static const _channel = MethodChannel('ir.digitalogic.connect/backdrop');
  bool _active = false;
  bool _allowed = false;
  int _revision = 0;
  bool? _dark;
  @override
  void initState() {
    super.initState();
    if (widget.windows) {
      _channel.setMethodCallHandler((call) async {
        if (call.method == 'backdropChanged' && mounted) {
          setState(() => _active = _allowed && call.arguments == true);
        }
      });
    }
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final dark = Theme.of(context).brightness == Brightness.dark;
    final allowed = widget.windows &&
        !MediaQuery.highContrastOf(context) &&
        !MediaQuery.disableAnimationsOf(context);
    if (dark == _dark && allowed == _allowed) return;
    _allowed = allowed;
    _dark = dark;
    if (!allowed) _active = false;
    if (widget.windows) _apply(++_revision, dark, allowed);
  }

  Future<void> _apply(int revision, bool dark, bool allowed) async {
    bool active = false;
    try {
      for (final style
          in allowed ? const ['mica', 'acrylic'] : const ['none']) {
        final result = await _channel
            .invokeMethod<bool>('setBackdrop', {'style': style, 'dark': dark});
        if (!mounted || revision != _revision) return;
        if (result == true) {
          active = allowed;
          break;
        }
      }
    } on PlatformException {
      active = false;
    } on MissingPluginException {
      active = false;
    }
    if (mounted && revision == _revision && _active != active)
      setState(() => _active = active);
  }

  @override
  void dispose() {
    ++_revision;
    if (widget.windows) _channel.setMethodCallHandler(null);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final base =
        _dark == true ? const Color(0xff0c152b) : const Color(0xffeff4fe);
    final color = MediaQuery.highContrastOf(context)
        ? Theme.of(context).colorScheme.surface
        : _active
            ? base.withOpacity(.58)
            : base;
    return ColoredBox(color: color, child: widget.child);
  }
}

class ConnectWorkspace extends StatelessWidget {
  const ConnectWorkspace(
      {super.key, required this.identity, this.workspace, this.notice});
  final Widget identity;
  final Widget? workspace;
  final Widget? notice;
  @override
  Widget build(BuildContext context) => Column(children: [
        Expanded(
            child: Row(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            ConnectEntrance(child: identity),
            if (workspace != null) Expanded(child: workspace!),
          ],
        )),
        if (notice != null && workspace != null)
          Padding(
              padding: const EdgeInsets.fromLTRB(12, 0, 12, 10),
              child: ConnectEntrance(delay: .3, child: notice!)),
      ]);
}

class ConnectSessionPanel extends StatelessWidget {
  const ConnectSessionPanel(
      {super.key, required this.composer, required this.peers, this.status});
  final Widget composer;
  final Widget peers;
  final Widget? status;
  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsetsDirectional.fromSTEB(8, 12, 12, 4),
      child: LayoutBuilder(builder: (context, bounds) {
        return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              ConstrainedBox(
                constraints: BoxConstraints(maxHeight: bounds.maxHeight * .63),
                child: SingleChildScrollView(
                  child: ConnectEntrance(delay: .10, child: composer),
                ),
              ),
              const SizedBox(height: 10),
              Expanded(
                  child: ConnectEntrance(
                      delay: .21,
                      child: ConnectSurface(
                        padding: const EdgeInsets.fromLTRB(8, 6, 8, 4),
                        child: ClipRRect(
                            borderRadius: BorderRadius.circular(12),
                            child: peers),
                      ))),
              if (status != null) status!,
            ]);
      }),
    );
  }
}
