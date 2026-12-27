import { useColorScheme } from 'react-native';

import type { Part } from './workout';

const light = {
  background: '#EEF0F2',
  surface: '#FFFFFF',
  text: '#15181C',
  muted: '#5C6570',
  line: '#D9DDE2',
  accent: '#1B4FC4',
  onAccent: '#FFFFFF',
  danger: '#B3261E',
};
const dark: typeof light = {
  background: '#101316',
  surface: '#1C2126',
  text: '#F1F3F5',
  muted: '#A0A9B3',
  line: '#323940',
  accent: '#8AB0FF',
  onAccent: '#0B1A3D',
  danger: '#FF9A91',
};

export type Theme = typeof light;
export const useTheme = (): Theme => (useColorScheme() === 'dark' ? dark : light);

/** バーベルのプレートの色分けにならった部位の色 */
export const partColor: Record<Part, string> = {
  胸: '#D8392F',
  背中: '#2F6BE0',
  脚: '#E0A400',
  肩: '#2E9E5B',
  腕: '#8C5BD6',
  腹: '#7D8791',
};
