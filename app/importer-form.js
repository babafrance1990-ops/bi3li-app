// Formulaire de dépôt rempli par l'import (le brouillon vient d'être enregistré par app/importer.js)
import { Stack } from 'expo-router';
import AdForm from '../src/components/AdForm';
import { useLang } from '../src/i18n';

export default function ImporterForm() {
  const { lang } = useLang();
  return (
    <>
      <Stack.Screen options={{ title: lang === 'ar' ? 'مراجعة الإعلان' : 'Vérifier l’annonce' }} />
      <AdForm />
    </>
  );
}
