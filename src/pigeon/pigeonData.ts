export type PigeonOuterPartId = 'head_beak' | 'neck' | 'body' | 'wing' | 'legs' | 'tail';

export type PigeonOrganId = 'crop' | 'heart' | 'lungs' | 'liver' | 'gizzard' | 'intestines';

export type PigeonPartId = PigeonOuterPartId | PigeonOrganId;

export type PigeonFlowType = 'seeds' | 'respiration';

export interface PigeonVec3 {
  x: number;
  y: number;
  z: number;
}

export interface PigeonPartInfo {
  id: PigeonPartId;
  order: number;
  name: string;
  cardLabel: string;
  layer: 'outer' | 'inner';
  requiresWingOpen: boolean;
  modelRepresentation: string;
  functionDesc: string;
  cameraPos: PigeonVec3;
  cameraTarget: PigeonVec3;
}

export interface PigeonOrganInfo extends PigeonPartInfo {
  id: PigeonOrganId;
  layer: 'inner';
  requiresWingOpen: true;
  colorHex: number;
  hint: string;
  targetPos: PigeonVec3;
  trayPos: PigeonVec3;
}

export interface PigeonCraftStepInfo {
  step: number;
  title: string;
  instruction: string;
  highlightParts: readonly PigeonPartId[];
}

export interface PigeonQuizQuestion {
  id: string;
  question: string;
  targetPartIds: readonly PigeonPartId[];
  requiresWingOpen: boolean;
  flowType: PigeonFlowType | null;
  answerExplanation: string;
}

export interface PigeonCameraPreset {
  id: 'front' | 'angle' | 'chest' | 'belly';
  label: string;
  position: PigeonVec3;
  target: PigeonVec3;
}

export const PIGEON_OUTER_PARTS: readonly PigeonPartInfo[] = [
  {
    id: 'head_beak',
    order: 1,
    name: 'Đầu và mỏ',
    cardLabel: 'Đầu & Mỏ',
    layer: 'outer',
    requiresWingOpen: false,
    modelRepresentation: 'Phần đầu xám tròn với mắt đen viền trắng và mỏ nhọn gắn ở phía trên trái',
    functionDesc: 'Mắt giúp chim quan sát. Chim dùng mỏ nhọn để nhặt hạt và lấy thức ăn.',
    cameraPos: { x: -4.5, y: 7.4, z: 10.2 },
    cameraTarget: { x: -4.6, y: 7.2, z: 0.2 },
  },
  {
    id: 'neck',
    order: 2,
    name: 'Cổ',
    cardLabel: 'Cổ',
    layer: 'outer',
    requiresWingOpen: false,
    modelRepresentation: 'Vòng lông cổ ánh xanh lục và tím xếp vảy ở gốc cổ',
    functionDesc: 'Nối đầu với thân, giúp chim xoay linh hoạt khi quan sát và nuốt hạt.',
    cameraPos: { x: -3.6, y: 6.4, z: 10.6 },
    cameraTarget: { x: -3.8, y: 6.1, z: 0.2 },
  },
  {
    id: 'body',
    order: 3,
    name: 'Thân',
    cardLabel: 'Thân',
    layer: 'outer',
    requiresWingOpen: false,
    modelRepresentation: 'Khung thân chim xám nhìn nghiêng bọc quanh khoang nội quan bên trong',
    functionDesc: 'Nâng đỡ và che chở các cơ quan tiêu hóa, hô hấp và tuần hoàn của chim.',
    cameraPos: { x: -0.6, y: 4.4, z: 14.2 },
    cameraTarget: { x: -0.8, y: 4.1, z: 0.1 },
  },
  {
    id: 'wing',
    order: 4,
    name: 'Cánh',
    cardLabel: 'Cánh',
    layer: 'outer',
    requiresWingOpen: false,
    modelRepresentation:
      'Chiếc cánh xám nhiều lớp lông vũ, cố định bằng đinh giấy hai chân tại khớp vai để xoay lên',
    functionDesc:
      'Giúp chim vỗ cánh để bay; trên mô hình có thể xoay nâng lên để khám phá 6 cơ quan bên trong.',
    cameraPos: { x: 0.8, y: 6.4, z: 15.8 },
    cameraTarget: { x: 0.6, y: 5.8, z: 0.4 },
  },
  {
    id: 'legs',
    order: 5,
    name: 'Chân',
    cardLabel: 'Chân',
    layer: 'outer',
    requiresWingOpen: false,
    modelRepresentation: 'Hai chân hồng có ngón và móng nhỏ gắn dưới bụng thân chim',
    functionDesc: 'Giúp chim đi lại trên mặt đất, đứng vững hoặc bám chắc vào cành cây.',
    cameraPos: { x: -1.1, y: 2.0, z: 11.4 },
    cameraTarget: { x: -1.1, y: 1.5, z: 0.1 },
  },
  {
    id: 'tail',
    order: 6,
    name: 'Đuôi',
    cardLabel: 'Đuôi',
    layer: 'outer',
    requiresWingOpen: false,
    modelRepresentation: 'Chùm lông đuôi xám xếp quạt ở phía sau thân chim',
    functionDesc: 'Hỗ trợ giữ thăng bằng, điều chỉnh hướng và hãm khi chim bay hoặc hạ cánh.',
    cameraPos: { x: 4.2, y: 3.1, z: 12.6 },
    cameraTarget: { x: 4.1, y: 2.7, z: 0.2 },
  },
] as const;

