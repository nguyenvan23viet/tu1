export type DigestiveOrganId =
  'mouth' | 'esophagus' | 'stomach' | 'small_intestine' | 'large_intestine' | 'rectum_anus';

export type DigestivePathwayId =
  'mouth' | 'esophagus' | 'stomach' | 'small_intestine' | 'large_intestine' | 'rectum' | 'anus';

export interface DigestiveVec3 {
  x: number;
  y: number;
  z: number;
}

export interface DigestiveOrganInfo {
  id: DigestiveOrganId;
  order: number;
  name: string;
  materialDesc: string;
  functionDesc: string;
  demoTip: string;
  cameraPos: DigestiveVec3;
  cameraTarget: DigestiveVec3;
}

export interface AssemblyStepInfo {
  step: number;
  title: string;
  instruction: string;
  highlightOrgans: readonly DigestiveOrganId[];
}

export interface PathwayStageInfo {
  id: DigestivePathwayId;
  order: number;
  label: string;
  organId: DigestiveOrganId;
  hint: string;
}

export interface DigestiveCameraPreset {
  id: 'front' | 'angle' | 'stomach' | 'intestines';
  label: string;
  position: DigestiveVec3;
  target: DigestiveVec3;
}

export const DIGESTIVE_ORGANS: readonly DigestiveOrganInfo[] = [
  {
    id: 'mouth',
    order: 1,
    name: 'Miệng',
    materialDesc: 'Bìa đỏ làm môi, giấy trắng làm răng',
    functionDesc: 'Răng nhai nhỏ thức ăn, lưỡi trộn thức ăn với nước bọt và giúp nuốt.',
    demoTip:
      'Khe miệng được chừa hở vừa đủ để học sinh đưa “viên thức ăn” bằng giấy mềm vào đầu thực quản.',
    cameraPos: { x: 0.0, y: 11.4, z: 7.4 },
    cameraTarget: { x: 0.0, y: 11.15, z: 0.2 },
  },
  {
    id: 'esophagus',
    order: 2,
    name: 'Thực quản',
    materialDesc: 'Ống vải mềm, hở hai đầu',
    functionDesc: 'Thành thực quản co bóp lần lượt để đẩy thức ăn xuống dạ dày.',
    demoTip:
      'Cố định bằng hai quai giấy ở đầu và cuối để học sinh dễ dàng bóp phần giữa ống đẩy viên giấy đi xuống.',
    cameraPos: { x: 0.4, y: 9.2, z: 8.6 },
    cameraTarget: { x: 0.1, y: 9.0, z: 0.25 },
  },
  {
    id: 'stomach',
    order: 3,
    name: 'Dạ dày',
    materialDesc: 'Túi zip trong suốt',
    functionDesc: 'Co bóp, nhào trộn thức ăn với dịch vị.',
    demoTip:
      'Khóa túi zip giúp quan sát rõ viên thức ăn bên trong, bóp hai bên túi để mô phỏng nhào trộn và mở lấy viên giấy sau mỗi lượt.',
    cameraPos: { x: 1.4, y: 6.9, z: 7.4 },
    cameraTarget: { x: 0.9, y: 6.7, z: 0.4 },
  },
  {
    id: 'small_intestine',
    order: 4,
    name: 'Ruột non',
    materialDesc: 'Dây vải màu hồng uốn thành nhiều nếp',
    functionDesc:
      'Thức ăn tiếp tục được tiêu hóa. Phần lớn chất dinh dưỡng được hấp thụ qua thành ruột non.',
    demoTip:
      'Dây hồng uốn thành nhiều nếp gấp sát đáy dạ dày và nối vào đầu ruột già ở phía trái của người nhìn.',
    cameraPos: { x: -0.2, y: 4.1, z: 8.8 },
    cameraTarget: { x: -0.15, y: 4.0, z: 0.25 },
  },
  {
    id: 'large_intestine',
    order: 5,
    name: 'Ruột già',
    materialDesc: 'Ống nhún to hơn, uốn bao quanh ruột non',
    functionDesc: 'Hấp thụ thêm nước từ phần còn lại của thức ăn, góp phần tạo thành phân.',
    demoTip:
      'Ống nhún màu vàng đi lên ở phía trái người nhìn, vòng ngang qua bụng rồi đi xuống phía phải về trực tràng.',
    cameraPos: { x: 0.2, y: 4.4, z: 11.4 },
    cameraTarget: { x: 0.0, y: 4.1, z: 0.3 },
  },
  {
    id: 'rectum_anus',
    order: 6,
    name: 'Trực tràng và hậu môn',
    materialDesc: 'Đoạn ống ngắn ở cuối mô hình',
    functionDesc: 'Trực tràng chứa phân trước khi phân được thải ra ngoài qua hậu môn.',
    demoTip:
      'Đoạn ống vải cuối nằm chính giữa phần dưới thân người, kết thúc bằng lỗ hậu môn nơi thải chất bã ra ngoài.',
    cameraPos: { x: 0.0, y: 1.8, z: 7.4 },
    cameraTarget: { x: -0.15, y: 1.0, z: 0.3 },
  },
] as const;

