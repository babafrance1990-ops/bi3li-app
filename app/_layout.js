// Point de départ de l'application : langue, compte, navigation
import { useState } from 'react';
import { I18nManager, NativeModules, Platform, View } from 'react-native';
import * as Updates from 'expo-updates';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LaunchSplash from '../src/components/LaunchSplash';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import BackButton from '../src/components/BackButton';
import HomeButton from '../src/components/HomeButton';
import DialogHost from '../src/components/DialogHost';
import { AuthProvider } from '../src/auth';
import { ReelsWarmup } from '../src/reelsPrefetch';
import TermsGate from '../src/components/TermsGate';
import { LangProvider, useLang } from '../src/i18n';
import { usePushNavigation } from '../src/push';
import { colors } from '../src/theme';

// L'appli gère elle-même la droite et la gauche (rtl de src/i18n). Sur un téléphone réglé en arabe, le système
// retournait aussi tout l'écran (double inversion : accueil à droite, annonces collées à gauche…). On l'interdit,
// et on recharge une seule fois pour que ce soit pris en compte tout de suite.
if (I18nManager.isRTL || I18nManager.getConstants?.().isRTL) {
  I18nManager.allowRTL(false);
  I18nManager.forceRTL(false);
  // une seule fois (mémorisé dans le téléphone) : pas de rechargement en boucle si le système insiste
  if (!__DEV__) AsyncStorage.getItem('bi3li_rtlfix').then((v) => { if (!v) AsyncStorage.setItem('bi3li_rtlfix', '1').then(() => Updates.reloadAsync()).catch(() => {}); }).catch(() => {});
} else {
  I18nManager.allowRTL(false);
}

// Navigation : en arabe, retour à droite (flèche vers la droite), accueil à gauche
// Le retour en glissant est celui du système (depuis le bord gauche) : la page suit le doigt
// et la page précédente apparaît dessous, comme WhatsApp
function Nav() {
  const { rtl } = useLang();
  // Sur un iPhone réglé en arabe, la barre du haut d'iOS inverse toujours gauche et droite (même quand l'appli
  // l'interdit ailleurs) : on échange alors les deux boutons pour qu'ils restent à leur place
  const sysRtl = Platform.OS === 'ios' && /^(ar|he|fa|ur)/.test(String(NativeModules.SettingsManager?.settings?.AppleLanguages?.[0] || ''));
  const headerExtra = rtl
    ? (sysRtl
      ? { headerLeft: () => <BackButton />, headerRight: () => <HomeButton /> }
      : { headerLeft: () => <HomeButton />, headerRight: () => <BackButton /> })
    : (sysRtl
      ? { headerBackVisible: false, headerLeft: () => <HomeButton />, headerRight: () => <BackButton ltr /> }
      : { headerLeft: () => <BackButton />, headerRight: () => <HomeButton /> });
  return (
    <View style={{ flex: 1 }}>
      <Stack screenOptions={{
        headerTitleAlign: 'center', // Android : titre au milieu comme sur iPhone
        headerShown: true,
        headerTransparent: false, // en-tête opaque : le contenu commence sous l'en-tête (pas sous la barre d'état)
        headerStyle: { backgroundColor: colors.white },
        headerTintColor: colors.primaryDark,
        headerBackButtonDisplayMode: 'minimal', // seulement la flèche, sans le nom de l'écran précédent « (tabs) »
        contentStyle: { backgroundColor: colors.bg },
        ...headerExtra,
      }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="commentaires/[id]" options={{ presentation: 'formSheet', sheetAllowedDetents: [0.5], sheetGrabberVisible: true, headerShown: false }} />
        <Stack.Screen name="connexion" options={{ headerShown: false }} />
        <Stack.Screen name="recherche-accueil" options={{ headerShown: false }} />
        <Stack.Screen name="annonce/[id]" options={{ title: '' }} />
        <Stack.Screen name="conversation/[id]" options={{ title: '' }} />
        <Stack.Screen name="mes-annonces" options={{ title: '' }} />
        <Stack.Screen name="mon-espace" options={{ title: '' }} />
        <Stack.Screen name="alertes" options={{ title: '' }} />
        <Stack.Screen name="favoris" options={{ title: '' }} />
        <Stack.Screen name="favoris-compte" options={{ title: '' }} />
        <Stack.Screen name="mes-messages" options={{ title: '' }} />
        <Stack.Screen name="vendeur/[id]" options={{ title: '' }} />
        <Stack.Screen name="profil" options={{ title: '' }} />
        <Stack.Screen name="verifier" options={{ title: '' }} />
        <Stack.Screen name="changer-numero" options={{ title: '' }} />
        <Stack.Screen name="boutique" options={{ title: '' }} />
        <Stack.Screen name="modifier/[id]" options={{ title: '' }} />
        <Stack.Screen name="admin" options={{ title: '' }} />
        <Stack.Screen name="admin/reports" options={{ title: '' }} />
        <Stack.Screen name="admin/users" options={{ title: '' }} />
        <Stack.Screen name="admin/shops" options={{ title: '' }} />
        <Stack.Screen name="admin/recruit" options={{ title: '' }} />
        <Stack.Screen name="admin/marketing" options={{ title: '' }} />
        <Stack.Screen name="admin/publish" options={{ title: '' }} />
        <Stack.Screen name="vus" options={{ title: '' }} />
        <Stack.Screen name="rechercher" options={{ title: '' }} />
        <Stack.Screen name="resultats" options={{ title: rtl ? 'النتائج' : 'Résultats' }} />
        <Stack.Screen name="boutiques" options={{ title: '' }} />
        <Stack.Screen name="about" options={{ title: '' }} />
        <Stack.Screen name="choisir-categorie" options={{ title: '' }} />
        <Stack.Screen name="code-oublie" options={{ title: '' }} />
        <Stack.Screen name="supprimer-compte" options={{ title: '' }} />
        <Stack.Screen name="bloques" options={{ title: '' }} />
      </Stack>
    </View>
  );
}

export default function RootLayout() {
  usePushNavigation(); // toucher une notification ouvre le bon écran
  const [splash, setSplash] = useState(true); // animation du logo à l'ouverture, une fois par lancement
  return (
    <SafeAreaProvider>
      <KeyboardProvider>
      <LangProvider>
        <AuthProvider>
          <StatusBar style="dark" />
          <ReelsWarmup />
          <Nav />
          <DialogHost />
          <TermsGate />
          {splash && <LaunchSplash onDone={() => setSplash(false)} />}
        </AuthProvider>
      </LangProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}
