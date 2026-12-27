Uri connectDownloadUri(String languageCode) => Uri.https(
      'connect.digitalogic.ir',
      languageCode == 'fa' ? '/fa.html' : '/',
    );

Uri connectNetworkUri(String languageCode) =>
    connectDownloadUri(languageCode).replace(fragment: 'network');
