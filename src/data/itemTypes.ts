import type { ItemTypeId } from '@/types/game';

export interface ItemTypeMeta {
  id: ItemTypeId;
  nameKo: string;
  base: string;
  light: string;
  dark: string;
  aspect: number;
  scale: number;
}

export const ITEM_TYPE_ORDER: ItemTypeId[] = [
  'sock', 'key', 'glasses', 'wallet', 'mug', 'perfume',
  'comb', 'book', 'plant', 'remote', 'lipstick', 'accessory',
];

export const ITEM_TYPES: Record<ItemTypeId, ItemTypeMeta> = {
  sock: { id: 'sock', nameKo: '양말', base: '#D96848', light: '#F4B39C', dark: '#94452F', aspect: 1.48, scale: 1.03 },
  key: { id: 'key', nameKo: '열쇠', base: '#D7A646', light: '#F6D78D', dark: '#8F6929', aspect: 1.5, scale: 1 },
  glasses: { id: 'glasses', nameKo: '안경', base: '#3F7376', light: '#A8D1D1', dark: '#24494B', aspect: 1.9, scale: 1.08 },
  wallet: { id: 'wallet', nameKo: '지갑', base: '#8C5B3A', light: '#C79873', dark: '#56371F', aspect: 1.42, scale: 1.04 },
  mug: { id: 'mug', nameKo: '머그컵', base: '#C65D3D', light: '#F2A080', dark: '#843821', aspect: 1.08, scale: 1.04 },
  perfume: { id: 'perfume', nameKo: '향수', base: '#D88D9E', light: '#F5C3CE', dark: '#9F5868', aspect: 1.58, scale: 1.03 },
  comb: { id: 'comb', nameKo: '빗', base: '#7B8A58', light: '#BBC99B', dark: '#4E5A36', aspect: 2, scale: 1.08 },
  book: { id: 'book', nameKo: '책', base: '#D3A03C', light: '#F0CB73', dark: '#8E671E', aspect: 0.72, scale: 1.04 },
  plant: { id: 'plant', nameKo: '화분', base: '#678957', light: '#A9C89A', dark: '#415837', aspect: 1, scale: 1.08 },
  remote: { id: 'remote', nameKo: '리모컨', base: '#57534D', light: '#96918A', dark: '#2F2D2A', aspect: 0.42, scale: 1.06 },
  lipstick: { id: 'lipstick', nameKo: '립스틱', base: '#BD405B', light: '#EA91A2', dark: '#7C2639', aspect: 2.3, scale: 1.05 },
  accessory: { id: 'accessory', nameKo: '액세서리', base: '#C79A3A', light: '#EDD18D', dark: '#85631F', aspect: 1, scale: 1.04 },
};
