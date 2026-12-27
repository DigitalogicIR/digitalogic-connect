import 'package:flutter/material.dart';
import 'package:settings_ui/settings_ui.dart';

// settings_ui creates a new DefaultTextStyle inside each section and tile.
// Inherit its enabled/disabled colors, then restore the app font at the label.
class _Label extends StatelessWidget {
  const _Label(this.child, {this.heading = false});

  final Widget child;
  final bool heading;

  @override
  Widget build(BuildContext context) {
    final font = Theme.of(context).textTheme.bodyMedium;
    final family = font?.fontFamily;
    final yekan = family?.contains('Yekan') == true;
    return DefaultTextStyle.merge(
      style: TextStyle(
        fontFamily: family,
        fontFamilyFallback: font?.fontFamilyFallback,
        fontWeight: heading ? FontWeight.w700 : null,
        fontVariations: yekan
            ? [FontVariation('wght', heading ? 670 : 460)]
            : font?.fontVariations,
      ),
      child: child,
    );
  }
}

Widget? _optional(Widget? label) => label == null ? null : _Label(label);

class ConnectSettingsSection extends SettingsSection {
  ConnectSettingsSection({
    super.key,
    super.margin,
    required super.tiles,
    Widget? title,
  }) : super(title: title == null ? null : _Label(title, heading: true));
}

class ConnectSettingsTile extends SettingsTile {
  ConnectSettingsTile({
    super.key,
    super.leading,
    super.enabled,
    super.onPressed,
    required Widget title,
    Widget? trailing,
    Widget? description,
    Widget? value,
  }) : super(
          title: _Label(title),
          trailing: _optional(trailing),
          description: _optional(description),
          value: _optional(value),
        );

  ConnectSettingsTile.navigation({
    super.key,
    super.leading,
    super.enabled,
    super.onPressed,
    required Widget title,
    Widget? trailing,
    Widget? description,
    Widget? value,
  }) : super.navigation(
          title: _Label(title),
          trailing: _optional(trailing),
          description: _optional(description),
          value: _optional(value),
        );

  ConnectSettingsTile.switchTile({
    super.key,
    super.leading,
    super.enabled,
    super.onPressed,
    super.activeSwitchColor,
    required super.initialValue,
    required super.onToggle,
    required Widget title,
    Widget? trailing,
    Widget? description,
  }) : super.switchTile(
          title: _Label(title),
          trailing: _optional(trailing),
          description: _optional(description),
        );
}

class ConnectSettingsList extends StatelessWidget {
  const ConnectSettingsList({super.key, required this.sections});

  final List<AbstractSettingsSection> sections;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final palette = SettingsThemeData(
      settingsListBackground: theme.scaffoldBackgroundColor,
      settingsSectionBackground: colors.surface,
      settingsTileTextColor: colors.onSurface,
      tileDescriptionTextColor: colors.onSurfaceVariant,
      trailingTextColor: colors.onSurfaceVariant,
      leadingIconsColor: colors.primary,
      titleTextColor: colors.primary,
      dividerColor: colors.outlineVariant,
    );
    return SettingsList(
      brightness: theme.brightness,
      lightTheme: palette,
      darkTheme: palette,
      sections: sections,
    );
  }
}
