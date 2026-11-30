export type BodyOrganId =
  'brain' | 'lungs' | 'heart' | 'liver' | 'stomach' | 'small_intestine' | 'large_intestine';

export interface BodyVec3 {
  x: number;
  y: number;
  z: number;
}

export interface BodyOrganInfo {
  id: BodyOrganId;
  order: number;
  name: string;
  locationDesc: string;
  functionDesc: string;
  systemGroup: string;
  riddleQuestion: string;
  riddleHint: string;
  colorHex: number;
  /** Anatomical target inside the standing human body (-X = viewer's left = character's RIGHT). */
  targetPos: BodyVec3;
  /** Offset added when Exploded View slider reaches 100%. */
  explodeOffset: BodyVec3;
  /** Flanking 3D staging rack position in Tháo – Ghép mode. */
  trayPos: BodyVec3;
  cameraPos: BodyVec3;
  cameraTarget: BodyVec3;
}

export interface BodyCameraView {
  id: 'front' | 'back' | 'side' | 'perspective';
  label: string;
  position: BodyVec3;
  target: BodyVec3;
}

export interface CoordinationScenario {
  id: 'oxygen_to_legs' | 'digestion_team' | 'brain_control';
  shortLabel: string;
  question: string;
  answerExplanation: string;
  involvedOrgans: readonly BodyOrganId[];
}

