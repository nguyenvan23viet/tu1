export type BachDangPartId =
  | 'base-frame'
  | 'river-stakes'
  | 'mangrove-ambush'
  | 'ngo-quyen-fleet'
  | 'nam-han-fleet'
  | 'backdrop-fortress';

export interface BachDangVec3 {
  x: number;
  y: number;
  z: number;
}

export interface BachDangCameraPose {
  position: BachDangVec3;
  target: BachDangVec3;
}

export interface BachDangCameraPreset extends BachDangCameraPose {
  id: string;
  label: string;
}

export interface BachDangPartInfo {
  id: BachDangPartId;
  name: string;
  shortLabel: string;
  roleTag: string;
  materials: string;
  tacticalRole: string;
  stemPrinciple: string;
  accentHex: string;
  focusCamera: BachDangCameraPose;
}

export interface BachDangPhase {
  id: string;
  phaseNumber: number;
  title: string;
  tacticalTag: string;
  targetTide: number;
  summary: string;
  highlightParts: readonly BachDangPartId[];
  camera: BachDangCameraPose;
}

export interface BachDangLabelSpec {
  id: string;
  text: string;
  partId: BachDangPartId;
  position: BachDangVec3;
  width: number;
  height: number;
  poleHeight: number;
}

export interface BachDangQuizQuestion {
  id: string;
  prompt: string;
  correctPartId: BachDangPartId;
  hint: string;
  explanation: string;
}

