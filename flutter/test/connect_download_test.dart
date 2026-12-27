import 'package:flutter_hbb/common/connect_download.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('Troubleshooting opens the network guide without user data', () {
    expect(connectNetworkUri('fa').toString(),
        'https://connect.digitalogic.ir/fa.html#network');
    expect(connectNetworkUri('en').toString(),
        'https://connect.digitalogic.ir/#network');
  });

  test('Persian opens the localized Connect download page', () {
    expect(connectDownloadUri('fa').toString(),
        'https://connect.digitalogic.ir/fa.html');
  });

  test('English and unsupported languages use the default Connect page', () {
    for (final language in ['en', 'fr', '']) {
      expect(connectDownloadUri(language).toString(),
          'https://connect.digitalogic.ir/');
    }
  });
}
