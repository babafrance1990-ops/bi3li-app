// Carte d'annonce (2 par ligne sur l'accueil)
import { setAdList } from '../adNav';
import { memo, useEffect, useState } from 'react';
import { ScrollView } from 'react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { adCache, mediaUrl, priceText } from '../api';
import { videoPoster } from '../videoPoster';
import { useVoiceUri } from '../voiceHooks';
import VoicePlayer from './VoicePlayer';
import { useLang } from '../i18n';
import { cityName, HOOD_AR } from '../places';
import FavButton from './FavButton';
import { colors, radius } from '../theme';
import { adCardTitle, adCondLabel, adSubInfo } from '../adInfo';
import { catById } from '../categories';
import { Camera, Clapperboard, MapPin, Mic, Play } from 'lucide-react-native';
import { Ic, IconText } from './Icon';

// Type du message vocal (ex. audio/webm) : affiché si le téléphone ne le lit pas
const voiceMime = (d) => (/^data:([^;,]*)/.exec(d || '') || [])[1] || '';

// swipe : sur l'accueil, on peut faire défiler les photos dans la carte sans l'ouvrir
function AdCard({ ad, preview, list, swipe, compact }) {
  const { lang, rtl, t } = useLang();
  const photo = mediaUrl(ad.thumbs?.[0] || ad.photos?.[0]); // miniature (liste) si elle existe, sinon la photo
  // Sans photo : la vidéo (image prise dans la vidéo) ou le message vocal remplacent la photo
  const videoUrl = !photo && ad.video ? mediaUrl(ad.video) : null;
  const voiceOnly = !photo && !ad.video && !!ad.voice;
  const voiceUri = useVoiceUri(ad.id, ad.voice);
  const [poster, setPoster] = useState(null);
  const pics = swipe && !preview ? (ad.photos || []).slice(0, 8) : [];
  const multi = pics.length > 1;
  const [boxW, setBoxW] = useState(0);
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (!videoUrl) return undefined;
    let on = true;
    videoPoster(videoUrl).then((u) => { if (on) setPoster(u); });
    return () => { on = false; };
  }, [videoUrl]);
  // Carte comme Leboncoin : titre en grand (sinon début de la description), prix, catégorie, ville · moughataa
  const place = [cityName(ad.city, lang), ad.hood ? (lang === 'ar' ? HOOD_AR[ad.hood] || ad.hood : ad.hood) : ''].filter(Boolean).join(' · ');
  const catName = (catById(ad.cat) || {})[lang] || '';
  const sub = adSubInfo(ad, lang, t) || catName;
  const cond = adCondLabel(ad, lang);
  // « Nouveau » pendant 48 h après la publication (comme sur le site) ; jamais sur une annonce vendue
  const isNew = ad.status !== 'sold' && !!ad.t && Date.now() - ad.t < 48 * 3600 * 1000;
  const cardTitle = adCardTitle(ad) || sub;
  const catLine = cardTitle === sub ? (sub === catName ? '' : catName) : sub;

  function open() {
    if (preview) return; // aperçu dans le formulaire de dépôt
    adCache.set(ad.id, ad);
    setAdList(list || [ad]); // pour glisser vers l'annonce suivante / précédente sur la fiche
    router.push('/annonce/' + ad.id);
  }

  return (
    <Pressable onPress={open} style={({ pressed }) => [s.card, pressed && { opacity: 0.8 }]}>
      <View style={[s.photoBox, compact && { aspectRatio: 4 / 3 }]}>
        {photo && !multi && <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />}
        {multi && (
          // Photos qui défilent dans la carte ; seules la photo affichée et ses voisines se chargent (économie de données)
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={StyleSheet.absoluteFill}
            onLayout={(e) => setBoxW(e.nativeEvent.layout.width)} scrollEventThrottle={32}
            onScroll={(e) => { if (boxW) { const i = Math.round(e.nativeEvent.contentOffset.x / boxW); if (i !== idx) setIdx(i); } }}>
            {pics.map((u, i) => (
              <Pressable key={i} onPress={open} style={{ width: boxW || 1, height: '100%' }}>
                {Math.abs(i - idx) <= 1 && <Image source={mediaUrl(ad.thumbs?.[i] || u)} style={StyleSheet.absoluteFill} contentFit="cover" transition={120} />}
              </Pressable>
            ))}
          </ScrollView>
        )}
        {!photo && videoUrl && (poster
          ? <Image source={poster} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
          : <View style={[StyleSheet.absoluteFill, s.plain]}><Ic as={Clapperboard} size={40} color={colors.muted} sw={1.5} /></View>)}
        {!photo && voiceOnly && <View style={[StyleSheet.absoluteFill, s.plain]}><Ic as={Mic} size={40} color={colors.muted} sw={1.5} /></View>}
        {!photo && !videoUrl && !voiceOnly && <View style={[StyleSheet.absoluteFill, s.plain]}><Ic as={Camera} size={40} color={colors.muted} sw={1.5} /></View>}
        {!!videoUrl && !!poster && <View style={s.playWrap} pointerEvents="none"><View style={s.play}><Ic as={Play} size={20} color="#fff" fill="#fff" /></View></View>}
        {ad.status === 'sold' && <Text style={s.sold}>{t('sold')}</Text>}
        {isNew && <Text style={s.newTag}>{t('newB')}</Text>}
        {ad.status !== 'sold' && !!cond && <Text style={[s.cond, isNew && { top: 34 }]}>{cond}</Text>}
        {ad.photos?.length > 1 && <View pointerEvents="none" style={[s.count, s.pill, !!ad.voice && { bottom: 44 }]}><Ic as={Camera} size={12} color="#fff" sw={2} /><Text style={s.pillTxt}>{multi ? (idx + 1) + '/' + ad.photos.length : ad.photos.length}</Text></View>}
        {multi && (
          <View pointerEvents="none" style={[s.dots, !!ad.voice && { bottom: 50 }]}>
            {pics.map((_, i) => <View key={i} style={[s.dot, i === idx && s.dotOn]} />)}
          </View>
        )}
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
        {!!cardTitle && <Text style={[s.title, rtl && s.rtl]} numberOfLines={2}>{cardTitle}</Text>}
        <Text style={[s.price, rtl && s.rtl]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{priceText(ad, lang)}</Text>
        {!!catLine && <Text style={[s.sub, rtl && s.rtl]} numberOfLines={1}>{catLine}</Text>}
        {!!place && <Text style={[s.place, rtl && s.rtl]} numberOfLines={1}>{place}</Text>}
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
  newTag: { position: 'absolute', top: 8, left: 8, backgroundColor: '#F2B705', color: '#2A1E00', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, fontWeight: '800', fontSize: 11, overflow: 'hidden' },
  sold: { position: 'absolute', top: 8, left: 8, backgroundColor: colors.danger, color: '#fff', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, fontWeight: '700', fontSize: 12 },
  flags: { position: 'absolute', bottom: 6, left: 6, flexDirection: 'row', gap: 4 },
  flag: { backgroundColor: 'rgba(0,0,0,0.55)', color: '#fff', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, fontSize: 11, overflow: 'hidden' },
  count: { position: 'absolute', bottom: 6, right: 6, backgroundColor: 'rgba(0,0,0,0.55)', color: '#fff', paddingHorizontal: 6, borderRadius: 6, fontSize: 11 },
  dots: { position: 'absolute', bottom: 10, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 4 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.55)' },
  dotOn: { backgroundColor: '#fff', width: 8, height: 8, borderRadius: 4, marginTop: -1 },
  body: { padding: 8, gap: 4 },
  sub: { fontSize: 13, color: colors.text },
  title: { fontSize: 15, lineHeight: 20, color: colors.text, fontWeight: '800' },
  facts: { fontSize: 12, color: colors.muted },
  cond: { position: 'absolute', top: 8, left: 8, backgroundColor: 'rgba(0,0,0,0.55)', color: '#fff', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, fontSize: 11, overflow: 'hidden', fontWeight: '700' },
  price: { fontSize: 13, color: colors.primary, fontWeight: '700' },
  place: { fontSize: 13, color: colors.muted },
  rtl: { textAlign: 'right', writingDirection: 'rtl' },
});

// Une carte ne se redessine que si son annonce ou ses options changent (défilement plus fluide)
export default memo(AdCard);
