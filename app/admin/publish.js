// Publier pour un numéro : on tape le numéro du vendeur, l'annonce part dans son compte (créé si besoin)
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import KeyboardScroll from '../../src/components/KeyboardScroll';
import { router, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../../src/auth';

import { api, cleanPhone } from '../../src/api';
import { ltr } from '../../src/ltr';
import { adminT } from '../../src/adminShared';
import AdForm from '../../src/components/AdForm';
import AdminGate from '../../src/components/AdminGate';
import { useLang } from '../../src/i18n';
import { colors, radius } from '../../src/theme';
import { Camera, Square, SquareCheck, X } from 'lucide-react-native';
import { pickPhotos } from '../../src/photos';
import { mediaUrl } from '../../src/api';
import { readAdShot } from '../../src/shotRead';

const T = {
  fr: { title: 'Publier pour un numéro', help: 'Tapez le numéro du vendeur : l’annonce sera publiée dans son compte. S’il n’a pas de compte, il sera créé.',
    phone: 'Numéro du vendeur (8 chiffres)', find: 'Chercher', noAcc: 'Aucun compte avec ce numéro. Écrivez son nom : le compte sera créé.',
    name: 'Nom du vendeur', verifyNew: 'J’ai parlé au vendeur sur ce numéro', verifyBtn: 'Valider son numéro', verified: '✓ Numéro vérifié',
    go: 'Préparer l’annonce', shopNew: 'Créer sa boutique', shopEdit: 'Modifier sa boutique', shopHas: 'Boutique : {b}', cancel: 'Annuler', done: 'Annonce publiée ✓', again: 'Publier une autre annonce pour lui', other: 'Autre vendeur', sendWa: 'Envoyer ses accès sur WhatsApp',
    errPhone: 'Numéro invalide (8 chiffres, commence par 2, 3 ou 4).', errName: 'Écrivez le nom du vendeur.', err: 'Action impossible. Vérifiez la connexion.',
    waMsg: 'Bonjour {n}, votre annonce est en ligne sur Bi3li. Pour entrer dans votre compte : numéro {p}, code secret {w}.',
    shot: 'Ajouter une capture d’écran', shotHelp: 'Photos découpées et texte gardé tel quel (titre et description), puis le formulaire s’ouvre.', reading: 'Lecture de la capture…',
    shotOk: 'Capture lue ✓', shotPh: '{n} photo(s)', shotNoPh: 'Aucune photo trouvée : vous les ajouterez dans le formulaire.', shotNeedPhone: 'Numéro non trouvé dans la capture : tapez-le puis « Chercher ».',
    limit: 'Limite IA du jour atteinte. Réessayez demain ou remplissez à la main.', empty: 'Rien trouvé dans cette capture.', shotDel: 'Retirer la capture' },
  ar: { title: 'النشر لرقم بائع', help: 'اكتب رقم البائع: سيُنشر الإعلان في حسابه. إذا لم يكن لديه حساب، سيُنشأ.',
    phone: 'رقم البائع (8 أرقام)', find: 'بحث', noAcc: 'لا يوجد حساب بهذا الرقم. اكتب اسمه: سيُنشأ الحساب.',
    name: 'اسم البائع', verifyNew: 'تحدثت مع البائع على هذا الرقم', verifyBtn: 'توثيق رقمه', verified: '✓ رقم موثّق',
    go: 'تجهيز الإعلان', shopNew: 'إنشاء متجر له', shopEdit: 'تعديل متجره', shopHas: 'المتجر: {b}', cancel: 'إلغاء', done: 'تم نشر الإعلان ✓', again: 'نشر إعلان آخر له', other: 'بائع آخر', sendWa: 'أرسل له بيانات الدخول على واتساب',
    errPhone: 'رقم غير صحيح (8 أرقام، يبدأ بـ 2 أو 3 أو 4).', errName: 'اكتب اسم البائع.', err: 'تعذّر تنفيذ الإجراء. تحقق من الاتصال.',
    waMsg: 'السلام عليكم {n}، إعلانك منشور الآن في بيعلي. لدخول حسابك: الرقم {p}، الرقم السري {w}.',
    shot: 'إضافة لقطة شاشة', shotHelp: 'تُقص الصور ويُحفظ النص كما هو (العنوان والوصف)، ثم تُفتح الاستمارة.', reading: 'جارٍ قراءة اللقطة…',
    shotOk: 'تمت قراءة اللقطة ✓', shotPh: '{n} صورة', shotNoPh: 'لم يتم العثور على صور: ستضيفها في الاستمارة.', shotNeedPhone: 'لم يُعثر على الرقم في اللقطة: اكتبه ثم اضغط «بحث».',
    limit: 'تم بلوغ حد الذكاء الاصطناعي اليوم. أعد المحاولة غداً أو املأ يدوياً.', empty: 'لم يُعثر على شيء في هذه اللقطة.', shotDel: 'حذف اللقطة' },
};

export default function Publish() {
  const bottomInset = useSafeAreaInsets().bottom; // fin de liste au-dessus des boutons du téléphone
  const { lang, rtl } = useLang();
  const t = (k) => T[lang][k];
  const at = adminT(lang);
  const al = rtl ? { textAlign: 'right' } : null;
  const row = { flexDirection: rtl ? 'row-reverse' : 'row' };
  const [phone, setPhone] = useState('');
  const [found, setFound] = useState(null);   // { user } ou { user: null } après la recherche
  const [name, setName] = useState('');
  const [verify, setVerify] = useState(false);
  const [target, setTarget] = useState(null); // formulaire d'annonce en mode administrateur
  const [result, setResult] = useState(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [shot, setShot] = useState(null);     // annonce lue sur une capture : { item, photos, phone, seller }
  const [reading, setReading] = useState(false);
  const [last, setLast] = useState(null);     // dernier vendeur pour qui on a ouvert le formulaire
  useEffect(() => { if (target) setLast({ phone: target.phone, name: target.name }); }, [target]);
  // « نشر إعلان آخر » : nouveau formulaire vide pour le même vendeur (même numéro)
  function againSame() {
    if (!last) { setResult(null); return; }
    setResult(null); setMsg('');
    setTarget({ kind: 'phone', phone: last.phone, name: last.name, verify: false,
      onDone: (r) => { setTarget(null); setResult(r); setFound(null); setPhone(''); setName(''); setShot(null); } });
  }
  // Ouvert depuis la page d'un vendeur (bouton « إضافة إعلان له ») : numéro et nom déjà connus, on va droit au formulaire
  const params = useLocalSearchParams();
  const { user } = useAuth();
  const boss = !!user?.admin; // la validation du numéro reste réservée à l'administrateur
  useEffect(() => {
    const ph = cleanPhone(params.phone);
    if (/^[234]\d{7}$/.test(ph)) {
      setPhone(ph);
      setTarget({ kind: 'phone', phone: ph, name: String(params.name || ''), verify: false,
        onDone: (r) => { setTarget(null); setResult(r); setFound(null); setPhone(''); setName(''); } });
    }
  }, [params.phone]);

  async function find(ph0) {
    const ph = typeof ph0 === 'string' ? ph0 : phone;
    if (!/^[234]\d{7}$/.test(cleanPhone(ph))) { setMsg(t('errPhone')); return; }
    setBusy(true); setMsg(''); setResult(null);
    try { setFound(await api.adminLookup(ph)); setVerify(false); }
    catch { setMsg(t('err')); }
    finally { setBusy(false); }
  }

  async function verifyExisting() {
    setBusy(true); setMsg('');
    try {
      await api.adminVerify(found.user.id, true);
      setFound({ user: { ...found.user, verified: true } });
    } catch { setMsg(t('err')); }
    finally { setBusy(false); }
  }

  function start() {
    const who = found?.user ? found.user.name : name.trim();
    if (!who) { setMsg(t('errName')); return; }
    setMsg('');
    setTarget({
      kind: 'phone', phone: cleanPhone(phone), name: who, verify: !found?.user && verify,
      ...(shot ? { item: shot.item, photos: shot.photos } : {}), // formulaire déjà rempli depuis la capture
      onDone: (r) => { setTarget(null); setResult(r); setFound(null); setPhone(''); setName(''); setVerify(false); setShot(null); },
    });
  }

  // Capture d'écran d'une annonce → photos découpées + titre/description du vendeur → formulaire
  async function readShot() {
    let p;
    try { [p] = await pickPhotos('library', 1); } catch { setMsg(t('err')); return; }
    if (!p) return;
    setReading(true); setMsg(''); setResult(null);
    try {
      const r = await readAdShot(p, lang);
      if (r.limit) { setMsg(t('limit')); return; }
      if (r.empty) { setMsg(t('empty')); return; }
      setShot(r);
      if (!name.trim() && r.seller) setName(r.seller);
      const ph = cleanPhone(phone) || r.phone;
      if (/^[234]\d{7}$/.test(ph)) {
        setPhone(ph);
        // compte existant → le formulaire s'ouvre tout de suite ; sinon on demande le nom
        setBusy(true);
        try {
          const f = await api.adminLookup(ph);
          setFound(f); setVerify(false);
          if (f.user && !f.user.blocked) {
            setTarget({ kind: 'phone', phone: ph, name: f.user.name, verify: false, item: r.item, photos: r.photos,
              onDone: (x) => { setTarget(null); setResult(x); setFound(null); setPhone(''); setName(''); setShot(null); } });
          }
        } catch { setMsg(t('err')); } finally { setBusy(false); }
      } else setMsg(t('shotNeedPhone'));
    } catch { setMsg(t('err')); }
    finally { setReading(false); }
  }

  // Boutique du commerçant : création par l'admin ou un recruteur ; modification réservée à l'admin
  function openShop() {
    const who = found?.user ? found.user.name : name.trim();
    if (!who) { setMsg(t('errName')); return; }
    router.push({ pathname: '/boutique', params: { phone: cleanPhone(phone), nm: who } });
  }

  function sendCreds() {
    const body = t('waMsg').replace('{n}', result.name || '').replace('{p}', result.phone || '').replace('{w}', result.pass || '');
    Linking.openURL('https://wa.me/222' + cleanPhone(result.phone) + '?text=' + encodeURIComponent(body)).catch(() => {});
  }

  if (target) {
    return (
      <AdminGate allowRecruiter title={t('title')}>
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
          <View style={[s.topBar, row]}>
            <Text style={[s.b, { flex: 1 }, al]} numberOfLines={1}>{target.name} · {ltr('+222 ' + target.phone)}</Text>
            <Pressable onPress={() => setTarget(null)}><Text style={s.link}>{t('cancel')}</Text></Pressable>
          </View>
          <AdForm adminTarget={target} />
        </View>
      </AdminGate>
    );
  }

  return (
    <AdminGate allowRecruiter title={t('title')}>
      <KeyboardScroll style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 + bottomInset }} keyboardShouldPersistTaps="handled">
        <Text style={[s.muted, al]}>{t('help')}</Text>

        {/* Capture d'écran : comme « جلب البائعين » */}
        <Pressable disabled={reading || busy} onPress={readShot} style={[s.shotBtn, row, (reading || busy) && { opacity: 0.6 }]}>
          {reading ? <ActivityIndicator color="#fff" /> : <Camera size={20} color="#fff" />}
          <Text style={s.onTxt}>{reading ? t('reading') : t('shot')}</Text>
        </Pressable>
        {!shot && !reading && <Text style={[s.muted, al, { fontSize: 13 }]}>{t('shotHelp')}</Text>}
        {!!shot && (
          <View style={s.card}>
            <View style={[row, { alignItems: 'center', gap: 8 }]}>
              <Text style={[s.b, { flex: 1 }, al]}>{t('shotOk')} · {shot.photos.length ? t('shotPh').replace('{n}', shot.photos.length) : t('shotNoPh')}</Text>
              <Pressable hitSlop={8} onPress={() => setShot(null)} accessibilityLabel={t('shotDel')}><X size={18} color={colors.muted} /></Pressable>
            </View>
            {!!shot.item.title && <Text style={[s.b, al]} numberOfLines={2}>{shot.item.title}</Text>}
            {!!shot.photos.length && (
              <View style={[row, { gap: 6, flexWrap: 'wrap' }]}>
                {shot.photos.map((u, i) => <Image key={i} source={{ uri: mediaUrl(u) }} style={s.ph} />)}
              </View>
            )}
          </View>
        )}

        <Text style={[s.label, al]}>{t('phone')}</Text>
        <View style={[row, { gap: 8 }]}>
          <TextInput value={phone} onChangeText={(v) => { setPhone(v.replace(/\D/g, '').slice(0, 8)); setFound(null); setResult(null); }}
            keyboardType="number-pad" maxLength={8} placeholder="XX XX XX XX" placeholderTextColor={colors.muted} style={[s.input, { flex: 1 }]} />
          <Pressable disabled={busy} style={[s.btn, s.on]} onPress={() => find()}><Text style={s.onTxt}>{t('find')}</Text></Pressable>
        </View>

        {!!msg && <Text style={[s.msg, al]}>{msg}</Text>}
        {busy && <ActivityIndicator color={colors.primary} />}

        {result && (
          <View style={s.card}>
            <Text style={[s.b, al]}>{t('done')}</Text>
            {!!result.pass && <Pressable style={[s.btn, s.on, { alignSelf: rtl ? 'flex-end' : 'flex-start' }]} onPress={sendCreds}><Text style={s.onTxt}>{t('sendWa')}</Text></Pressable>}
            <View style={[s.btns, row]}>
              <Pressable style={[s.btn, s.on]} onPress={againSame}><Text style={s.onTxt}>{t('again')}</Text></Pressable>
              <Pressable style={s.btn} onPress={() => { setResult(null); setLast(null); }}><Text style={s.btnTxt}>{t('other')}</Text></Pressable>
            </View>
          </View>
        )}

        {found && (
          found.user ? (
            <View style={s.card}>
              <Text style={[s.b, al]}>{found.user.name}</Text>
              <Text style={[s.muted, al]}>{ltr('+222 ' + found.user.phone)}</Text>
              {found.user.blocked ? <Text style={[s.msg, al]}>{at('blocked')}</Text> : (
                <View style={[s.btns, row]}>
                  {boss && !found.user.verified && <Pressable disabled={busy} style={s.btn} onPress={verifyExisting}><Text style={s.btnTxt}>{t('verifyBtn')}</Text></Pressable>}
                  <Pressable disabled={busy} style={[s.btn, s.on]} onPress={start}><Text style={s.onTxt}>{t('go')}</Text></Pressable>
                  {(!found.user.shop || boss) && <Pressable disabled={busy} style={s.btn} onPress={openShop}><Text style={s.btnTxt}>{found.user.shop ? t('shopEdit') : t('shopNew')}</Text></Pressable>}
                </View>
              )}
              {!!found.user.shop && <Text style={[s.muted, al]}>{t('shopHas').replace('{b}', found.user.shop.name || '')}</Text>}
              {found.user.verified && <Text style={[s.muted, al]}>{t('verified')}</Text>}
            </View>
          ) : (
            <View style={s.card}>
              <Text style={[s.muted, al]}>{t('noAcc')}</Text>
              <Text style={[s.label, al]}>{t('name')}</Text>
              <TextInput value={name} onChangeText={setName} maxLength={30} style={[s.input, al]} />
              {boss && (
                <Pressable style={[s.checkRow, row]} onPress={() => setVerify(!verify)}>
                  {verify ? <SquareCheck size={22} color={colors.primary} strokeWidth={2.2} /> : <Square size={22} color={colors.muted} strokeWidth={2} />}
                  <Text style={[s.b, { flex: 1 }, al]}>{t('verifyNew')}</Text>
                </Pressable>
              )}
              <View style={[s.btns, row]}>
                <Pressable style={[s.btn, s.on]} onPress={start}><Text style={s.onTxt}>{t('go')}</Text></Pressable>
                <Pressable style={s.btn} onPress={openShop}><Text style={s.btnTxt}>{t('shopNew')}</Text></Pressable>
              </View>
            </View>
          )
        )}
      </KeyboardScroll>
    </AdminGate>
  );
}