export const BACH_DANG_PARTS: readonly BachDangPartInfo[] = [
  {
    id: 'base-frame',
    name: 'Đế gỗ viền củi khô & Bảng tên “Nước rút, địch tan”',
    shortLabel: 'Đế gỗ & bảng tên',
    roleTag: 'Nền tảng & Chú thích',
    materials:
      'Tấm ván gỗ chắc chắn, cành gỗ/củi khô viền mép trước và bảng tên in chữ đậm dựng nghiêng.',
    tacticalRole:
      'Giới thiệu chủ đề “Mô hình STEM: Chiến thuật Trận Bạch Đằng (938) – Nước rút, địch tan” giúp người xem nhận diện ngay tinh thần trận đánh.',
    stemPrinciple:
      'Làm mặt đế phẳng có diện tích tiếp xúc rộng, giữ thăng bằng cho dòng sông trũng ở giữa và các cụm đồi – thuyền cao hai bên.',
    accentHex: '#b45309',
    focusCamera: {
      position: { x: 0.2, y: 4.3, z: 16.5 },
      target: { x: 0.0, y: 0.5, z: 2.2 },
    },
  },
  {
    id: 'river-stakes',
    name: 'Bãi cọc gỗ vót nhọn & Dòng chảy Sông Bạch Đằng',
    shortLabel: 'Bãi cọc & thủy triều',
    roleTag: 'Yếu tố STEM cốt lõi',
    materials:
      'Cọc gỗ vót nhọn đầu cắm nghiêng/thẳng trên lòng sông xanh có sóng nước mô phỏng thủy triều.',
    tacticalRole:
      'Tạo bãi chướng ngại vật ngầm dưới mặt nước khi triều cường; khi nước triều rút nhanh sẽ đâm thủng và mắc kẹt toàn bộ thuyền lớn của địch.',
    stemPrinciple:
      'Ứng dụng quy luật thủy triều lên – xuống tự nhiên kết hợp góc cắm cọc hướng nghiêng ngược chiều rút lui của địch để tăng lực cản va chạm.',
    accentHex: '#0284c7',
    focusCamera: {
      position: { x: -1.6, y: 4.8, z: 9.8 },
      target: { x: -1.4, y: 0.75, z: 1.8 },
    },
  },
  {
    id: 'mangrove-ambush',
    name: 'Hệ thống rừng sác (cây ngập mặn) & Quân mai phục hai bờ',
    shortLabel: 'Rừng sác mai phục',
    roleTag: 'Địa hình che chắn',
    materials:
      'Cây ngập mặn rễ chùm đặc trưng bằng đất nặn/giấy xanh cùng các chiến binh phục kích cầm giáo.',
    tacticalRole:
      'Che giấu lực lượng bộ binh mai phục sát hai bên bờ sông để bất ngờ ập ra đánh tạt sườn ngay khi thuyền Nam Hán sa cọc.',
    stemPrinciple:
      'Tận dụng cấu trúc rễ ngập mặn thích nghi vùng triều lên xuống và tạo ranh giới độ cao rõ ràng giữa bờ bãi và luồng lạch.',
    accentHex: '#15803d',
    focusCamera: {
      position: { x: -7.2, y: 5.1, z: 8.6 },
      target: { x: -4.8, y: 1.15, z: 0.2 },
    },
  },
  {
    id: 'ngo-quyen-fleet',
    name: 'Thuyền chiến nhẹ & Đội quân Ngô Quyền',
    shortLabel: 'Thuyền Ngô Quyền',
    roleTag: 'Lực lượng chủ công',
    materials:
      'Các thuyền gỗ nhỏ gọn mũi nhọn, khoang mái cong, cờ đỏ sao vàng và quân sĩ chèo thuyền chiến đấu.',
    tacticalRole:
      'Ban đầu dùng thuyền nhẹ mớn nước nông để khiêu chiến, nhử địch qua bãi cọc lúc triều lên, sau đó quay đầu tổng phản công khi triều xuống.',
    stemPrinciple:
      'Thuyền nhỏ có mớn nước nông và độ linh hoạt cao nên dễ dàng vượt qua khoảng trống an toàn giữa bãi cọc so với đại chiến hạm đáy sâu.',
    accentHex: '#dc2626',
    focusCamera: {
      position: { x: 1.4, y: 4.3, z: 9.6 },
      target: { x: 1.4, y: 0.75, z: 2.35 },
    },
  },
  {
    id: 'nam-han-fleet',
    name: 'Đoàn thuyền chiến quân Nam Hán (Lưu Hoằng Thao)',
    shortLabel: 'Hạm đội Nam Hán',
    roleTag: 'Lực lượng xâm lược',
    materials:
      'Ba chiến thuyền gỗ kích thước lớn, lầu thuyền cao, cờ HÁN – QUÂN NAM VIỆT và thủy binh địch.',
    tacticalRole:
      'Đoàn chiến hạm nặng do Lưu Hoằng Thao chỉ huy tiến sâu vào luồng bẫy và bị cọc gỗ xuyên thủng, nghiêng ngả, ùn tắc khi thủy triều rút.',
    stemPrinciple:
      'Thuyền chiến lớn có mớn nước sâu và quán tính lớn: khi thủy triều hạ, thân thuyền mất lực đẩy Ác-si-mét và đè mạnh xuống mũi cọc nhọn.',
    accentHex: '#991b1b',
    focusCamera: {
      position: { x: 2.1, y: 4.9, z: 8.1 },
      target: { x: 1.55, y: 1.25, z: -0.35 },
    },
  },
  {
    id: 'backdrop-fortress',
    name: 'Bối cảnh thành lũy, bờ phòng thủ & cửa sông phía sau',
    shortLabel: 'Bờ phòng thủ & phông',
    roleTag: 'Hậu phương & Bối cảnh',
    materials:
      'Bảng phông vẽ cảnh rừng sác – núi sông Bạch Đằng kết hợp hàng rào cọc gỗ thành lũy 3D phía phải.',
    tacticalRole:
      'Định vị không gian cửa sông rộng lớn và khu vực “Bờ phòng thủ” ngăn chặn đường thoát bộ của tàn quân Nam Hán.',
    stemPrinciple:
      'Tạo khung tham chiếu thị giác 2.5D liền mạch từ luồng sông cận cảnh ra cửa biển xa, tăng độ sâu không gian cho sa bàn.',
    accentHex: '#854d0e',
    focusCamera: {
      position: { x: 2.8, y: 5.5, z: 12.2 },
      target: { x: 2.4, y: 1.85, z: -2.4 },
    },
  },
] as const;

export const BACH_DANG_CAMERA_PRESETS: readonly BachDangCameraPreset[] = [
  {
    id: 'overview',
    label: 'Toàn cảnh',
    position: { x: 0.2, y: 7.5, z: 20.0 },
    target: { x: 0.0, y: 0.55, z: -0.2 },
  },
  {
    id: 'stakes',
    label: 'Bãi cọc ngầm',
    position: { x: -1.6, y: 4.8, z: 9.8 },
    target: { x: -1.4, y: 0.75, z: 1.8 },
  },
  {
    id: 'mangroves',
    label: 'Rừng sác mai phục',
    position: { x: -7.2, y: 5.1, z: 8.6 },
    target: { x: -4.8, y: 1.15, z: 0.2 },
  },
  {
    id: 'ngo-quyen',
    label: 'Thuyền Ngô Quyền',
    position: { x: 1.4, y: 4.3, z: 9.6 },
    target: { x: 1.4, y: 0.75, z: 2.35 },
  },
  {
    id: 'nam-han',
    label: 'Hạm đội Nam Hán',
    position: { x: 2.1, y: 4.9, z: 8.1 },
    target: { x: 1.55, y: 1.25, z: -0.35 },
  },
  {
    id: 'top-view',
    label: 'Nhìn từ trên',
    position: { x: 0.0, y: 16.5, z: 6.2 },
    target: { x: 0.0, y: 0.5, z: -0.2 },
  },
] as const;

