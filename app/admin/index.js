import MusicIcon from 'lucide-react-native/icons/music';
// Administration : tableau de bord et accès aux pages (signalements, utilisateurs, boutiques)
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { api } from '../../src/api';
import { adminT } from '../../src/adminShared';
import AdminGate from '../../src/components/AdminGate';
import { useAuth } from '../../src/auth';
import { useLang } from '../../src/i18n';
import { colors, radius } from '../../src/theme';
import ChartColumn from 'lucide-react-native/icons/chart-column';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import FilePenLine from 'lucide-react-native/icons/file-pen-line';
import Flag from 'lucide-react-native/icons/flag';
import Handshake from 'lucide-react-native/icons/handshake';
import Megaphone from 'lucide-react-native/icons/megaphone';
import Store from 'lucide-react-native/icons/store';
import Users from 'lucide-react-native/icons/users';
import { Ic, IconText } from '../../src/components/Icon';

export default function Admin() {
  const bottomInset = useSafeAreaInsets().bottom; // fin de liste au-dessus des boutons du téléphone
  const { user } = useAuth();
  const { lang, rtl } = useLang();
  const t = adminT(lang);
  const al = rtl ? { textAlign: 'right' } : null;
  const row = { flexDirection: rtl ? 'row-reverse' : 'row' };
  const [data, setData] = useState(null);
  const [err, setErr] = useState(false);

  // Rechargé à chaque retour sur la page (les chiffres restent à jour)
  useFocusEffect(useCallback(() => {
    if (!user?.admin) return;
    let on = true;
    api.adminOverview().then((o) => { if (on) { setData(o); setErr(false); } }).catch(() => { if (on) setErr(true); });
    return () => { on = false; };
  }, [user?.admin]));

  const nRep = data?.reports?.length || 0;

  const nav = [
    { label: t('reportsBtn') + (nRep ? ' (' + nRep + ')' : ''), path: '/admin/reports', icon: Flag },
    { label: t('statsBtn'), path: '/admin/stats', icon: ChartColumn },
    { label: t('usersBtn'), path: '/admin/users', icon: Users },
    { label: t('shopsBtn'), path: '/admin/shops', icon: Store },
    { label: t('recruitBtn'), path: '/admin/recruit', icon: Handshake },
    { label: t('publishBtn'), path: '/admin/publish', icon: FilePenLine },
    { label: 'Marketing (agent IA)', path: '/admin/marketing', icon: Megaphone },
    { label: 'Musique (bibliothèque)', path: '/admin/musique', icon: MusicIcon },
  ];

  return (
    <AdminGate>
      <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 + bottomInset }}>
        {err && <Text style={[s.msg, al]}>{t('err')}</Text>}

        {nav.map((b) => (
          <Pressable key={b.path} style={[s.navBtn, row]} onPress={() => router.push(b.path)}>
            <IconText icon={b.icon} rtl={rtl} size={21} gap={12} style={s.navTxt} text={b.label} />
            <Ic as={rtl ? ChevronLeft : ChevronRight} size={20} color={colors.muted} />
          </Pressable>
        ))}
      </ScrollView>
    </AdminGate>
  );
}

const s = StyleSheet.create({
  msg: { color: colors.danger, fontWeight: '700', fontSize: 14 },
  navBtn: { alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.white, borderRadius: radius.l, borderWidth: 1, borderColor: colors.border, paddingVertical: 18, paddingHorizontal: 18 },
  navTxt: { fontSize: 17, fontWeight: '700', color: colors.text },
  navArrow: { fontSize: 24, color: colors.muted },
});
