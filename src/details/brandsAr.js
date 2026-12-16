// Libellés arabes des marques (affichage seulement : la valeur enregistrée reste le nom latin)
export const BRAND_AR = {
  Toyota: 'تويوتا', Mercedes: 'مرسيدس', Hyundai: 'هيونداي', Renault: 'رينو', Peugeot: 'بيجو',
  Nissan: 'نيسان', 'Land Rover': 'لاند روفر', Kia: 'كيا', Mitsubishi: 'ميتسوبيشي', Ford: 'فورد',
  Suzuki: 'سوزوكي', Volkswagen: 'فولكس فاغن', Honda: 'هوندا', Isuzu: 'إيسوزو', Autre: 'أخرى',
  Samsung: 'سامسونغ', Apple: 'آبل', Tecno: 'تكنو', Infinix: 'إنفينكس', Itel: 'آيتل',
  Xiaomi: 'شاومي', Huawei: 'هواوي', Oppo: 'أوبو', LG: 'إل جي', Sony: 'سوني', Hisense: 'هايسنس',
  TCL: 'تي سي إل', Philips: 'فيليبس', Microsoft: 'مايكروسوفت', Nintendo: 'نينتندو', Valve: 'فالف',
  HP: 'إتش بي', Dell: 'ديل', Lenovo: 'لينوفو', Asus: 'أسوس', Acer: 'إيسر', MSI: 'إم إس آي', Toshiba: 'توشيبا',
};
// Options de marque bilingues : fr = nom latin, ar = libellé arabe
export const brandOpts = (list) => list.map((x) => ({ v: x, fr: x, ar: BRAND_AR[x] || x }));