const s = StyleSheet.create({
  shotBtn: { alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.primary, borderRadius: radius.m, minHeight: 50, paddingHorizontal: 16 },
  ph: { width: 64, height: 64, borderRadius: 8, backgroundColor: '#eee' },
  muted: { color: colors.muted, fontSize: 14 },
  msg: { color: colors.danger, fontWeight: '700', fontSize: 14 },
  label: { fontSize: 14, fontWeight: '700', color: colors.text },
  b: { fontSize: 15, fontWeight: '700', color: colors.text },
  link: { color: colors.primary, fontWeight: '700' },
  topBar: { alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: colors.white, borderBottomWidth: 1, borderColor: colors.border },
  card: { backgroundColor: colors.white, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, padding: 12, gap: 8 },
  btns: { flexWrap: 'wrap', gap: 8, marginTop: 4 },
  btn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  btnTxt: { fontSize: 13, fontWeight: '700', color: colors.text },
  on: { backgroundColor: colors.primary, borderColor: colors.primary },
  onTxt: { color: '#fff', fontSize: 14, fontWeight: '700' },
  checkRow: { alignItems: 'center', gap: 10, borderWidth: 1, borderColor: colors.border, borderRadius: radius.m, backgroundColor: colors.bg, paddingVertical: 12, paddingHorizontal: 14 },
  input: { backgroundColor: colors.white, borderRadius: radius.m, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: colors.text },
});
