// Importer une annonce : texte collé ou capture d'écran → l'IA remplit le formulaire de dépôt (comme sur le site).
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { api } from '../src/api';
import { draftFromImport, IMPORT_SCHEMA } from '../src/importAd';
import { loadDraft, saveDraft } from '../src/draft';
import { useLang } from '../src/i18n';
import { pickPhotos, preparePhoto } from '../src/photos';
import { colors, radius } from '../src/theme';

const T = {
  fr: {
    title: 'Importer une annonce', intro: 'Collez le texte d’une annonce, ou envoyez sa capture d’écran : le formulaire sera rempli, vous vérifiez et publiez.',
    textT: 'Texte de l’annonce', textPh: 'Collez ici le texte (Facebook, WhatsApp, TikTok…)', readText: 'Remplir depuis le texte',
    shotT: 'Capture d’écran', shot: 'Choisir une capture d’écran', reading: 'Lecture en cours…',
    noText: 'Je n’ai pas trouvé d’annonce dans ce texte.', limit: 'Limite d’import atteinte pour aujourd’hui. Réessayez demain.',
    err: 'Une erreur est survenue. Réessayez.', photosNote: 'Les photos ne sont pas reprises : ajoutez-les dans le formulaire.',
  },
  ar: {
    title: 'استيراد إعلان', intro: 'الصق نص الإعلان أو أرسل لقطة شاشته: تُملأ الاستمارة، تراجعها وتنشر.',
    textT: 'نص الإعلان', textPh: 'الصق النص هنا (فيسبوك، واتساب، تيك توك…)', readText: 'ملء من النص',
    shotT: 'لقطة شاشة', shot: 'اختر لقطة شاشة', reading: 'جارٍ القراءة…',
    noText: 'لم أجد إعلاناً في هذا النص.', limit: 'تم بلوغ حد الاستيراد لهذا اليوم. حاول غداً.',
    err: 'حدث خطأ. حاول مرة أخرى.', photosNote: 'لا تُنقل الصور: أضفها في الاستمارة.',
  },
};

export default function Importer() {
  const { lang, rtl } = useLang();
  const t = (k) => T[lang][k] ?? k;
  const al = rtl ? { textAlign: 'right' } : null;
  const row = { flexDirection: rtl ? 'row-reverse' : 'row' };
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  // Enregistre le brouillon rempli et ouvre le formulaire (qui le relit au démarrage)
  async function finish(it, raw) {
    const { draft: base } = await loadDraft();
    await saveDraft(draftFromImport(base, it, raw));
    router.replace('/importer-form');
  }

  async function readText() {
    if (!text.trim() || busy) return;
    setBusy(true); setMsg('');
    try {
      const r = await api.aiParse({ text, multi: false, schema: IMPORT_SCHEMA });
      if (r.limit) { setMsg(t('limit')); return; }
      const it = (r.items || [])[0];
      if (!it) { setMsg(t('noText')); return; }
      const first = text.split('\n').map((x) => x.trim()).find((x) => x.replace(/[^\w؀-ۿ]/g, '').length > 2) || '';
      await finish(it, { title: first.slice(0, 70), desc: text.slice(0, 1000) });
    } catch { setMsg(t('err')); }
    finally { setBusy(false); }
  }

  async function readShot() {
    if (busy) return;
    let p;
    try { [p] = await pickPhotos('library', 1); } catch { setMsg(t('err')); return; }
    if (!p) return;
    setBusy(true); setMsg('');
    try {
      const img = await preparePhoto(p, 1400, 0.8);
      const r = await api.aiRead({ img, lang: lang === 'ar' ? 'ar' : 'fr', schema: IMPORT_SCHEMA });
      if (r.limit) { setMsg(t('limit')); return; }
      const it = (r.items || [])[0];
      if (!it && !r.text) { setMsg(t('noText')); return; }
      await finish(it, { title: '', desc: r.text || '' });
    } catch { setMsg(t('err')); }
    finally { setBusy(false); }
  }

  return (
    <>
      <Stack.Screen options={{ title: t('title') }} />
      <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Text style={[s.intro, al]}>{t('intro')}</Text>

        <View style={s.card}>
          <Text style={[s.h, al]}>{t('textT')}</Text>
          <TextInput value={text} onChangeText={setText} multiline placeholder={t('textPh')} placeholderTextColor={colors.muted}
            style={[s.input, s.area, al]} editable={!busy} />
          <Pressable onPress={readText} disabled={busy || !text.trim()} style={[s.btn, (busy || !text.trim()) && s.off]}>
            <Text style={s.btnTxt}>{t('readText')}</Text>
          </Pressable>
        </View>

        <View style={s.card}>
          <Text style={[s.h, al]}>{t('shotT')}</Text>
          <Pressable onPress={readShot} disabled={busy} style={[s.btn, s.btnAlt, busy && s.off, row]}>
            <Text style={[s.btnTxt, { color: colors.primary }]}>{t('shot')}</Text>
          </Pressable>
        </View>

        {busy && <View style={[s.busy, row]}><ActivityIndicator color={colors.primary} /><Text style={[s.note, al]}>{t('reading')}</Text></View>}
        {!!msg && <Text style={[s.msg, al]}>{msg}</Text>}
        <Text style={[s.note, al]}>{t('photosNote')}</Text>
      </ScrollView>
    </>
  );
}

const s = StyleSheet.create({
  intro: { fontSize: 15, color: colors.text, lineHeight: 22 },
  card: { backgroundColor: colors.white, borderRadius: radius.l, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 10 },
  h: { fontSize: 16, fontWeight: '800', color: colors.text },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.m, padding: 12, fontSize: 15, color: colors.text, backgroundColor: colors.white },
  area: { minHeight: 140, textAlignVertical: 'top' },
  btn: { backgroundColor: colors.primary, borderRadius: radius.m, paddingVertical: 14, alignItems: 'center' },
  btnAlt: { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.primary },
  btnTxt: { color: colors.white, fontWeight: '800', fontSize: 16 },
  off: { opacity: 0.5 },
  busy: { alignItems: 'center', gap: 10 },
  msg: { color: colors.danger, fontWeight: '700', fontSize: 15 },
  note: { color: colors.muted, fontSize: 13, lineHeight: 19 },
});
