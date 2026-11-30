export type PartCategory = 'structure' | 'producer' | 'consumer' | 'decomposer' | 'connector';

export type LinkId = 'rice' | 'grasshopper' | 'frog' | 'snake' | 'eagle' | 'decomposers';

export type PartId =
  | 'part-1'
  | 'part-2'
  | 'part-3'
  | 'part-4'
  | 'part-5'
  | 'part-6'
  | 'part-7'
  | 'part-8'
  | 'part-9'
  | 'part-10';

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface StemPartInfo {
  id: PartId;
  stt: number;
  name: string;
  functionDesc: string;
  roleLabel: string;
  category: PartCategory;
  principleNote: string;
  cameraPos: Vec3Tuple;
  cameraTarget: Vec3Tuple;
}

export interface FoodChainLinkInfo {
  id: LinkId;
  slotIndex: number;
  partId: PartId;
  labelLine1: string;
  labelLine2?: string;
  displayName: string;
  trophicRole: string;
  practiceHint: string;
}

export interface EnergyFlowStep {
  index: number;
  id: string;
  shortLabel: string;
  title: string;
  narration: string;
  fromLink?: LinkId;
  toLink?: LinkId;
  arrowIndex?: number;
  isPhotosynthesis?: boolean;
  isCycleReturn?: boolean;
  cameraPos: Vec3Tuple;
  cameraTarget: Vec3Tuple;
}

export interface CameraPreset {
  id: 'front' | 'angle' | 'top' | 'closeup-decomposers';
  label: string;
  position: Vec3Tuple;
  target: Vec3Tuple;
}

export const WORLD_LAYOUT = {
  boxWidth: 18.2,
  boxDepth: 5.4,
  wallThickness: 0.18,
  baseHeight: 0.2,
  floorY: 0.215,
  backWallHeight: 4.65,
  frontRimHeight: 0.36,
  standWidth: 2.05,
  standHeight: 0.26,
  standDepth: 1.95,
  organismBaseY: 0.475,
  slotZ: 0.45,
  stagingZ: 3.85,
  slotX: [-7.0, -4.2, -1.4, 1.4, 4.2, 7.0] as const,
  arrowX: [-5.6, -2.8, 0.0, 2.8, 5.6] as const,
  arrowY: 0.22,
} as const;

