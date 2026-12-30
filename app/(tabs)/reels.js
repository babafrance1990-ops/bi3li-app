// Onglet Reels : le même écran que sur une page vendeur (src/components/ReelsScreen.js)
// Le paramètre « start » vient de la bande de l'accueil : position du reel tapé dans la liste
import { useLocalSearchParams } from 'expo-router';
import ReelsScreen from '../../src/components/ReelsScreen';

export default function ReelsTab() {
  const { start } = useLocalSearchParams();
  return <ReelsScreen startAt={Math.max(0, Number(start) || 0)} />;
}
