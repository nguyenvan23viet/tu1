export type DogOuterPartId = 'head' | 'neck' | 'body' | 'legs' | 'tail';

export type DogOrganId = 'lungs' | 'heart' | 'liver' | 'stomach' | 'intestines';

export type DogPartId = DogOuterPartId | DogOrganId;

export type DogFlowType = 'running_oxygen' | 'digestion';

export interface DogVec3 {
  x: number;
  y: number;
  z: number;
}

export interface DogPartInfo {
  id: DogPartId;
  order: number;
  name: string;
  cardLabel: string;
  layer: 'outer' | 'inner';
  region: 'outer' | 'thorax' | 'abdomen';
  requiresFlapOpen: boolean;
  modelRepresentation: string;
  functionDesc: string;
  cameraPos: DogVec3;
  cameraTarget: DogVec3;
}

export interface DogOrganInfo extends DogPartInfo {
  id: DogOrganId;
  layer: 'inner';
  region: 'thorax' | 'abdomen';
  requiresFlapOpen: true;
  colorHex: number;
  hint: string;
  targetPos: DogVec3;
  trayPos: DogVec3;
}

export interface DogCraftStepInfo {
  step: number;
  title: string;
  instruction: string;
  highlightParts: readonly DogPartId[];
}

export interface DogQuizQuestion {
  id: string;
  question: string;
  targetPartIds: readonly DogPartId[];
  requiresFlapOpen: boolean;
  flowType: DogFlowType | null;
  answerExplanation: string;
}

export interface DogCameraPreset {
  id: 'front' | 'angle' | 'thorax' | 'abdomen';
  label: string;
  position: DogVec3;
  target: DogVec3;
}

export const DOG_OUTER_PARTS: readonly DogPartInfo[] = [
  {
    id: 'head',
    order: 1,
    name: 'Đầu',
    cardLabel: 'Đầu',
    layer: 'outer',
    region: 'outer',
    requiresFlapOpen: false,
    modelRepresentation:
      'Phần đầu vàng nâu và trắng gắn tai cụp dài, mắt tròn, mũi đen và miệng cười',
    functionDesc: 'Chứa não, mắt, tai, mũi và miệng giúp chó quan sát, đánh hơi, nghe và ăn uống.',
    cameraPos: { x: -5.4, y: 6.6, z: 10.6 },
    cameraTarget: { x: -5.4, y: 6.4, z: 0.2 },
  },
  {
    id: 'neck',
    order: 2,
    name: 'Cổ',
    cardLabel: 'Cổ',
    layer: 'outer',
    region: 'outer',
    requiresFlapOpen: false,
    modelRepresentation: 'Phần cổ nối đầu với thân, có lông vàng nâu phía trên và trắng phía trước',
    functionDesc:
      'Nối đầu với thân, chứa khí quản dẫn không khí và thực quản dẫn thức ăn xuống bụng.',
    cameraPos: { x: -4.2, y: 5.5, z: 10.6 },
    cameraTarget: { x: -4.2, y: 5.3, z: 0.2 },
  },
  {
    id: 'body',
    order: 3,
    name: 'Thân',
    cardLabel: 'Thân',
    layer: 'outer',
    region: 'outer',
    requiresFlapOpen: false,
    modelRepresentation:
      'Khoang thân hình chữ nhật bo cong gồm nắp lật dọc lưng che vùng ngực và vùng bụng',
    functionDesc:
      'Gồm vùng ngực ngay sau chân trước và vùng bụng phía sau lồng ngực để che chở nội quan.',
    cameraPos: { x: 0.3, y: 4.5, z: 14.5 },
    cameraTarget: { x: 0.3, y: 4.2, z: 0.2 },
  },
  {
    id: 'legs',
    order: 4,
    name: 'Bốn chân',
    cardLabel: 'Bốn chân',
    layer: 'outer',
    region: 'outer',
    requiresFlapOpen: false,
    modelRepresentation: 'Bốn chân màu trắng kem gắn bàn chân có ngón phía dưới thân chó',
    functionDesc: 'Giúp chó đi lại, đứng vững, bật nhảy và chạy nhanh theo quả bóng.',
    cameraPos: { x: 0.0, y: 2.0, z: 13.6 },
    cameraTarget: { x: 0.0, y: 1.5, z: 0.1 },
  },
  {
    id: 'tail',
    order: 5,
    name: 'Đuôi',
    cardLabel: 'Đuôi',
    layer: 'outer',
    region: 'outer',
    requiresFlapOpen: false,
    modelRepresentation: 'Chiếc đuôi cong hướng lên có gốc vàng nâu và chóp trắng ở phía sau',
    functionDesc: 'Giúp giữ thăng bằng khi chó chạy nhảy, đổi hướng và biểu lộ cảm xúc.',
    cameraPos: { x: 5.6, y: 6.4, z: 11.4 },
    cameraTarget: { x: 5.7, y: 6.2, z: 0.1 },
  },
] as const;