export const STEM_PARTS: readonly StemPartInfo[] = [
  {
    id: 'part-1',
    stt: 1,
    name: 'Khung và đế sa bàn bằng bìa cứng',
    functionDesc: 'Nâng đỡ toàn bộ mô hình và tạo mặt phẳng để sắp xếp các mắt xích.',
    roleLabel: 'Kết cấu sa bàn',
    category: 'structure',
    principleNote:
      'Khung hộp bìa các-tông vát chéo hai bên giúp người học quan sát toàn cảnh từ chính diện và hai góc nghiêng, đồng thời giữ 6 đế mắt xích và 5 mũi tên ổn định trên mặt phẳng.',
    cameraPos: { x: 8.4, y: 6.8, z: 16.4 },
    cameraTarget: { x: 0, y: 1.6, z: 0 },
  },
  {
    id: 'part-2',
    stt: 2,
    name: 'Phông nền đồng lúa gồm bờ cỏ, mương nước và bảng tên',
    functionDesc: 'Thể hiện môi trường sống và giới thiệu chủ đề của sản phẩm.',
    roleLabel: 'Bối cảnh sinh thái',
    category: 'structure',
    principleNote:
      'Bầu trời xanh, bụi cây, bờ cỏ và mương nước tái hiện hệ sinh thái đồng lúa đặc trưng — nơi cung cấp ánh sáng, nước và chất khoáng cho chuỗi thức ăn hoạt động.',
    cameraPos: { x: -3.2, y: 4.4, z: 13.8 },
    cameraTarget: { x: 0, y: 2.2, z: -1.4 },
  },
  {
    id: 'part-3',
    stt: 3,
    name: 'Mô hình cây lúa bằng giấy màu',
    functionDesc:
      'Đại diện cho sinh vật sản xuất. Cây lúa dùng năng lượng ánh sáng để tạo chất hữu cơ qua quá trình quang hợp.',
    roleLabel: 'Sinh vật sản xuất',
    category: 'producer',
    principleNote:
      'Cây lúa hấp thụ năng lượng ánh sáng mặt trời để quang hợp và hấp thụ chất khoáng từ đất qua rễ. Đây là mắt xích khởi đầu tích lũy năng lượng cho toàn bộ chuỗi thức ăn.',
    cameraPos: { x: -7.0, y: 2.9, z: 5.2 },
    cameraTarget: { x: -7.0, y: 1.45, z: 0.45 },
  },
  {
    id: 'part-4',
    stt: 4,
    name: 'Mô hình châu chấu',
    functionDesc: 'Đại diện cho sinh vật tiêu thụ bậc 1. Châu chấu ăn lá lúa.',
    roleLabel: 'Sinh vật tiêu thụ bậc 1',
    category: 'consumer',
    principleNote:
      'Khi châu chấu ăn lá lúa, một phần năng lượng tích lũy trong chất hữu cơ của cây lúa được truyền sang cơ thể châu chấu.',
    cameraPos: { x: -4.2, y: 2.35, z: 4.4 },
    cameraTarget: { x: -4.2, y: 1.0, z: 0.55 },
  },
  {
    id: 'part-5',
    stt: 5,
    name: 'Mô hình ếch',
    functionDesc: 'Đại diện cho sinh vật tiêu thụ bậc 2. Ếch ăn châu chấu.',
    roleLabel: 'Sinh vật tiêu thụ bậc 2',
    category: 'consumer',
    principleNote:
      'Ếch săn châu chấu trên đồng lúa, tiếp nhận dòng năng lượng từ sinh vật tiêu thụ bậc 1 để sinh trưởng và hoạt động.',
    cameraPos: { x: -1.4, y: 2.4, z: 4.35 },
    cameraTarget: { x: -1.4, y: 1.05, z: 0.55 },
  },
  {
    id: 'part-6',
    stt: 6,
    name: 'Mô hình rắn',
    functionDesc: 'Đại diện cho sinh vật tiêu thụ bậc 3. Rắn ăn ếch.',
    roleLabel: 'Sinh vật tiêu thụ bậc 3',
    category: 'consumer',
    principleNote:
      'Rắn ăn ếch để lấy năng lượng và vật chất, đóng vai trò mắt xích tiêu thụ bậc 3 giữ cân bằng quần thể ếch trên đồng ruộng.',
    cameraPos: { x: 1.4, y: 2.45, z: 4.4 },
    cameraTarget: { x: 1.4, y: 1.05, z: 0.55 },
  },
  {
    id: 'part-7',
    stt: 7,
    name: 'Mô hình đại bàng',
    functionDesc: 'Đại diện cho sinh vật tiêu thụ bậc 4. Đại bàng săn rắn làm thức ăn.',
    roleLabel: 'Sinh vật tiêu thụ bậc 4',
    category: 'consumer',
    principleNote:
      'Đại bàng là động vật ăn thịt bậc cao săn rắn làm thức ăn, nhận phần năng lượng còn lại qua các bậc dinh dưỡng trước đó.',
    cameraPos: { x: 4.2, y: 2.7, z: 4.9 },
    cameraTarget: { x: 4.2, y: 1.25, z: 0.55 },
  },
  {
    id: 'part-8',
    stt: 8,
    name: 'Hình phóng to vi khuẩn và nấm',
    functionDesc:
      'Đại diện cho sinh vật phân giải. Vi khuẩn và nấm phân giải xác sinh vật, được minh họa ở đây bằng xác đại bàng.',
    roleLabel: 'Sinh vật phân giải',
    category: 'decomposer',
    principleNote:
      'Kính lúp phóng đại vi khuẩn và nấm đang phân giải lông vũ, lá khô và xác đại bàng, giải phóng chất khoáng vào đất để rễ lúa hấp thụ tiếp tục sinh trưởng.',
    cameraPos: { x: 7.0, y: 2.95, z: 5.0 },
    cameraTarget: { x: 7.0, y: 1.45, z: 0.5 },
  },
  {
    id: 'part-9',
    stt: 9,
    name: 'Sáu đế nhỏ có nhãn tên',
    functionDesc: 'Giúp từng mô hình đứng vững, dễ nhận biết và có thể di chuyển khi thực hành.',
    roleLabel: 'Đế mô-đun thực hành',
    category: 'structure',
    principleNote:
      'Mỗi mắt xích được gắn trên đế bìa các-tông hai lớp có nhãn tên màu vàng rõ nét, cho phép học sinh tháo lắp, hoán đổi vị trí khi thực hành.',
    cameraPos: { x: 0.0, y: 2.6, z: 9.2 },
    cameraTarget: { x: 0.0, y: 0.45, z: 1.2 },
  },
  {
    id: 'part-10',
    stt: 10,
    name: 'Năm mũi tên màu cam',
    functionDesc: 'Nối sáu mắt xích và chỉ chiều truyền năng lượng trong chuỗi thức ăn.',
    roleLabel: 'Chỉ dẫn dòng năng lượng',
    category: 'connector',
    principleNote:
      'Mỗi mũi tên màu cam đi từ sinh vật được dùng làm thức ăn sang sinh vật sử dụng nguồn thức ăn đó; mũi tên cuối chỉ quá trình phân giải xác đại bàng.',
    cameraPos: { x: 0.0, y: 3.4, z: 10.6 },
    cameraTarget: { x: 0.0, y: 0.65, z: 0.55 },
  },
] as const;

