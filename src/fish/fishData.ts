export type FishPartId =
  'eye_mouth' | 'scales' | 'fins_tail' | 'gills' | 'heart' | 'liver_intestines' | 'swim_bladder';

export type FishOrganId = 'gills' | 'heart' | 'liver_intestines' | 'swim_bladder';

export type FishFlowType = 'respiration' | 'buoyancy' | 'digestion' | 'swimming';

export interface FishVec3 {
  x: number;
  y: number;
  z: number;
}

export interface FishPartInfo {
  id: FishPartId;
  order: number;
  name: string;
  modelRepresentation: string;
  functionDesc: string;
  layer: 'outer' | 'gill_flap' | 'body_flap';
  requiredFlap: 'none' | 'gill' | 'body';
  cameraPos: FishVec3;
  cameraTarget: FishVec3;
}

export interface FishInternalOrganInfo {
  id: FishOrganId;
  name: string;
  colorHex: number;
  hint: string;
  targetPos: FishVec3;
  trayPos: FishVec3;
}

export interface FishCraftStepInfo {
  step: number;
  title: string;
  instruction: string;
  highlightParts: readonly FishPartId[];
}

export interface FishClassroomQuestion {
  id: string;
  question: string;
  targetPartId: FishPartId;
  requiredFlap: 'none' | 'gill' | 'body';
  flowType: FishFlowType;
  answerExplanation: string;
}

export interface FishCameraPreset {
  id: 'front' | 'angle' | 'gills' | 'belly';
  label: string;
  position: FishVec3;
  target: FishVec3;
}

export const FISH_PARTS: readonly FishPartInfo[] = [
  {
    id: 'eye_mouth',
    order: 1,
    name: 'Mắt và miệng',
    modelRepresentation: 'Gắn ở phần đầu',
    functionDesc: 'Mắt giúp cá nhìn. Miệng tiếp nhận thức ăn và cho nước đi vào để chảy qua mang.',
    layer: 'outer',
    requiredFlap: 'none',
    cameraPos: { x: -5.8, y: 5.0, z: 9.8 },
    cameraTarget: { x: -5.8, y: 4.7, z: 0.1 },
  },
  {
    id: 'scales',
    order: 2,
    name: 'Vảy',
    modelRepresentation: 'Các miếng nỉ xanh xếp chồng trên nắp thân',
    functionDesc: 'Bảo vệ cơ thể cá.',
    layer: 'outer',
    requiredFlap: 'none',
    cameraPos: { x: 0.2, y: 5.5, z: 12.6 },
    cameraTarget: { x: 0.2, y: 5.1, z: 0.2 },
  },
  {
    id: 'fins_tail',
    order: 3,
    name: 'Vây và đuôi',
    modelRepresentation: 'Cắt bằng nỉ xanh, gắn quanh thân và ở cuối đuôi',
    functionDesc:
      'Các vây giúp cá giữ thăng bằng và đổi hướng. Đuôi và vây đuôi tạo lực đẩy khi bơi.',
    layer: 'outer',
    requiredFlap: 'none',
    cameraPos: { x: 2.2, y: 4.8, z: 15.2 },
    cameraTarget: { x: 2.0, y: 4.5, z: 0.1 },
  },
  {
    id: 'gills',
    order: 4,
    name: 'Mang',
    modelRepresentation: 'Các dải đỏ xếp sát nhau dưới nắp mang, ngay sau mắt',
    functionDesc: 'Lấy ôxy hòa tan trong nước để cá hô hấp.',
    layer: 'gill_flap',
    requiredFlap: 'gill',
    cameraPos: { x: -3.2, y: 4.6, z: 8.8 },
    cameraTarget: { x: -3.55, y: 4.45, z: 0.2 },
  },
  {
    id: 'heart',
    order: 5,
    name: 'Tim',
    modelRepresentation: 'Mảnh đỏ nhỏ nằm phía dưới mang',
    functionDesc: 'Bơm máu đi khắp cơ thể.',
    layer: 'body_flap',
    requiredFlap: 'body',
    cameraPos: { x: -2.8, y: 3.6, z: 8.2 },
    cameraTarget: { x: -3.3, y: 3.15, z: 0.2 },
  },
  {
    id: 'liver_intestines',
    order: 6,
    name: 'Gan và ruột',
    modelRepresentation: 'Gan màu nâu, ruột là dải màu cam uốn khúc trong khoang bụng',
    functionDesc:
      'Gan tạo dịch mật hỗ trợ tiêu hóa. Ruột tiêu hóa thức ăn và hấp thụ chất dinh dưỡng.',
    layer: 'body_flap',
    requiredFlap: 'body',
    cameraPos: { x: 0.4, y: 3.9, z: 10.6 },
    cameraTarget: { x: 0.5, y: 3.55, z: 0.2 },
  },
  {
    id: 'swim_bladder',
    order: 7,
    name: 'Bóng hơi',
    modelRepresentation: 'Túi dài màu kem nằm gần lưng, phía trên ruột',
    functionDesc: 'Giúp cá điều chỉnh độ nổi và duy trì độ sâu trong nước.',
    layer: 'body_flap',
    requiredFlap: 'body',
    cameraPos: { x: 0.2, y: 5.4, z: 10.6 },
    cameraTarget: { x: 0.2, y: 5.1, z: 0.2 },
  },
] as const;

