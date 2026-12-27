import 'package:flutter/cupertino.dart' show CupertinoSwitch;
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_hbb/mobile/widgets/connect_settings.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  for (final platform in [TargetPlatform.android, TargetPlatform.iOS]) {
    testWidgets('Settings labels keep the theme font on $platform', (tester) async {
      const family = 'ConnectYekanBakhVF';
      var taps = 0;
      bool? toggled;
      var enabled = true;
      Widget page(String font) => MaterialApp(
            theme: ThemeData(platform: platform, fontFamily: font),
            home: Scaffold(
              body: ConnectSettingsList(sections: [
                ConnectSettingsSection(
                  title: const Text('تنظیمات'),
                  tiles: [
                    ConnectSettingsTile(
                      title: Builder(builder: (_) => const Text('حساب کاربری')),
                      value: const Text('کاربر'),
                      onPressed: (_) => taps++,
                    ),
                    ConnectSettingsTile.navigation(
                      title: const Text('نمایش'),
                      description: const Text('پوسته'),
                      onPressed: (_) => taps++,
                    ),
                    ConnectSettingsTile.switchTile(
                      enabled: enabled,
                      initialValue: false,
                      onToggle: (value) => toggled = value,
                      title: const Text('اعلان'),
                    ),
                  ],
                ),
              ]),
            ),
          );

      TextStyle style(String text) =>
          tester.renderObject<RenderParagraph>(find.text(text)).text.style!;
      await tester.pumpWidget(page(family));
      await tester.pumpAndSettle();
      for (final text in ['تنظیمات', 'حساب کاربری', 'کاربر', 'نمایش', 'پوسته', 'اعلان']) {
        final s = style(text);
        expect(s.fontFamily, family, reason: text);
        expect(s.fontVariations!.single.value, text == 'تنظیمات' ? 670 : 460);
      }
      await tester.tap(find.text('حساب کاربری'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('نمایش'));
      await tester.pumpAndSettle();
      expect(taps, 2);
      final toggle = find.byWidgetPredicate(
        (w) => w is Switch || w is CupertinoSwitch,
      ).last;
      await tester.tap(toggle);
      await tester.pumpAndSettle();
      expect(toggled, isTrue);
      toggled = null;
      final active = style('اعلان').color;
      enabled = false;
      await tester.pumpWidget(page('ConnectIntra'));
      await tester.pumpAndSettle();
      expect(style('اعلان').fontFamily, 'ConnectIntra');
      expect(style('اعلان').fontVariations, isNull);
      expect(style('اعلان').color, isNot(active));
      await tester.tap(toggle, warnIfMissed: false);
      await tester.pumpAndSettle();
      expect(toggled, isNull);
      expect(tester.takeException(), isNull);
    });
  }
}
