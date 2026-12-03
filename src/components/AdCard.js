// Carte d'annonce (2 par ligne sur l'accueil)
import { setAdList } from '../adNav';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { adCache, mediaUrl, priceText } from '../api';
import { videoPoster } from '../videoPoster';
import { useVoiceUri } from '../voiceHooks';
import VoicePlayer from './VoicePlayer';
import { useLang } from '../i18n';
import { cityName } from '../places';
import FavButton from './FavButton';
import { colors, radius } from '../theme';
import { adCardTitle, adCondLabel, adFacts, adSubInfo } from '../adInfo';
import { Camera, Clapperboard, MapPin, Mic, Play } from 'lucide-react-native';
import { Ic, IconText } from './Icon';

// Type du message vocal (ex. audio/webm) : affiché si le téléphone ne le lit pas
const voiceMime = (d) => (/^data:([^;,]*)/.exec(d || '') || [])[1] || '';

export default function AdCard({ ad, preview, list }) {
  const { lang, rtl, t } = useLang();
  const photo = mediaUrl(ad.photos?.[0]);
  // Sans photo : la vidéo (image prise dans la vidéo) ou le message vocal remplacent la photo
  const videoUrl = !photo && ad.video ? mediaUrl(ad.video) : null;
  const voiceOnly = !photo && !ad.video && !!ad.voice;
  const voiceUri = useVoiceUri(ad.id, ad.voice);
  const [poster, setPoster] = useState(null);
  useEffect(() => {
    if (!videoUrl) return undefined;
    let on = true;
    videoPoster(videoUrl).then((u) => { if (on) setPoster(u); });
    return () => { on = false; };
  }, [videoUrl]);
  const place = [ad.hood, cityName(ad.city, lang)].filter(Boolean).join(' · ');
  // Sous-catégorie toujours présente ; titre seulement s'il est saisi ; deux faits clés ; état sur la photo
  const sub = adSubInfo(ad, lang, t);
  const facts = adFacts(ad, lang).join(' · ');
  const cond = adCondLabel(ad, lang);
  const cardTitle = adCardTitle(ad);

  function open() {
    if (preview) return; // aperçu dans le formulaire de dépôt
    adCache.set(ad.id, ad);
    setAdList(list || [ad]); // pour glisser vers l'annonce suivante / précédente sur la fiche
    router.push('/annonce/' + ad.id);
  }

  return (
    <Pressable onPress={open} style={({ pressed }) => [s.card, pressed && { opacity: 0.8 }]}>
      <View style={s.photoBox}>
        {photo && <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />}
        {!photo && videoUrl && (poster
          ? <Image source={poster} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
          : <View style={[StyleSheet.absoluteFill, s.plain]}><Ic as={Clapperboard} size={40} color={colors.muted} sw={1.5} /></View>)}
        {!photo && voiceOnly && <View style={[StyleSheet.absoluteFill, s.plain]}><Ic as={Mic} size={40} color={colors.muted} sw={1.5} /></View>}
        {!photo && !videoUrl && !voiceOnly && <View style={[StyleSheet.absoluteFill, s.plain]}><Ic as={Camera} size={40} color={colors.muted} sw={1.5} /></View>}
        {!!videoUrl && !!poster && <View style={s.playWrap} pointerEvents="none"><View style={s.play}><Ic as={Play} size={20} color="#fff" fill="#fff" /></View></View>}
        {ad.status === 'sold' && <Text style={s.sold}>{t('sold')}</Text>}
        {ad.status !== 'sold' && !!cond && <Text style={s.cond}>{cond}</Text>}
        {ad.photos?.length > 1 && <View style={[s.count, s.pill, !!ad.voice && { bottom: 44 }]}><Ic as={Camera} size={12} color="#fff" sw={2} /><Text style={s.pillTxt}>{ad.photos.length}</Text></View>}
        {/* Vidéo : pastille comme sur le site */}
        {!!photo && !!ad.video && <View style={[s.flags, !!ad.voice && { bottom: 44 }]}><View style={[s.flag, s.pill]}><Ic as={Clapperboard} size={12} color="#fff" sw={2} /></View></View>}
        {/* Message vocal : lecteur en bas de la photo (pause, 10 s, barre) */}
        {!!ad.voice && (
          <View style={s.voiceBar}>
            <VoicePlayer uri={voiceUri} dark compact mime={voiceMime(ad.voice)} />
          </View>
        )}
        {!preview && <FavButton adId={ad.id} size={18} style={s.fav} />}
      </View>
      <View style={s.body}>
        {/* La catégorie n'est pas répétée si le titre la contient déjà */}
        {!!sub && !(cardTitle || '').includes(sub.split(' · ')[0]) && <Text style={[s.sub, rtl && s.rtl]} numberOfLines={1}>{sub}</Text>}
        {!!cardTitle && <Text style={[s.title, rtl && s.rtl]} numberOfLines={1}>{cardTitle}</Text>}
        <Text style={[s.price, rtl && s.rtl]} numberOfLines={1}>{priceText(ad, lang)}</Text>
        {!!facts && <Text style={[s.facts, rtl && s.rtl]} numberOfLines={1}>{facts}</Text>}
        {!!place && <IconText icon={MapPin} size={12} iconColor={colors.muted} text={place} style={s.place} rtl={rtl} gap={3} numberOfLines={1} />}
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { flex: 1, margin: 5, backgroundColor: colors.white, borderRadius: radius.m, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  photoBox: { aspectRatio: 1, backgroundColor: '#EEF5F0', overflow: 'hidden' },
  plain: { alignItems: 'center', justifyContent: 'center' },
  bigIcon: { fontSize: 44, opacity: 0.55 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingVertical: 3 },
  pillTxt: { color: '#fff', fontSize: 11, fontWeight: '600' },
  voiceBar: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)' },
  fav: { position: 'absolute', top: 6, right: 6 },
  playWrap: { position: 'absolute', top: '50%', left: '50%', width: 52, height: 52, marginLeft: -26, marginTop: -26 },
  play: { width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  playTxt: { color: '#fff', fontSize: 20, marginLeft: 3 },
  sold: { position: 'absolute', top: 8, left: 8, backgroundColor: colors.danger, color: '#fff', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, fontWeight: '700', fontSize: 12 },
  flags: { position: 'absolute', bottom: 6, left: 6, flexDirection: 'row', gap: 4 },
  flag: { backgroundColor: 'rgba(0,0,0,0.55)', color: '#fff', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, fontSize: 11, overflow: 'hidden' },
  count: { position: 'absolute', bottom: 6, right: 6, backgroundColor: 'rgba(0,0,0,0.55)', color: '#fff', paddingHorizontal: 6, borderRadius: 6, fontSize: 11 },
  body: { padding: 8, gap: 3 },
  sub: { fontSize: 12, color: colors.primary, fontWeight: '700' },
  title: { fontSize: 14, color: colors.text, fontWeight: '600' },
  facts: { fontSize: 12, color: colors.muted },
  cond: { position: 'absolute', top: 8, left: 8, backgroundColor: 'rgba(0,0,0,0.55)', color: '#fff', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, fontSize: 11, overflow: 'hidden', fontWeight: '700' },
  price: { fontSize: 14, color: colors.primaryDark, fontWeight: '800' },
  place: { fontSize: 12, color: colors.muted },
  rtl: { textAlign: 'right', writingDirection: 'rtl' },
});