export const FISH_INTERNAL_ORGANS: readonly FishInternalOrganInfo[] = [
  {
    id: 'gills',
    name: 'Mang',
    colorHex: 0xd9262e,
    hint: 'Các dải màu đỏ xếp sát nhau ngay sau phần đầu, dưới nắp mang.',
    targetPos: { x: -3.45, y: 4.75, z: 0.2 },
    trayPos: { x: -10.5, y: 7.45, z: 0.25 },
  },
  {
    id: 'heart',
    name: 'Tim',
    colorHex: 0xdf2834,
    hint: 'Mảnh trái tim đỏ nhỏ nằm ngay phía dưới các lá mang.',
    targetPos: { x: -3.32, y: 3.08, z: 0.2 },
    trayPos: { x: -10.5, y: 4.15, z: 0.25 },
  },
  {
    id: 'liver_intestines',
    name: 'Gan và ruột',
    colorHex: 0x9c4c1b,
    hint: 'Gan màu nâu và dải ruột cam uốn khúc chiếm phần dưới khoang bụng.',
    targetPos: { x: 0.55, y: 3.45, z: 0.2 },
    trayPos: { x: 11.3, y: 4.15, z: 0.25 },
  },
  {
    id: 'swim_bladder',
    name: 'Bóng hơi',
    colorHex: 0xf4ead2,
    hint: 'Túi dài màu kem nằm sát phía trên gần lưng, bên trên ruột.',
    targetPos: { x: 0.35, y: 5.18, z: 0.2 },
    trayPos: { x: 11.4, y: 7.45, z: 0.25 },
  },
] as const;

export const FISH_CRAFT_STEPS: readonly FishCraftStepInfo[] = [
  {
    step: 1,
    title: '1. Tạo nền',
    instruction: 'Cắt hình cá nhìn nghiêng bằng bìa cứng, rồi gắn mắt, miệng, vây và đuôi.',
    highlightParts: ['eye_mouth', 'fins_tail'],
  },
  {
    step: 2,
    title: '2. Làm các mảnh ghép',
    instruction:
      'Cắt cơ quan bằng vải nỉ theo bảng trên. Gắn miếng dán gai ở mặt sau để học sinh có thể tháo ra, lắp lại.',
    highlightParts: ['gills', 'heart', 'liver_intestines', 'swim_bladder'],
  },
  {
    step: 3,
    title: '3. Làm hai nắp lật',
    instruction:
      'Với nắp thân phủ vảy, chỉ dán mép trên dọc theo lưng để có thể nhấc lên. Với nắp mang, chỉ dán mép trước, gần mắt, để học sinh có thể lật mép sau và nhìn thấy mang.',
    highlightParts: ['scales', 'gills'],
  },
] as const;