export const ASSEMBLY_STEPS: readonly AssemblyStepInfo[] = [
  {
    step: 1,
    title: 'Bước 1: Tạo khung thân người và miệng',
    instruction:
      'Vẽ đầu và thân người lên bìa cứng. Dán miệng bằng giấy, chừa một khe đủ rộng để đưa một viên giấy mềm vào.',
    highlightOrgans: ['mouth'],
  },
  {
    step: 2,
    title: 'Bước 2: Lắp ống thực quản và túi dạ dày',
    instruction:
      'Đặt đầu trên của ống vải ngay sau khe miệng, luồn đầu dưới vào túi zip. Cố định ống bằng hai quai giấy để học sinh vẫn bóp được phần giữa. Chừa khóa túi mở được để lấy viên giấy ra sau mỗi lượt.',
    highlightOrgans: ['esophagus', 'stomach'],
  },
  {
    step: 3,
    title: 'Bước 3: Uốn nếp ruột non, ruột già và trực tràng',
    instruction:
      'Dán dây hồng thành các nếp ruột non. Đặt một đầu dây sát đáy dạ dày, nối đầu kia với đầu ống ruột già ở phía trái của người nhìn. Uốn ống ruột già vòng lên, ngang qua bụng rồi đi xuống trực tràng và hậu môn.',
    highlightOrgans: ['small_intestine', 'large_intestine', 'rectum_anus'],
  },
  {
    step: 4,
    title: 'Bước 4: Gắn nhãn, mũi tên và chọn viên thức ăn',
    instruction:
      'Gắn nhãn từng cơ quan và thêm mũi tên theo chiều di chuyển. Chọn viên giấy vừa khít ống vải để viên chỉ di chuyển khi học sinh bóp đẩy.',
    highlightOrgans: [
      'mouth',
      'esophagus',
      'stomach',
      'small_intestine',
      'large_intestine',
      'rectum_anus',
    ],
  },
] as const;

export const PATHWAY_STAGES: readonly PathwayStageInfo[] = [
  {
    id: 'mouth',
    order: 1,
    label: 'Miệng',
    organId: 'mouth',
    hint: 'Hành trình bắt đầu nơi răng nhai nhỏ thức ăn và lưỡi trộn nước bọt để nuốt.',
  },
  {
    id: 'esophagus',
    order: 2,
    label: 'Thực quản',
    organId: 'esophagus',
    hint: 'Ống vải nối từ miệng xuống dạ dày nhờ chuyển động co bóp lần lượt (nhu động).',
  },
  {
    id: 'stomach',
    order: 3,
    label: 'Dạ dày',
    organId: 'stomach',
    hint: 'Túi zip nơi thức ăn được co bóp, nhào trộn kỹ với dịch vị.',
  },
  {
    id: 'small_intestine',
    order: 4,
    label: 'Ruột non',
    organId: 'small_intestine',
    hint: 'Đoạn ống uốn nhiều nếp nơi phần lớn chất dinh dưỡng được hấp thụ vào cơ thể.',
  },
  {
    id: 'large_intestine',
    order: 5,
    label: 'Ruột già',
    organId: 'large_intestine',
    hint: 'Ống lớn uốn quanh ruột non giúp hấp thụ thêm nước từ phần thức ăn còn lại.',
  },
  {
    id: 'rectum',
    order: 6,
    label: 'Trực tràng',
    organId: 'rectum_anus',
    hint: 'Đoạn ống ngắn phía dưới nơi chứa phân trước khi thải ra ngoài.',
  },
  {
    id: 'anus',
    order: 7,
    label: 'Hậu môn',
    organId: 'rectum_anus',
    hint: 'Cửa ra cuối cùng của ống tiêu hóa giúp thải phân ra khỏi cơ thể.',
  },
] as const;

export const DIGESTIVE_CAMERA_PRESETS: readonly DigestiveCameraPreset[] = [
  {
    id: 'front',
    label: 'Chính diện',
    position: { x: 0.0, y: 7.3, z: 30.2 },
    target: { x: 0.0, y: 6.55, z: 0.0 },
  },
  {
    id: 'angle',
    label: 'Góc 3/4',
    position: { x: 11.5, y: 8.2, z: 27.6 },
    target: { x: 0.0, y: 6.55, z: 0.0 },
  },
  {
    id: 'stomach',
    label: 'Soi dạ dày',
    position: { x: 1.5, y: 7.6, z: 9.2 },
    target: { x: 0.65, y: 7.3, z: 0.3 },
  },
  {
    id: 'intestines',
    label: 'Soi ruột',
    position: { x: 0.0, y: 3.9, z: 11.8 },
    target: { x: 0.0, y: 3.7, z: 0.25 },
  },
] as const;

export function getDigestiveOrganById(id: DigestiveOrganId): DigestiveOrganInfo {
  const found = DIGESTIVE_ORGANS.find((o) => o.id === id);
  if (!found) {
    throw new Error(`Không tìm thấy cơ quan tiêu hóa: ${id}`);
  }
  return found;
}

export function getPathwayStageById(id: DigestivePathwayId): PathwayStageInfo {
  const found = PATHWAY_STAGES.find((s) => s.id === id);
  if (!found) {
    throw new Error(`Không tìm thấy giai đoạn tiêu hóa: ${id}`);
  }
  return found;
}
