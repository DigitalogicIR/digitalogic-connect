Uri _connectPage(String languageCode, String page) => Uri.https(
      'connect.digitalogic.ir',
      languageCode == 'fa' ? '/$page' : '/en/$page',
    );

Uri connectDownloadUri(String languageCode) =>
    _connectPage(languageCode, 'download');

Uri connectNetworkUri(String languageCode) =>
    _connectPage(languageCode, 'network');