export const FISH_CLASSROOM_QUESTIONS: readonly FishClassroomQuestion[] = [
  {
    id: 'q-gills',
    question: 'Nước đi vào miệng cá. Bộ phận nào giúp cá lấy ôxy từ nước?',
    targetPartId: 'gills',
    requiredFlap: 'gill',
    flowType: 'respiration',
    answerExplanation:
      'Chính xác! Khi lật nắp mang (hoặc mở khoang thân), ta thấy các dải mang màu đỏ giúp cá lấy ôxy hòa tan trong nước để hô hấp.',
  },
  {
    id: 'q-heart',
    question: 'Bộ phận nhỏ màu đỏ nằm ngay dưới mang giúp bơm máu đi khắp cơ thể cá là gì?',
    targetPartId: 'heart',
    requiredFlap: 'body',
    flowType: 'respiration',
    answerExplanation:
      'Đúng rồi! Mảnh tim màu đỏ nằm phía dưới mang đảm nhiệm vai trò bơm máu đi khắp cơ thể cá.',
  },
  {
    id: 'q-swim-bladder',
    question:
      'Túi dài màu kem nằm gần lưng giúp cá nổi lên hoặc chìm xuống ở độ sâu mong muốn là gì?',
    targetPartId: 'swim_bladder',
    requiredFlap: 'body',
    flowType: 'buoyancy',
    answerExplanation:
      'Tuyệt vời! Bóng hơi nằm gần lưng phía trên ruột giúp cá điều chỉnh độ nổi và duy trì độ sâu trong nước.',
  },
  {
    id: 'q-liver-intestines',
    question:
      'Cặp cơ quan nào trong khoang bụng tạo dịch mật, tiêu hóa thức ăn và hấp thụ chất dinh dưỡng?',
    targetPartId: 'liver_intestines',
    requiredFlap: 'body',
    flowType: 'digestion',
    answerExplanation:
      'Chính xác! Gan màu nâu tạo dịch mật hỗ trợ tiêu hóa, còn dải ruột cam uốn khúc tiêu hóa thức ăn và hấp thụ chất dinh dưỡng.',
  },
  {
    id: 'q-fins-tail',
    question:
      'Bộ phận nào ở ngoài cơ thể giúp cá giữ thăng bằng, đổi hướng và tạo lực đẩy khi bơi?',
    targetPartId: 'fins_tail',
    requiredFlap: 'none',
    flowType: 'swimming',
    answerExplanation:
      'Đúng rồi! Các vây quanh thân giúp giữ thăng bằng và đổi hướng, còn đuôi và vây đuôi tạo lực đẩy khi cá bơi.',
  },
  {
    id: 'q-scales',
    question: 'Lớp các miếng nỉ xanh xếp chồng trên nắp thân có vai trò gì cho cá?',
    targetPartId: 'scales',
    requiredFlap: 'none',
    flowType: 'swimming',
    answerExplanation: 'Chính xác! Lớp vảy xếp chồng trên nắp thân giúp bảo vệ cơ thể cá.',
  },
] as const;

export const FISH_CAMERA_PRESETS: readonly FishCameraPreset[] = [
  {
    id: 'front',
    label: 'Chính diện',
    position: { x: 0.0, y: 5.6, z: 22.8 },
    target: { x: 0.0, y: 4.85, z: 0.0 },
  },
  {
    id: 'angle',
    label: 'Góc 3/4',
    position: { x: 9.8, y: 6.4, z: 19.8 },
    target: { x: 0.0, y: 4.8, z: 0.0 },
  },
  {
    id: 'gills',
    label: 'Soi mang & tim',
    position: { x: -3.2, y: 4.5, z: 10.6 },
    target: { x: -3.6, y: 4.1, z: 0.1 },
  },
  {
    id: 'belly',
    label: 'Soi khoang bụng',
    position: { x: 0.6, y: 4.5, z: 11.8 },
    target: { x: 0.3, y: 4.2, z: 0.1 },
  },
] as const;

export function getFishPartById(id: FishPartId): FishPartInfo {
  const found = FISH_PARTS.find((p) => p.id === id);
  if (!found) {
    throw new Error(`Không tìm thấy bộ phận cá: ${id}`);
  }
  return found;
}

export function getFishOrganById(id: FishOrganId): FishInternalOrganInfo {
  const found = FISH_INTERNAL_ORGANS.find((o) => o.id === id);
  if (!found) {
    throw new Error(`Không tìm thấy mảnh ghép cơ quan cá: ${id}`);
  }
  return found;
}