export const BACH_DANG_PHASES: readonly BachDangPhase[] = [
  {
    id: 'phase-1-trap',
    phaseNumber: 1,
    title: 'Giai đoạn 1 – Bố trí trận địa và dụ địch',
    tacticalTag: 'Triều cường (100%) • Bãi cọc bị che kín',
    targetTide: 1.0,
    summary:
      'Quân Ngô Quyền bí mật đóng hàng cọc gỗ vót nhọn bịt sắt nơi hiểm yếu sông Bạch Đằng và phục kích kín trong rừng sác hai bên bờ khi triều cường lên cao che khuất bãi cọc.',
    highlightParts: ['river-stakes', 'mangrove-ambush'],
    camera: {
      position: { x: -1.8, y: 6.8, z: 15.8 },
      target: { x: -1.2, y: 0.9, z: 0.4 },
    },
  },
  {
    id: 'phase-2-lure',
    phaseNumber: 2,
    title: 'Giai đoạn 2 – Nhử quân Nam Hán vào luồng',
    tacticalTag: 'Nước còn đầy (92%) • Nhử thuyền địch vào bẫy',
    targetTide: 0.92,
    summary:
      'Thuyền chiến nhẹ của ta ra khiêu chiến rồi giả vờ rút lui qua vùng nước nông, nhử đoàn thuyền chiến lớn của Lưu Hoằng Thao tiến sâu vượt qua bãi cọc khi nước còn đầy.',
    highlightParts: ['ngo-quyen-fleet', 'nam-han-fleet'],
    camera: {
      position: { x: 1.8, y: 6.2, z: 14.8 },
      target: { x: 0.8, y: 1.0, z: 0.6 },
    },
  },
  {
    id: 'phase-3-ebb-counterattack',
    phaseNumber: 3,
    title: 'Giai đoạn 3 – Thủy triều rút và tổng phản công',
    tacticalTag: 'Thủy triều rút kiệt (4%) • Cọc lộ, địch tan',
    targetTide: 0.04,
    summary:
      'Nước triều rút nhanh để lộ hàng trăm mũi cọc nhọn. Chiến thuyền Nam Hán lao vào cọc nghiêng đổ, ùn ứ; quân Ngô Quyền từ đường thủy, bờ bãi và rừng sác đồng loạt tổng công kích.',
    highlightParts: ['river-stakes', 'nam-han-fleet', 'ngo-quyen-fleet', 'mangrove-ambush'],
    camera: {
      position: { x: 0.4, y: 6.9, z: 17.5 },
      target: { x: 0.2, y: 0.8, z: 0.2 },
    },
  },
] as const;

export const BACH_DANG_LABELS: readonly BachDangLabelSpec[] = [
  {
    id: 'coc-go-ngam',
    text: 'CỌC GỖ NGẦM',
    partId: 'river-stakes',
    position: { x: -5.45, y: 0.72, z: 3.72 },
    width: 1.65,
    height: 0.46,
    poleHeight: 0.48,
  },
  {
    id: 'bai-coc-lo-dien',
    text: 'BÃI CỌC LỘ DIỆN',
    partId: 'river-stakes',
    position: { x: -4.4, y: 1.15, z: 1.15 },
    width: 1.85,
    height: 0.46,
    poleHeight: 0.65,
  },
  {
    id: 'thuy-trieu-xuong',
    text: 'THỦY TRIỀU XUỐNG',
    partId: 'river-stakes',
    position: { x: -1.45, y: 2.38, z: -2.45 },
    width: 1.95,
    height: 0.46,
    poleHeight: 1.15,
  },
  {
    id: 'thuyen-ngo-quyen',
    text: 'THUYỀN NGÔ QUYỀN',
    partId: 'ngo-quyen-fleet',
    position: { x: -0.45, y: 0.78, z: 2.25 },
    width: 2.05,
    height: 0.46,
    poleHeight: 0.35,
  },
  {
    id: 'luu-hoang-thao',
    text: 'LƯU HOẰNG THAO',
    partId: 'nam-han-fleet',
    position: { x: 2.15, y: 1.98, z: 1.38 },
    width: 1.85,
    height: 0.46,
    poleHeight: 0.48,
  },
  {
    id: 'bo-phong-thu',
    text: 'BỜ PHÒNG THỦ',
    partId: 'backdrop-fortress',
    position: { x: 4.55, y: 2.25, z: -2.65 },
    width: 1.72,
    height: 0.46,
    poleHeight: 0.75,
  },
  {
    id: 'quan-mai-phuc',
    text: 'QUÂN MAI PHỤC TẤN CÔNG',
    partId: 'mangrove-ambush',
    position: { x: 6.1, y: 1.12, z: 3.42 },
    width: 2.35,
    height: 0.54,
    poleHeight: 0.58,
  },
] as const;

