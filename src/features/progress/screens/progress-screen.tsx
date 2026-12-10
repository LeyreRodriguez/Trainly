import { PlaceholderScreen } from '@/components/placeholder-screen';
import { useTranslation } from 'react-i18next';

export default function ProgressScreen() {
  const { t } = useTranslation();
  return <PlaceholderScreen title={t('screens.progress')} />;
}
