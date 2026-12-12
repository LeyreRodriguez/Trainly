import { Icons } from '@/components/ui/icon';
import { IconBadge } from '@/components/ui/icon-badge';
import { Radius } from '@/constants/theme';

type ExerciseThumbnailProps = { size?: number };

/** Photo slot for an exercise or routine. Shows an icon until real photos exist. */
export function ExerciseThumbnail({ size = 64 }: ExerciseThumbnailProps) {
  return <IconBadge name={Icons.dumbbell} size={size} radius={Radius.medium} />;
}
