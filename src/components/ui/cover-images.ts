import type { ImageSource } from 'expo-image';

import type { RoutineCover } from '@/domain/routine-cover';

// Photos from Unsplash (https://unsplash.com), used under the Unsplash License:
// free to use, no attribution required. Keep them around 640 px wide to keep the app light.
export const routineCoverImages: Record<RoutineCover, ImageSource> = {
  chest: require('@/assets/images/covers/chest.jpg'),
  back: require('@/assets/images/covers/back.jpg'),
  legs: require('@/assets/images/covers/legs.jpg'),
  fullBody: require('@/assets/images/covers/full-body.jpg'),
};

export const homeHeroImage: ImageSource = require('@/assets/images/covers/home-hero.jpg');
