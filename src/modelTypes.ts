export type UnifiedModelId =
  | 'home'
  | 'gallery'
  | 'vietnam-map'
  | 'hai-ba-trung'
  | 'bach-dang'
  | 'dog'
  | 'pigeon'
  | 'fish'
  | 'body'
  | 'digestive'
  | 'food-chain';

export interface ModelSwitcherItem {
  id: UnifiedModelId;
  label: string;
}

export const MODEL_SWITCHER_ITEMS: readonly ModelSwitcherItem[] = [
  { id: 'home', label: 'Trang chủ' },
  { id: 'gallery', label: 'Trưng bày' },
  { id: 'vietnam-map', label: 'Bản đồ VN' },
  { id: 'hai-ba-trung', label: 'Hai Bà Trưng' },
  { id: 'bach-dang', label: 'Bạch Đằng' },
  { id: 'dog', label: 'Cơ thể chó' },
  { id: 'pigeon', label: 'Chim bồ câu' },
  { id: 'fish', label: 'Cơ thể cá' },
  { id: 'body', label: 'Cơ thể người' },
  { id: 'digestive', label: 'Hệ tiêu hóa' },
  { id: 'food-chain', label: 'Chuỗi thức ăn' },
] as const;
