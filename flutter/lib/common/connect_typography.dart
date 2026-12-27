const connectDefaultLanguage = 'fa';

String connectLanguageCode(String saved) =>
    saved.isEmpty || saved == 'default' || saved == 'fa' ? 'fa' : 'en';

const connectFontAssets = {
  'ConnectYekanBakhFaNumVF': 'ConnectYekanBakhFaNumVF.ttf',
  'ConnectYekanBakhVF': 'ConnectYekanBakhVF.ttf',
  'ConnectIntra': 'ConnectIntra.ttf',
};

List<String> connectFontFamilies(String language, Set<String> loaded) {
  final persian = language == 'fa';
  return [
    if (persian && loaded.contains('ConnectYekanBakhFaNumVF'))
      'ConnectYekanBakhFaNumVF',
    if (!persian && loaded.contains('ConnectIntra')) 'ConnectIntra',
    if (loaded.contains('ConnectYekanBakhVF')) 'ConnectYekanBakhVF',
    if (persian) ...[
      'Yekan Bakh VF',
      'Yekan Bakh FaNum VF',
      'Yekan Bakh',
      if (loaded.contains('ConnectIntra')) 'ConnectIntra',
      'Noto Sans Arabic',
      'Tahoma',
    ],
    'Segoe UI',
    'Roboto',
    if (!persian) ...['Noto Sans Arabic', 'Tahoma'],
  ];
}