export const PIGEON_INTERNAL_ORGANS: readonly PigeonOrganInfo[] = [
  {
    id: 'crop',
    order: 7,
    name: 'Diều',
    cardLabel: 'Diều',
    layer: 'inner',
    requiresWingOpen: true,
    colorHex: 0xf6cd68,
    modelRepresentation: 'Túi vàng ở gốc cổ',
    functionDesc: 'Chứa tạm thời và làm mềm hạt sau khi chim nuốt.',
    hint: 'Túi màu vàng hình giọt nước nằm dọc ở phía trước bên trái, ngay dưới gốc cổ.',
    targetPos: { x: -3.72, y: 4.58, z: 0.2 },
    trayPos: { x: -10.5, y: 8.45, z: 0.25 },
    cameraPos: { x: -3.6, y: 4.8, z: 10.6 },
    cameraTarget: { x: -3.6, y: 4.5, z: 0.2 },
  },
  {
    id: 'heart',
    order: 8,
    name: 'Tim',
    cardLabel: 'Tim',
    layer: 'inner',
    requiresWingOpen: true,
    colorHex: 0xe01d2a,
    modelRepresentation: 'Mảnh nhỏ màu đỏ ở ngực',
    functionDesc: 'Bơm máu đi khắp cơ thể.',
    hint: 'Mảnh trái tim nhỏ màu đỏ nằm ở vùng ngực, cạnh diều vàng và phía trên gan nâu.',
    targetPos: { x: -2.42, y: 4.42, z: 0.22 },
    trayPos: { x: -10.5, y: 5.65, z: 0.25 },
    cameraPos: { x: -2.4, y: 4.6, z: 10.2 },
    cameraTarget: { x: -2.4, y: 4.4, z: 0.2 },
  },
  {
    id: 'lungs',
    order: 9,
    name: 'Phổi',
    cardLabel: 'Phổi',
    layer: 'inner',
    requiresWingOpen: true,
    colorHex: 0xfb7c68,
    modelRepresentation: 'Mảnh hồng san hô gần lưng',
    functionDesc: 'Giúp chim lấy ôxy và thải khí các-bô-níc.',
    hint: 'Mảnh dài màu hồng san hô có nhánh mạch nằm ở phần trên khoang thân, sát gần lưng.',
    targetPos: { x: -0.45, y: 4.92, z: 0.2 },
    trayPos: { x: 10.7, y: 8.1, z: 0.25 },
    cameraPos: { x: -0.5, y: 5.1, z: 10.8 },
    cameraTarget: { x: -0.5, y: 4.9, z: 0.2 },
  },
  {
    id: 'liver',
    order: 10,
    name: 'Gan',
    cardLabel: 'Gan',
    layer: 'inner',
    requiresWingOpen: true,
    colorHex: 0x8b4a1d,
    modelRepresentation: 'Mảnh nâu phía dưới tim',
    functionDesc: 'Tạo dịch mật giúp tiêu hóa chất béo.',
    hint: 'Mảnh màu nâu nằm ở vùng bụng dưới, ngay phía dưới trái tim đỏ.',
    targetPos: { x: -2.55, y: 3.12, z: 0.2 },
    trayPos: { x: -10.5, y: 3.55, z: 0.25 },
    cameraPos: { x: -2.5, y: 3.4, z: 10.4 },
    cameraTarget: { x: -2.5, y: 3.1, z: 0.2 },
  },
  {
    id: 'gizzard',
    order: 11,
    name: 'Mề (dạ dày cơ)',
    cardLabel: 'Mề',
    layer: 'inner',
    requiresWingOpen: true,
    colorHex: 0x8533ba,
    modelRepresentation: 'Khối bầu dục màu tím',
    functionDesc: 'Dùng lớp cơ khỏe để nghiền nhỏ thức ăn.',
    hint: 'Khối bầu dục màu tím nằm ở đáy bụng giữa, ngay phía dưới phổi và giữa gan – ruột.',
    targetPos: { x: -0.68, y: 3.05, z: 0.22 },
    trayPos: { x: 10.7, y: 5.85, z: 0.25 },
    cameraPos: { x: -0.7, y: 3.3, z: 10.8 },
    cameraTarget: { x: -0.7, y: 3.05, z: 0.2 },
  },
  {
    id: 'intestines',
    order: 12,
    name: 'Ruột',
    cardLabel: 'Ruột',
    layer: 'inner',
    requiresWingOpen: true,
    colorHex: 0xf8ac7e,
    modelRepresentation: 'Dải màu cam uốn khúc',
    functionDesc: 'Tiếp tục tiêu hóa thức ăn và hấp thụ chất dinh dưỡng.',
    hint: 'Dải ống màu cam nhạt uốn thành nhiều khúc ở phần sau khoang bụng, bên phải mề tím.',
    targetPos: { x: 1.55, y: 3.32, z: 0.2 },
    trayPos: { x: 10.7, y: 3.6, z: 0.25 },
    cameraPos: { x: 1.5, y: 3.6, z: 11.2 },
    cameraTarget: { x: 1.5, y: 3.3, z: 0.2 },
  },
] as const;

