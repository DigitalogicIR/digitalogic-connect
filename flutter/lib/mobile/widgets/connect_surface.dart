import 'package:flutter/material.dart';

ThemeData connectMobileTheme(ThemeData base) {
  final dark = base.brightness == Brightness.dark;
  final background = dark ? const Color(0xff0e1220) : const Color(0xfff4f7ff);
  final scheme = base.colorScheme.copyWith(
    primary: dark ? const Color(0xff99c1ff) : const Color(0xff224ad0),
    onPrimary: dark ? const Color(0xff0a1c3c) : Colors.white,
    primaryContainer: dark ? const Color(0xff242f4a) : const Color(0xffedf3ff),
    surface: dark ? const Color(0xff191f31) : Colors.white,
    onSurface: dark ? const Color(0xfff2f5ff) : const Color(0xff131d40),
    onSurfaceVariant: dark ? const Color(0xffb3c2df) : const Color(0xff4b5a78),
    outlineVariant: dark ? const Color(0xff313d56) : const Color(0xffd6dff1),
  );
  return base.copyWith(
    colorScheme: scheme,
    primaryColor: scheme.primary,
    scaffoldBackgroundColor: background,
    cardColor: scheme.surface,
    dividerColor: scheme.outlineVariant,
    appBarTheme: base.appBarTheme.copyWith(
      backgroundColor: background,
      foregroundColor: scheme.onSurface,
      elevation: 0,
      titleTextStyle: base.textTheme.titleLarge?.copyWith(
        color: scheme.onSurface,
        fontWeight: FontWeight.w700,
      ),
    ),
    bottomNavigationBarTheme: BottomNavigationBarThemeData(
      backgroundColor: scheme.surface,
      elevation: 0,
      selectedItemColor: scheme.primary,
      unselectedItemColor: scheme.onSurfaceVariant,
      selectedLabelStyle: base.textTheme.labelMedium?.copyWith(
        fontWeight: FontWeight.w700,
      ),
      unselectedLabelStyle: base.textTheme.labelMedium,
    ),
  );
}

Duration connectMotion(BuildContext context) =>
    MediaQuery.disableAnimationsOf(context)
        ? Duration.zero
        : const Duration(milliseconds: 190);