export const DOG_INTERNAL_ORGANS: readonly DogOrganInfo[] = [
  {
    id: 'lungs',
    order: 6,
    name: 'Phổi',
    cardLabel: 'Phổi',
    layer: 'inner',
    region: 'thorax',
    requiresFlapOpen: true,
    colorHex: 0xf66d9b,
    modelRepresentation: 'Hai mảnh màu hồng ở vùng ngực',
    functionDesc: 'Giúp chó lấy ôxy từ không khí và thải khí các-bô-níc.',
    hint: 'Hai lá phổi màu hồng nối với khí quản ở vùng ngực ngay sau chân trước.',
    targetPos: { x: -2.02, y: 4.54, z: 0.22 },
    trayPos: { x: -10.5, y: 8.15, z: 0.25 },
    cameraPos: { x: -2.0, y: 4.6, z: 10.6 },
    cameraTarget: { x: -2.0, y: 4.4, z: 0.2 },
  },
  {
    id: 'heart',
    order: 7,
    name: 'Tim',
    cardLabel: 'Tim',
    layer: 'inner',
    region: 'thorax',
    requiresFlapOpen: true,
    colorHex: 0xdd1b24,
    modelRepresentation: 'Mảnh đỏ nhỏ nằm giữa hai phổi, gần phía bụng',
    functionDesc: 'Bơm máu đi khắp cơ thể.',
    hint: 'Mảnh trái tim nhỏ màu đỏ nằm xen ở giữa hai lá phổi vùng ngực, sát phía dưới.',
    targetPos: { x: -2.02, y: 3.4, z: 0.26 },
    trayPos: { x: -10.5, y: 5.75, z: 0.25 },
    cameraPos: { x: -2.0, y: 3.5, z: 10.2 },
    cameraTarget: { x: -2.0, y: 3.35, z: 0.2 },
  },
  {
    id: 'liver',
    order: 8,
    name: 'Gan',
    cardLabel: 'Gan',
    layer: 'inner',
    region: 'abdomen',
    requiresFlapOpen: true,
    colorHex: 0x84461d,
    modelRepresentation: 'Mảnh nâu ở đầu vùng bụng, ngay sau lồng ngực',
    functionDesc: 'Tạo dịch mật giúp tiêu hóa chất béo.',
    hint: 'Mảnh màu nâu nằm ở ngay đầu vùng bụng, sát phía sau hai lá phổi.',
    targetPos: { x: -0.08, y: 4.35, z: 0.21 },
    trayPos: { x: -10.5, y: 3.55, z: 0.25 },
    cameraPos: { x: -0.1, y: 4.5, z: 10.6 },
    cameraTarget: { x: -0.1, y: 4.3, z: 0.2 },
  },
  {
    id: 'stomach',
    order: 9,
    name: 'Dạ dày',
    cardLabel: 'Dạ dày',
    layer: 'inner',
    region: 'abdomen',
    requiresFlapOpen: true,
    colorHex: 0xfa9c68,
    modelRepresentation: 'Túi cong màu cam, gần gan',
    functionDesc: 'Chứa thức ăn, co bóp và trộn thức ăn với dịch tiêu hóa.',
    hint: 'Túi cong màu cam có cuống hướng lên, nằm ở vùng bụng giữa gan và ruột.',
    targetPos: { x: 1.18, y: 4.18, z: 0.22 },
    trayPos: { x: 10.7, y: 7.35, z: 0.25 },
    cameraPos: { x: 1.2, y: 4.4, z: 10.6 },
    cameraTarget: { x: 1.2, y: 4.2, z: 0.2 },
  },
  {
    id: 'intestines',
    order: 10,
    name: 'Ruột',
    cardLabel: 'Ruột',
    layer: 'inner',
    region: 'abdomen',
    requiresFlapOpen: true,
    colorHex: 0xf4dcb7,
    modelRepresentation: 'Dải màu kem uốn thành nhiều nếp trong bụng',
    functionDesc:
      'Ruột non tiếp tục tiêu hóa và hấp thụ phần lớn chất dinh dưỡng. Ruột già hấp thụ thêm nước và góp phần tạo phân.',
    hint: 'Mảng ống uốn khúc màu kem nằm ở phần sau cùng của khoang bụng.',
    targetPos: { x: 2.88, y: 4.28, z: 0.21 },
    trayPos: { x: 10.7, y: 4.25, z: 0.25 },
    cameraPos: { x: 2.9, y: 4.4, z: 11.2 },
    cameraTarget: { x: 2.9, y: 4.2, z: 0.2 },
  },
] as const;

export const DOG_PARTS: readonly DogPartInfo[] = [
  ...DOG_OUTER_PARTS,
  ...DOG_INTERNAL_ORGANS,
] as const;

