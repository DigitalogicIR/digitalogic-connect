import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_hbb/common/connect_id.dart';
import 'package:flutter_hbb/common/connect_typography.dart';
import 'package:flutter_hbb/common/widgets/connect_empty_peers.dart';
import 'package:flutter_hbb/desktop/widgets/connect_surface.dart';
import 'package:flutter_hbb/mobile/widgets/connect_surface.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('Persian first run keeps explicit English and numeric host input', () {
    for (final saved in ['', 'default', 'fa']) {
      expect(connectLanguageCode(saved), 'fa');
    }
    expect(connectLanguageCode('en'), 'en');
    expect(connectFontFamilies('fa', {}).first, 'Yekan Bakh VF');
    expect(connectFontFamilies('fa', {'ConnectYekanBakhVF'}).first,
        'ConnectYekanBakhVF');
    expect(normalizeConnectId('۱۲۳ ٤٥٦'), '123 456');
    expect(normalizeConnectId('host:نام۱۲۳'), 'host:نام۱۲۳');
    expect(normalizeConnectId('office.local:21118'), 'office.local:21118');
    expect(connectMobileTheme(ThemeData.dark()).brightness, Brightness.dark);
  });

  testWidgets('The UAC notice stays below controls and RTL starts on the right',
      (tester) async {
    await tester.pumpWidget(const MaterialApp(
        home: Directionality(
            textDirection: TextDirection.rtl,
            child: Scaffold(
                body: ConnectWorkspace(
              identity: SizedBox(width: 260, child: ConnectBrand(fa: true,icon: Icon(Icons.devices))),
              workspace: ConnectSessionPanel(
                  composer: ConnectSurface(child: Text('شناسهٔ دستگاه مقصد')),
                  peers: ConnectEmptyPeers(icon: Icons.history, message: 'نشست‌های اخیر')),
              notice: ConnectUacNotice(fa: true),
            )))));
    await tester.pumpAndSettle();
    final composer = find.byType(ConnectSessionPanel);
    expect(tester.getCenter(find.byType(ConnectBrand)).dx,
        greaterThan(tester.getCenter(composer).dx));
    expect(tester.getTopLeft(find.byType(ConnectUacNotice)).dy,
        greaterThanOrEqualTo(tester.getBottomLeft(composer).dy));
    expect(find.byType(TextButton), findsNothing);
    expect(tester.takeException(), isNull);
  });

  testWidgets('Mica falls back to Acrylic and respects reduced motion',
      (tester) async {
    const channel = MethodChannel('ir.digitalogic.connect/backdrop');
    final styles = <String>[];
    final messenger = tester.binding.defaultBinaryMessenger;
    messenger.setMockMethodCallHandler(channel, (call) async {
      final String style = call.arguments['style'];
      styles.add(style);
      return style == 'acrylic';
    });
    addTearDown(() => messenger.setMockMethodCallHandler(channel, null));
    Widget app(bool reduced) => MaterialApp(
        home: MediaQuery(
            data: MediaQueryData(disableAnimations: reduced),
            child: const ConnectBackdrop(
                windows: true,
                child: ConnectEntrance(child: Text('دیجی کانکت')))));
    await tester.pumpWidget(app(false));
    await tester.pumpAndSettle();
    expect(styles, ['mica','acrylic']);
    await tester.pumpWidget(app(true));
    await tester.pumpAndSettle();
    expect(styles.last,'none');
    expect(tester.takeException(), isNull);
  });
}