export const BODY_ORGANS: readonly BodyOrganInfo[] = [
  {
    id: 'brain',
    order: 1,
    name: 'Não',
    locationDesc: 'Trong hộp sọ',
    functionDesc: 'Giúp chúng ta suy nghĩ, ghi nhớ và điều khiển nhiều hoạt động của cơ thể.',
    systemGroup: 'Hệ thần kinh',
    riddleQuestion:
      'Cơ quan nào nằm trong hộp sọ, giúp chúng ta suy nghĩ, ghi nhớ và điều khiển nhiều hoạt động của cơ thể?',
    riddleHint: 'Hãy đặt mảnh ghép này vào phần đầu trong hộp sọ.',
    colorHex: 0xf498a4,
    targetPos: { x: 0.0, y: 15.65, z: 0.05 },
    explodeOffset: { x: 0.0, y: 0.95, z: 2.1 },
    trayPos: { x: -5.4, y: 15.0, z: 0.6 },
    cameraPos: { x: 0.0, y: 15.8, z: 7.4 },
    cameraTarget: { x: 0.0, y: 15.5, z: 0.05 },
  },
  {
    id: 'lungs',
    order: 2,
    name: 'Phổi',
    locationDesc: 'Hai bên lồng ngực',
    functionDesc: 'Giúp cơ thể lấy ôxy từ không khí và thải khí các-bô-níc ra ngoài.',
    systemGroup: 'Hệ hô hấp',
    riddleQuestion:
      'Cặp cơ quan nào nằm hai bên lồng ngực, giúp cơ thể lấy ôxy từ không khí và thải khí các-bô-níc ra ngoài?',
    riddleHint: 'Cặp hai lá xốp nằm đối xứng hai bên lồng ngực.',
    colorHex: 0xf58a99,
    targetPos: { x: 0.0, y: 12.65, z: 0.05 },
    explodeOffset: { x: 0.0, y: 0.55, z: 2.1 },
    trayPos: { x: -5.6, y: 12.2, z: 0.6 },
    cameraPos: { x: 0.0, y: 12.8, z: 9.0 },
    cameraTarget: { x: 0.0, y: 12.6, z: 0.05 },
  },
  {
    id: 'heart',
    order: 3,
    name: 'Tim',
    locationDesc: 'Giữa hai lá phổi, hơi lệch sang trái của cơ thể',
    functionDesc: 'Bơm máu đi khắp cơ thể.',
    systemGroup: 'Hệ tuần hoàn',
    riddleQuestion: 'Cơ quan nào bơm máu đi khắp cơ thể?',
    riddleHint:
      'Đặt mảnh tim vào giữa hai lá phổi, hơi lệch sang bên trái của nhân vật (bên phải người nhìn).',
    colorHex: 0xd93848,
    targetPos: { x: 0.24, y: 12.35, z: 0.36 },
    explodeOffset: { x: 0.55, y: 0.35, z: 3.4 },
    trayPos: { x: -5.2, y: 9.6, z: 0.6 },
    cameraPos: { x: 0.8, y: 12.5, z: 7.2 },
    cameraTarget: { x: 0.24, y: 12.35, z: 0.3 },
  },
  {
    id: 'liver',
    order: 4,
    name: 'Gan',
    locationDesc: 'Chủ yếu ở vùng bụng trên bên phải của cơ thể',
    functionDesc: 'Tạo dịch mật giúp tiêu hóa chất béo.',
    systemGroup: 'Hệ tiêu hóa',
    riddleQuestion:
      'Cơ quan nào nằm chủ yếu ở vùng bụng trên bên phải của cơ thể và tạo dịch mật giúp tiêu hóa chất béo?',
    riddleHint: 'Lưu ý: bên phải của nhân vật nằm ở phía bên trái màn hình của bạn!',
    colorHex: 0xa44134,
    targetPos: { x: -0.66, y: 11.1, z: 0.28 },
    explodeOffset: { x: -1.75, y: 0.1, z: 2.4 },
    trayPos: { x: -5.4, y: 7.4, z: 0.6 },
    cameraPos: { x: -1.4, y: 11.2, z: 7.6 },
    cameraTarget: { x: -0.55, y: 11.05, z: 0.25 },
  },
  {
    id: 'stomach',
    order: 5,
    name: 'Dạ dày',
    locationDesc: 'Chủ yếu ở vùng bụng trên bên trái của cơ thể',
    functionDesc: 'Co bóp và trộn thức ăn với dịch tiêu hóa.',
    systemGroup: 'Hệ tiêu hóa',
    riddleQuestion:
      'Cơ quan nào nằm chủ yếu ở vùng bụng trên bên trái của cơ thể, co bóp và trộn thức ăn với dịch tiêu hóa?',
    riddleHint:
      'Nằm ở vùng bụng trên bên trái của nhân vật (phía bên phải màn hình), đối diện với gan.',
    colorHex: 0xf4a076,
    targetPos: { x: 0.64, y: 10.9, z: 0.26 },
    explodeOffset: { x: 1.75, y: 0.05, z: 2.5 },
    trayPos: { x: 5.4, y: 14.2, z: 0.6 },
    cameraPos: { x: 1.4, y: 11.0, z: 7.6 },
    cameraTarget: { x: 0.55, y: 10.9, z: 0.25 },
  },
  {
    id: 'small_intestine',
    order: 6,
    name: 'Ruột non',
    locationDesc: 'Uốn thành nhiều nếp ở giữa bụng',
    functionDesc: 'Tiếp tục tiêu hóa thức ăn và hấp thụ phần lớn chất dinh dưỡng.',
    systemGroup: 'Hệ tiêu hóa',
    riddleQuestion:
      'Cơ quan nào uốn thành nhiều nếp ở giữa bụng, tiếp tục tiêu hóa thức ăn và hấp thụ phần lớn chất dinh dưỡng?',
    riddleHint: 'Nằm cuộn xoắn ở chính giữa vùng bụng, bên trong khung ruột già.',
    colorHex: 0xf3928f,
    targetPos: { x: 0.0, y: 9.55, z: 0.26 },
    explodeOffset: { x: 0.0, y: -0.35, z: 3.1 },
    trayPos: { x: 5.5, y: 11.2, z: 0.6 },
    cameraPos: { x: 0.0, y: 9.7, z: 8.4 },
    cameraTarget: { x: 0.0, y: 9.55, z: 0.2 },
  },
  {
    id: 'large_intestine',
    order: 7,
    name: 'Ruột già',
    locationDesc: 'Bao quanh phần lớn ruột non',
    functionDesc: 'Hấp thụ thêm nước và góp phần tạo thành phân.',
    systemGroup: 'Hệ tiêu hóa',
    riddleQuestion:
      'Cơ quan nào bao quanh phần lớn ruột non, giúp hấp thụ thêm nước và góp phần tạo thành phân?',
    riddleHint: 'Khung ống lớn hình chữ U ngược ôm lấy ruột non ở vùng bụng.',
    colorHex: 0xe29f46,
    targetPos: { x: 0.0, y: 9.65, z: 0.14 },
    explodeOffset: { x: 0.0, y: -0.95, z: 1.8 },
    trayPos: { x: 5.5, y: 8.0, z: 0.6 },
    cameraPos: { x: 0.0, y: 9.75, z: 9.2 },
    cameraTarget: { x: 0.0, y: 9.6, z: 0.15 },
  },
] as const;