export const BACH_DANG_QUIZ_QUESTIONS: readonly BachDangQuizQuestion[] = [
  {
    id: 'bd-q1-stakes',
    prompt: 'Yếu tố thiên nhiên kết hợp bẫy kỹ thuật nào quyết định thắng lợi của Trận Bạch Đằng?',
    correctPartId: 'river-stakes',
    hint: 'Tìm khu vực có hàng cọc gỗ nhọn ẩn dưới dòng sông khi triều cường và lộ ra khi nước rút.',
    explanation:
      'Bãi cọc gỗ vót nhọn đóng trên sông Bạch Đằng tận dụng quy luật thủy triều lên – xuống để che giấu bẫy trước khi đâm thủng thuyền địch.',
  },
  {
    id: 'bd-q2-ambush',
    prompt:
      'Lực lượng quân ta bí mật phục kích chờ thời cơ tổng tấn công ở địa hình nào hai bên bờ?',
    correctPartId: 'mangrove-ambush',
    hint: 'Bấm vào các cụm cây rễ chùm mọc hai bên bờ sông trên sa bàn.',
    explanation:
      'Hệ thống rừng sác (rừng ngập mặn) rậm rạp hai bên bờ là nơi hoàn hảo để che giấu quân mai phục sát mặt nước.',
  },
  {
    id: 'bd-q3-decoy',
    prompt:
      'Bộ phận nào dùng thuyền nhẹ mớn nước nông ra khiêu chiến rồi nhử địch vào vùng bẫy cọc?',
    correctPartId: 'ngo-quyen-fleet',
    hint: 'Quan sát các thuyền chiến nhỏ treo cờ đỏ sao vàng di chuyển ở tuyến trước.',
    explanation:
      'Thuyền chiến nhẹ của Ngô Quyền linh hoạt lướt qua kẽ cọc lúc triều còn cao để nhử đại hạm đội địch đuổi theo.',
  },
  {
    id: 'bd-q4-enemy',
    prompt:
      'Hãy bấm vào đoàn chiến thuyền đáy sâu do Lưu Hoằng Thao chỉ huy bị sa cọc khi triều rút.',
    correctPartId: 'nam-han-fleet',
    hint: 'Các con thuyền gỗ lớn treo cờ HÁN và QUÂN NAM VIỆT ở khu vực giữa và phải.',
    explanation:
      'Do kích thước nặng và mớn nước sâu, hạm đội quân Nam Hán không thể quay đầu khi nước rút nhanh và bị bãi cọc xé nát đội hình.',
  },
  {
    id: 'bd-q5-fort',
    prompt: 'Cụm chi tiết nào thể hiện tuyến phòng thủ phía sau cùng toàn cảnh cửa sông Bạch Đằng?',
    correctPartId: 'backdrop-fortress',
    hint: 'Quan sát hàng rào gỗ trên gò đất phía sau bên phải và tấm phông vẽ cửa sông.',
    explanation:
      'Bờ phòng thủ cùng phông nền núi sông phía sau giúp hoàn chỉnh thế trận khép kín đường rút của quân địch.',
  },
  {
    id: 'bd-q6-base',
    prompt:
      'Bộ phận nào nâng đỡ ổn định toàn bộ dòng sông trũng, rừng sác và mang bảng tên “Nước rút, địch tan”?',
    correctPartId: 'base-frame',
    hint: 'Bấm vào phần đế gỗ viền củi khô hoặc tấm bảng tên màu trắng ở mặt trước.',
    explanation:
      'Đế gỗ phẳng viền gỗ tự nhiên giữ trọng tâm ổn định cho sa bàn khi trưng bày và giúp học sinh đọc ngay chủ đề dự án.',
  },
] as const;

export function getBachDangPartById(partId: BachDangPartId): BachDangPartInfo {
  const found = BACH_DANG_PARTS.find((p) => p.id === partId);
  if (!found) {
    throw new Error(`Không tìm thấy bộ phận sa bàn Bạch Đằng: ${partId}`);
  }
  return found;
}

export function getBachDangPhase(phaseIndex: number): BachDangPhase {
  const clamped = Math.max(0, Math.min(BACH_DANG_PHASES.length - 1, phaseIndex));
  return BACH_DANG_PHASES[clamped];
}
