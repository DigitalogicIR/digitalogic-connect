import 'package:flutter_hbb/common/connect_download.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('Troubleshooting opens the network guide without user data', () {
    expect(connectNetworkUri('fa').toString(),
        'https://connect.digitalogic.ir/network');
    expect(connectNetworkUri('en').toString(),
        'https://connect.digitalogic.ir/en/network');
  });

  test('Persian opens the localized Connect download page', () {
    expect(connectDownloadUri('fa').toString(),
        'https://connect.digitalogic.ir/download');
  });

  test('English and unsupported languages use the English downloads page', () {
    for (final language in ['en', 'fr', '']) {
      expect(connectDownloadUri(language).toString(),
          'https://connect.digitalogic.ir/en/download');
    }
  });
}