export const PIGEON_PARTS: readonly PigeonPartInfo[] = [
  ...PIGEON_OUTER_PARTS,
  ...PIGEON_INTERNAL_ORGANS,
] as const;

export const PIGEON_CRAFT_STEPS: readonly PigeonCraftStepInfo[] = [
  {
    step: 1,
    title: '1. Làm thân chim',
    instruction:
      'Cắt bìa cứng thành hình chim bồ câu nhìn nghiêng, dán lên bảng nền rồi bổ sung mắt, mỏ, chân và đuôi bằng giấy màu hoặc vải nỉ.',
    highlightParts: ['body', 'head_beak', 'neck', 'legs', 'tail'],
  },
  {
    step: 2,
    title: '2. Lắp các cơ quan',
    instruction:
      'Cắt sáu mảnh theo bảng trên. Gắn miếng dán gai ở mặt sau để học sinh tháo ra và ghép lại. Chuẩn bị sáu thẻ tên rời để các em tự gắn nhãn.',
    highlightParts: ['crop', 'heart', 'lungs', 'liver', 'gizzard', 'intestines'],
  },
  {
    step: 3,
    title: '3. Tạo cánh xoay',
    instruction:
      'Cắt một chiếc cánh đủ rộng để che khoang thân. Dùng đinh giấy hai chân cố định một điểm ở gốc cánh. Điểm này làm trục, cho phép học sinh xoay cánh lên để khám phá bên trong rồi hạ xuống để tự kiểm tra trí nhớ.',
    highlightParts: ['wing'],
  },
] as const;