export const FOOD_CHAIN_LINKS: readonly FoodChainLinkInfo[] = [
  {
    id: 'rice',
    slotIndex: 0,
    partId: 'part-3',
    labelLine1: 'Cây lúa',
    displayName: 'Cây lúa',
    trophicRole: 'Sinh vật sản xuất',
    practiceHint:
      'Chuỗi thức ăn bắt đầu từ sinh vật sản xuất có khả năng tự quang hợp tạo chất hữu cơ.',
  },
  {
    id: 'grasshopper',
    slotIndex: 1,
    partId: 'part-4',
    labelLine1: 'Châu chấu',
    displayName: 'Châu chấu',
    trophicRole: 'Sinh vật tiêu thụ bậc 1',
    practiceHint: 'Sinh vật ăn lá lúa trực tiếp là sinh vật tiêu thụ bậc 1.',
  },
  {
    id: 'frog',
    slotIndex: 2,
    partId: 'part-5',
    labelLine1: 'Ếch',
    displayName: 'Ếch',
    trophicRole: 'Sinh vật tiêu thụ bậc 2',
    practiceHint:
      'Loài động vật lưỡng cư bắt châu chấu trên đồng lúa đứng ở vị trí tiêu thụ bậc 2.',
  },
  {
    id: 'snake',
    slotIndex: 3,
    partId: 'part-6',
    labelLine1: 'Rắn',
    displayName: 'Rắn',
    trophicRole: 'Sinh vật tiêu thụ bậc 3',
    practiceHint: 'Loài bò sát săn ếch làm thức ăn là sinh vật tiêu thụ bậc 3.',
  },
  {
    id: 'eagle',
    slotIndex: 4,
    partId: 'part-7',
    labelLine1: 'Đại bàng',
    displayName: 'Đại bàng',
    trophicRole: 'Sinh vật tiêu thụ bậc 4',
    practiceHint: 'Loài chim săn mồi săn rắn đứng ở bậc tiêu thụ cao nhất trong chuỗi này.',
  },
  {
    id: 'decomposers',
    slotIndex: 5,
    partId: 'part-8',
    labelLine1: 'Vi sinh vật',
    labelLine2: 'Phân giải xác đại bàng',
    displayName: 'Vi sinh vật phân giải',
    trophicRole: 'Sinh vật phân giải',
    practiceHint: 'Cuối chuỗi là vi khuẩn và nấm phân giải xác đại bàng để trả chất khoáng về đất.',
  },
] as const;