export const BODY_CAMERA_VIEWS: readonly BodyCameraView[] = [
  {
    id: 'front',
    label: 'Mặt trước',
    position: { x: 0.0, y: 8.6, z: 32.2 },
    target: { x: 0.0, y: 7.4, z: 0.0 },
  },
  {
    id: 'back',
    label: 'Mặt sau',
    position: { x: 0.0, y: 8.6, z: -32.2 },
    target: { x: 0.0, y: 7.4, z: 0.0 },
  },
  {
    id: 'side',
    label: 'Mặt bên',
    position: { x: 28.0, y: 8.6, z: 2.0 },
    target: { x: 0.0, y: 7.4, z: 0.0 },
  },
  {
    id: 'perspective',
    label: 'Phối cảnh',
    position: { x: 15.2, y: 10.6, z: 27.6 },
    target: { x: 0.0, y: 7.5, z: 0.0 },
  },
] as const;

export const COORDINATION_SCENARIOS: readonly CoordinationScenario[] = [
  {
    id: 'oxygen_to_legs',
    shortLabel: 'Ôxy đến chân thế nào?',
    question: 'Khi em hít vào, ôxy đến chân em bằng cách nào?',
    answerExplanation:
      'Ở phổi, ôxy đi vào máu. Tim bơm máu mang ôxy đến chân và các bộ phận khác; đồng thời máu đưa khí các-bô-níc trở về phổi để thải ra ngoài.',
    involvedOrgans: ['lungs', 'heart'],
  },
  {
    id: 'digestion_team',
    shortLabel: 'Tiêu hóa phối hợp',
    question: 'Các cơ quan tiêu hóa phối hợp xử lý và hấp thụ thức ăn như thế nào?',
    answerExplanation:
      'Dạ dày co bóp trộn thức ăn với dịch tiêu hóa, gan tạo dịch mật hỗ trợ tiêu hóa chất béo; ruột non hấp thụ phần lớn chất dinh dưỡng và ruột già hấp thụ thêm nước.',
    involvedOrgans: ['liver', 'stomach', 'small_intestine', 'large_intestine'],
  },
  {
    id: 'brain_control',
    shortLabel: 'Não điều khiển vận động',
    question: 'Não điều khiển các hoạt động của cơ thể như thế nào?',
    answerExplanation:
      'Não nằm trong hộp sọ giúp suy nghĩ, ghi nhớ và truyền tín hiệu thần kinh dọc tủy sống tới tim, phổi và các cơ ở tay, chân để phối hợp vận động.',
    involvedOrgans: ['brain', 'lungs', 'heart'],
  },
] as const;

export function getBodyOrganById(id: BodyOrganId): BodyOrganInfo {
  const found = BODY_ORGANS.find((o) => o.id === id);
  if (!found) {
    throw new Error(`Không tìm thấy cơ quan: ${id}`);
  }
  return found;
}