export const DOG_CRAFT_STEPS: readonly DogCraftStepInfo[] = [
  {
    step: 1,
    title: '1. Làm nền hình chó',
    instruction:
      'Vẽ một chú chó đứng nghiêng lên bìa cứng, cắt vải nỉ phủ lên hình rồi gắn tai, mắt, mũi, chân và đuôi.',
    highlightParts: ['head', 'neck', 'body', 'legs', 'tail'],
  },
  {
    step: 2,
    title: '2. Tạo năm mảnh ghép cơ quan',
    instruction:
      'Cắt nỉ theo màu trong bảng. Gắn miếng dán gai vào sau từng mảnh và vị trí tương ứng trên nền để học sinh có thể tháo ra, ghép lại.',
    highlightParts: ['lungs', 'heart', 'liver', 'stomach', 'intestines'],
  },
  {
    step: 3,
    title: '3. Làm nắp lật',
    instruction:
      'Cắt một miếng nỉ vừa che kín vùng ngực và bụng. Khâu hoặc dán mép trên dọc theo lưng, để mép dưới tự do cho học sinh nhấc lên.',
    highlightParts: ['body'],
  },
] as const;

export const DOG_QUIZ_QUESTIONS: readonly DogQuizQuestion[] = [
  {
    id: 'q-running-ball',
    question:
      'Khi chú chó chạy theo quả bóng, bộ phận nào lấy ôxy và bộ phận nào đưa ôxy đến các cơ ở chân?',
    targetPartIds: ['lungs', 'heart'],
    requiresFlapOpen: true,
    flowType: 'running_oxygen',
    answerExplanation:
      'Chính xác! Phổi giúp ôxy đi vào máu. Tim bơm máu mang ôxy đến các cơ để chân chó hoạt động.',
  },
  {
    id: 'q-liver',
    question:
      'Mảnh nâu nằm ở đầu vùng bụng, ngay sau lồng ngực tạo dịch mật giúp tiêu hóa chất béo là bộ phận nào?',
    targetPartIds: ['liver'],
    requiresFlapOpen: true,
    flowType: 'digestion',
    answerExplanation:
      'Đúng rồi! Gan màu nâu ở đầu vùng bụng tiết dịch mật giúp tiêu hóa chất béo.',
  },
  {
    id: 'q-stomach',
    question:
      'Túi cong màu cam nằm gần gan giúp chứa thức ăn, co bóp và trộn thức ăn với dịch tiêu hóa là gì?',
    targetPartIds: ['stomach'],
    requiresFlapOpen: true,
    flowType: 'digestion',
    answerExplanation:
      'Tuyệt vời! Dạ dày túi cong màu cam co bóp và nhào trộn thức ăn với dịch tiêu hóa.',
  },
  {
    id: 'q-intestines',
    question:
      'Dải màu kem uốn thành nhiều nếp trong bụng tiếp tục tiêu hóa, hấp thụ chất dinh dưỡng và nước là bộ phận nào?',
    targetPartIds: ['intestines'],
    requiresFlapOpen: true,
    flowType: 'digestion',
    answerExplanation:
      'Chính xác! Ruột non hấp thụ phần lớn chất dinh dưỡng và ruột già hấp thụ thêm nước, góp phần tạo phân.',
  },
  {
    id: 'q-legs',
    question:
      'Khi nắp thân đang khép, bộ phận nào ở bên ngoài nhận máu giàu ôxy để chú chó chạy nhanh theo quả bóng?',
    targetPartIds: ['legs'],
    requiresFlapOpen: false,
    flowType: 'running_oxygen',
    answerExplanation:
      'Đúng rồi! Bốn chân nhận máu mang ôxy từ tim để cơ bắp co duỗi giúp chó chạy nhảy linh hoạt.',
  },
] as const;

export const DOG_CAMERA_PRESETS: readonly DogCameraPreset[] = [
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
    id: 'thorax',
    label: 'Vùng ngực',
    position: { x: -2.2, y: 4.3, z: 10.6 },
    target: { x: -2.2, y: 4.0, z: 0.2 },
  },
  {
    id: 'abdomen',
    label: 'Vùng bụng',
    position: { x: 1.5, y: 4.4, z: 11.4 },
    target: { x: 1.5, y: 4.2, z: 0.2 },
  },
] as const;

export function getDogPartById(id: DogPartId): DogPartInfo {
  const found = DOG_PARTS.find((p) => p.id === id);
  if (!found) {
    throw new Error(`Không tìm thấy bộ phận chó: ${id}`);
  }
  return found;
}

export function getDogOrganById(id: DogOrganId): DogOrganInfo {
  const found = DOG_INTERNAL_ORGANS.find((o) => o.id === id);
  if (!found) {
    throw new Error(`Không tìm thấy cơ quan chó: ${id}`);
  }
  return found;
}