export const ENERGY_FLOW_STEPS: readonly EnergyFlowStep[] = [
  {
    index: 0,
    id: 'photosynthesis',
    shortLabel: 'Ánh sáng → Lúa',
    title: '1. Quang hợp ở sinh vật sản xuất',
    narration:
      'Cây lúa hấp thụ năng lượng ánh sáng mặt trời qua lá xanh để quang hợp, tạo chất hữu cơ tích lũy trong thân và hạt lúa.',
    toLink: 'rice',
    isPhotosynthesis: true,
    cameraPos: { x: -5.4, y: 3.4, z: 7.4 },
    cameraTarget: { x: -6.8, y: 1.5, z: 0.45 },
  },
  {
    index: 1,
    id: 'rice-to-grasshopper',
    shortLabel: 'Lúa → Châu chấu',
    title: '2. Truyền năng lượng sang tiêu thụ bậc 1',
    narration:
      'Khi châu chấu ăn lá lúa, một phần năng lượng tích lũy trong cây được truyền sang châu chấu theo chiều mũi tên màu cam đầu tiên.',
    fromLink: 'rice',
    toLink: 'grasshopper',
    arrowIndex: 0,
    cameraPos: { x: -5.6, y: 3.1, z: 7.2 },
    cameraTarget: { x: -5.6, y: 1.0, z: 0.5 },
  },
  {
    index: 2,
    id: 'grasshopper-to-frog',
    shortLabel: 'Châu chấu → Ếch',
    title: '3. Truyền năng lượng sang tiêu thụ bậc 2',
    narration:
      'Ếch ăn châu chấu. Năng lượng tiếp tục truyền từ sinh vật làm thức ăn (châu chấu) sang sinh vật sử dụng thức ăn (ếch).',
    fromLink: 'grasshopper',
    toLink: 'frog',
    arrowIndex: 1,
    cameraPos: { x: -2.8, y: 3.1, z: 7.0 },
    cameraTarget: { x: -2.8, y: 1.0, z: 0.5 },
  },
  {
    index: 3,
    id: 'frog-to-snake',
    shortLabel: 'Ếch → Rắn',
    title: '4. Truyền năng lượng sang tiêu thụ bậc 3',
    narration:
      'Rắn ăn ếch. Mũi tên màu cam thứ ba nối từ ếch sang rắn thể hiện chiều truyền năng lượng lên bậc dinh dưỡng tiếp theo.',
    fromLink: 'frog',
    toLink: 'snake',
    arrowIndex: 2,
    cameraPos: { x: 0.0, y: 3.1, z: 7.0 },
    cameraTarget: { x: 0.0, y: 1.0, z: 0.5 },
  },
  {
    index: 4,
    id: 'snake-to-eagle',
    shortLabel: 'Rắn → Đại bàng',
    title: '5. Truyền năng lượng sang tiêu thụ bậc 4',
    narration:
      'Đại bàng săn rắn làm thức ăn, nhận năng lượng truyền từ rắn qua mũi tên màu cam thứ tư.',
    fromLink: 'snake',
    toLink: 'eagle',
    arrowIndex: 3,
    cameraPos: { x: 2.8, y: 3.25, z: 7.4 },
    cameraTarget: { x: 2.8, y: 1.15, z: 0.5 },
  },
  {
    index: 5,
    id: 'decomposition-cycle',
    shortLabel: 'Phân giải & Tuần hoàn',
    title: '6. Phân giải xác sinh vật và tuần hoàn vật chất',
    narration:
      'Mũi tên cuối chỉ điều xảy ra sau khi đại bàng chết: vi khuẩn và nấm phân giải xác đại bàng, giải phóng chất khoáng vào đất để rễ lúa hấp thụ và tiếp tục sinh trưởng.',
    fromLink: 'eagle',
    toLink: 'decomposers',
    arrowIndex: 4,
    isCycleReturn: true,
    cameraPos: { x: 0.8, y: 5.5, z: 16.5 },
    cameraTarget: { x: 0.0, y: 1.5, z: 0.3 },
  },
] as const;

export const CAMERA_PRESETS: readonly CameraPreset[] = [
  {
    id: 'front',
    label: 'Chính diện',
    position: { x: 0, y: 6.3, z: 18.4 },
    target: { x: 0, y: 1.65, z: 0 },
  },
  {
    id: 'angle',
    label: 'Góc 3/4',
    position: { x: 10.6, y: 6.4, z: 15.2 },
    target: { x: 0.2, y: 1.55, z: 0 },
  },
  {
    id: 'top',
    label: 'Trên cao',
    position: { x: 0, y: 16.2, z: 6.8 },
    target: { x: 0, y: 0.4, z: 0.4 },
  },
  {
    id: 'closeup-decomposers',
    label: 'Soi kính lúp',
    position: { x: 7.0, y: 3.1, z: 5.1 },
    target: { x: 7.0, y: 1.45, z: 0.45 },
  },
] as const;

export function getStemPartById(id: PartId): StemPartInfo {
  const found = STEM_PARTS.find((part) => part.id === id);
  if (!found) {
    throw new Error(`Không tìm thấy bộ phận với mã: ${id}`);
  }
  return found;
}

export function getLinkById(id: LinkId): FoodChainLinkInfo {
  const found = FOOD_CHAIN_LINKS.find((link) => link.id === id);
  if (!found) {
    throw new Error(`Không tìm thấy mắt xích với mã: ${id}`);
  }
  return found;
}
