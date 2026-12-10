import { PlaceholderScreen } from '@/components/placeholder-screen';
import { useTranslation } from 'react-i18next';

export default function PlanningScreen() {
  const { t } = useTranslation();
  return <PlaceholderScreen title={t('screens.planning')} />;
}