export const PIGEON_QUIZ_QUESTIONS: readonly PigeonQuizQuestion[] = [
  {
    id: 'q-crop-gizzard',
    question: 'Chim bồ câu nuốt hạt mà không nhai. Bộ phận nào giữ hạt, bộ phận nào nghiền hạt?',
    targetPartIds: ['crop', 'gizzard'],
    requiresWingOpen: true,
    flowType: 'seeds',
    answerExplanation: 'Chính xác! Diều giữ và làm mềm hạt. Mề co bóp để nghiền nhỏ hạt.',
  },
  {
    id: 'q-lungs',
    question: 'Mảnh hồng san hô gần lưng giúp chim lấy ôxy và thải khí các-bô-níc là bộ phận nào?',
    targetPartIds: ['lungs'],
    requiresWingOpen: true,
    flowType: 'respiration',
    answerExplanation: 'Đúng rồi! Phổi màu hồng san hô nằm gần lưng giúp chim hô hấp trao đổi khí.',
  },
  {
    id: 'q-heart',
    question: 'Mảnh nhỏ màu đỏ nằm ở ngực có chức năng bơm máu đi khắp cơ thể chim là gì?',
    targetPartIds: ['heart'],
    requiresWingOpen: true,
    flowType: 'respiration',
    answerExplanation: 'Tuyệt vời! Tim màu đỏ nằm ở vùng ngực đảm nhiệm bơm máu đi khắp cơ thể.',
  },
  {
    id: 'q-liver',
    question:
      'Cơ quan màu nâu nằm phía dưới tim tạo dịch mật giúp tiêu hóa chất béo là bộ phận nào?',
    targetPartIds: ['liver'],
    requiresWingOpen: true,
    flowType: 'seeds',
    answerExplanation:
      'Chính xác! Gan màu nâu nằm phía dưới tim tiết ra dịch mật hỗ trợ tiêu hóa chất béo.',
  },
  {
    id: 'q-intestines',
    question:
      'Sau khi hạt được mề nghiền nhỏ, bộ phận màu cam uốn khúc nào tiếp tục tiêu hóa và hấp thụ chất dinh dưỡng?',
    targetPartIds: ['intestines'],
    requiresWingOpen: true,
    flowType: 'seeds',
    answerExplanation:
      'Đúng rồi! Dải ruột màu cam uốn khúc hoàn tất quá trình tiêu hóa và hấp thụ chất dinh dưỡng.',
  },
  {
    id: 'q-tail',
    question:
      'Ở lớp ngoài, bộ phận nào ở phía sau giúp chim bồ câu giữ thăng bằng và đổi hướng khi bay?',
    targetPartIds: ['tail'],
    requiresWingOpen: false,
    flowType: null,
    answerExplanation:
      'Chính xác! Đuôi chim bồ câu giúp giữ thăng bằng và đổi hướng linh hoạt trong khi bay.',
  },
] as const;

export const PIGEON_CAMERA_PRESETS: readonly PigeonCameraPreset[] = [
  {
    id: 'front',
    label: 'Chính diện',
    position: { x: 0.0, y: 5.4, z: 22.8 },
    target: { x: 0.0, y: 4.8, z: 0.0 },
  },
  {
    id: 'angle',
    label: 'Góc 3/4',
    position: { x: 9.6, y: 6.4, z: 19.6 },
    target: { x: 0.0, y: 4.8, z: 0.0 },
  },
  {
    id: 'chest',
    label: 'Soi diều & tim',
    position: { x: -2.8, y: 4.6, z: 10.4 },
    target: { x: -2.9, y: 4.1, z: 0.2 },
  },
  {
    id: 'belly',
    label: 'Soi mề & ruột',
    position: { x: 0.2, y: 4.1, z: 11.4 },
    target: { x: 0.2, y: 3.6, z: 0.2 },
  },
] as const;

export function getPigeonPartById(id: PigeonPartId): PigeonPartInfo {
  const found = PIGEON_PARTS.find((p) => p.id === id);
  if (!found) {
    throw new Error(`Không tìm thấy bộ phận chim bồ câu: ${id}`);
  }
  return found;
}

export function getPigeonOrganById(id: PigeonOrganId): PigeonOrganInfo {
  const found = PIGEON_INTERNAL_ORGANS.find((o) => o.id === id);
  if (!found) {
    throw new Error(`Không tìm thấy cơ quan chim bồ câu: ${id}`);
  }
  return found;
}
