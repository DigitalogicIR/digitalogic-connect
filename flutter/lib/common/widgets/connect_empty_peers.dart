import 'package:flutter/material.dart';

/// Purpose-specific empty states keep the peer search area useful in compact windows.
class ConnectEmptyPeers extends StatelessWidget {
  const ConnectEmptyPeers(
      {super.key, required this.icon, required this.message});

  final IconData icon;
  final String message;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final dark = theme.brightness == Brightness.dark;
    return LayoutBuilder(builder: (context, bounds) {
      final spacious = bounds.maxHeight >= 130;
      final reduced = MediaQuery.disableAnimationsOf(context) ||
          MediaQuery.highContrastOf(context);
      return Center(
          child: SingleChildScrollView(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          if (spacious)
            TweenAnimationBuilder<double>(
              tween: Tween(begin: reduced ? 1.0 : .87, end: 1.0),
              curve: Curves.easeOutCubic,
              duration:
                  reduced ? Duration.zero : const Duration(milliseconds: 320),
              builder: (_, scale, child) =>
                  Transform.scale(scale: scale, child: child),
              child: Container(
                height: 54,
                width: 72,
                margin: const EdgeInsets.only(bottom: 9),
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                      colors: dark
                          ? const [Color(0xff243561), Color(0xff1a404d)]
                          : const [Color(0xffe6ecff), Color(0xffd9fafc)]),
                  borderRadius: BorderRadius.circular(18),
                ),
                child: Icon(icon,
                    size: 29,
                    color: dark
                        ? const Color(0xff99ecff)
                        : const Color(0xff264ed5)),
              ),
            ),
          Text(message,
              textAlign: TextAlign.center,
              style: theme.textTheme.bodyMedium?.copyWith(height: 1.55)),
        ]),
      ));
    });
  }
}
