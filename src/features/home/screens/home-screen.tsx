import { PlaceholderScreen } from '@/components/placeholder-screen';
import { useTranslation } from 'react-i18next';

export default function HomeScreen() {
  const { t } = useTranslation();
  return <PlaceholderScreen title={t('screens.home')} />;
}
