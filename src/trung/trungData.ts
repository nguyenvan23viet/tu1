export type TrungPartId =
  | 'base-frame'
  | 'backdrop-board'
  | 'terrain-hills'
  | 'river-fields'
  | 'hai-ba-trung'
  | 'rebel-army'
  | 'han-fortress';

export interface TrungVec3 {
  x: number;
  y: number;
  z: number;
}

export interface TrungCameraPose {
  position: TrungVec3;
  target: TrungVec3;
}

export interface TrungCameraPreset extends TrungCameraPose {
  id: string;
  label: string;
}

export interface TrungPartInfo {
  id: TrungPartId;
  name: string;
  shortLabel: string;
  groupLabel: string;
  elevationTier: string;
  materials: string;
  historicalRole: string;
  stemMeaning: string;
  accentHex: string;
  focusCamera: TrungCameraPose;
}

export type TrungRouteKind =
  'river-gather' | 'hill-command' | 'hill-charge' | 'river-support' | 'fort-assault';

export interface TrungBattleStep {
  id: string;
  stepNumber: number;
  title: string;
  tacticalTag: string;
  summary: string;
  highlightParts: readonly TrungPartId[];
  camera: TrungCameraPose;
  routeKind: TrungRouteKind;
}

export interface TrungStemPrinciple {
  id: 'tier-layout' | 'gravity-balance';
  title: string;
  badge: string;
  summary: string;
  highlights: readonly string[];
}

export interface TrungGravityAnchor {
  id: string;
  label: string;
  partId: TrungPartId;
  position: TrungVec3;
  topY: number;
  radius: number;
  colorHex: number;
  note: string;
}

export interface TrungQuizQuestion {
  id: string;
  prompt: string;
  correctPartId: TrungPartId;
  hint: string;
  explanation: string;
}

export const TRUNG_PARTS: readonly TrungPartInfo[] = [
  {
    id: 'base-frame',
    name: 'Đế gỗ/ván ép & Bảng chú thích mặt trước',
    shortLabel: 'Đế & bảng tên',
    groupLabel: 'Khung & nền kết cấu',
    elevationTier: 'Tầng 0 • Mặt đế phẳng chịu lực',
    materials: 'Tấm ván ép/gỗ dày, giấy in thông tin dự án và nhóm tác giả dán viền trước.',
    historicalRole:
      'Giới thiệu chủ đề “Mô hình STEM – Cuộc khởi nghĩa Hai Bà Trưng (40–43 SCN)”, nhóm học sinh thực hiện và hai lực lượng đối lập: Đội quân Vệ quốc – Quân Hán xâm lược.',
    stemMeaning:
      'Làm mặt phẳng tham chiếu vững chắc, phân bổ tải trọng và giữ thăng bằng cho toàn bộ khối đồi cao, tượng voi và thành lũy khi trưng bày hoặc di chuyển.',
    accentHex: '#b45309',
    focusCamera: {
      position: { x: 0.4, y: 4.1, z: 16.2 },
      target: { x: 0.0, y: 0.6, z: 2.2 },
    },
  },
  {
    id: 'backdrop-board',
    name: 'Bảng nền lịch sử Sông Hát Giang – Thành Mê Linh',
    shortLabel: 'Bảng nền lịch sử',
    groupLabel: 'Phông bối cảnh',
    elevationTier: 'Phông đứng neo cố định mép sau',
    materials: 'Bảng lớp học nền xanh rêu vẽ phấn địa danh, sông ngòi, núi đồi và khung viền nhôm.',
    historicalRole:
      'Xác định không gian lịch sử trọng điểm nơi Hai Bà Trưng tế cờ khởi nghĩa bên sông Hát Giang và tiến đánh Thành Mê Linh.',
    stemMeaning:
      'Tạo phông bối cảnh địa lý 2.5D giúp người học đọc nhanh mối liên hệ giữa địa hình thực tế trên sa bàn với bản đồ hành quân.',
    accentHex: '#1e5b3f',
    focusCamera: {
      position: { x: -0.2, y: 4.9, z: 12.6 },
      target: { x: -0.2, y: 3.4, z: -3.2 },
    },
  },
  {
    id: 'terrain-hills',
    name: 'Địa hình đồi gò phủ rêu & cây cối thủ công',
    shortLabel: 'Đồi gò & cây xanh',
    groupLabel: 'Cảnh quan đắp nổi',
    elevationTier: 'Tầng 2–3 • Khối đồi đắp nổi & tán cây',
    materials: 'Đất nặn/xốp tạo hình phân tầng, phủ rêu xanh, đá sỏi, cây lá rậm và cây dừa giấy.',
    historicalRole:
      'Tái hiện vùng gò đồi trung du và dải rừng ven đồng bằng tạo chiều sâu chiến trường cổ.',
    stemMeaning:
      'Sử dụng chênh lệch độ cao hình học để tách rõ tuyến chỉ huy trên cao, sườn dốc xung phong và thung lũng thấp phía trước.',
    accentHex: '#2f8540',
    focusCamera: {
      position: { x: -7.8, y: 6.4, z: 11.2 },
      target: { x: -1.8, y: 1.5, z: -0.6 },
    },
  },
  {
    id: 'river-fields',
    name: 'Sông Hát Giang, thuyền buồm, bè tre & ruộng đồng',
    shortLabel: 'Sông Hát & ruộng lúa',
    groupLabel: 'Mặt nước & đồng bằng',
    elevationTier: 'Tầng 1 • Mặt sông & ruộng bậc thấp',
    materials:
      'Giấy màu xanh bóng vẽ sóng trắng, 3 thuyền buồm gấp giấy, bè tre ghép ống và khóm lúa vàng xanh.',
    historicalRole:
      'Thể hiện vùng sông Hát Giang tấp nập thuyền bè tiếp ứng lương thảo, quân sĩ vượt sông bên cạnh ruộng đồng dân cư Giao Chỉ.',
    stemMeaning:
      'Định hình vùng trũng có cao độ thấp nhất trên sa bàn, đối chiếu trực quan độ cao giữa thủy lộ tiếp tế và tuyến công thành đường bộ.',
    accentHex: '#0284c7',
    focusCamera: {
      position: { x: 4.8, y: 4.5, z: 10.6 },
      target: { x: 2.9, y: 0.45, z: 2.4 },
    },
  },
  {
    id: 'hai-ba-trung',
    name: 'Hai Bà Trưng cưỡi voi chiến trên gò cao',
    shortLabel: 'Hai Bà Trưng',
    groupLabel: 'Điểm nhấn trung tâm',
    elevationTier: 'Tầng 3 • Đỉnh gò trung tâm',
    materials:
      'Tượng đất nặn tạo hình Hai Bà Trưng áo giáp vàng – xanh đỏ, áo choàng bay và hai voi chiến phủ thảm đỏ.',
    historicalRole:
      'Khắc họa khí phách uy nghi của Trưng Trắc và Trưng Nhị phất cao ngọn giáo và thanh gươm chỉ huy nghĩa quân đánh đuổi quân Hán.',
    stemMeaning:
      'Cụm khối nặng và cao nhất được đặt trên đỉnh gò rộng, có trọng tâm rơi thẳng vào vùng lõi đế để đảm bảo cân bằng tĩnh.',
    accentHex: '#dc2626',
    focusCamera: {
      position: { x: -1.1, y: 4.6, z: 6.4 },
      target: { x: -0.1, y: 2.35, z: -0.3 },
    },
  },
  {
    id: 'rebel-army',
    name: 'Đội quân khởi nghĩa Vệ quốc',
    shortLabel: 'Quân khởi nghĩa',
    groupLabel: 'Tuyến tiến công',
    elevationTier: 'Tầng 2 • Sườn đồi & bờ sông phía trái',
    materials:
      'Các tượng lính đất nặn cầm giáo tre, mũ khăn truyền thống cùng 3 lá cờ vuông đỏ viền vàng.',
    historicalRole:
      'Thể hiện hàng ngũ nghĩa quân đồng lòng từ chân đồi và bến sông tiến lên theo hiệu lệnh của Hai Bà Trưng.',
    stemMeaning:
      'Phân bố theo hướng dốc từ thấp lên trung tâm giúp mắt người xem tự nhiên theo dõi chiều tấn công hướng sang thành địch.',
    accentHex: '#ea580c',
    focusCamera: {
      position: { x: -6.4, y: 4.4, z: 8.8 },
      target: { x: -4.2, y: 1.0, z: 1.1 },
    },
  },
  {
    id: 'han-fortress',
    name: 'Thành lũy & Quân Hán phòng thủ',
    shortLabel: 'Thành lũy quân Hán',
    groupLabel: 'Tuyến phòng thủ đối diện',
    elevationTier: 'Tầng 2 • Khu vực phòng thủ bên phải',
    materials:
      'Bìa carton sóng tạo tường thành có lỗ châu mai, biển chữ HÁN đỏ, cờ sao vàng, quân mang khiên và voi chiến đen.',
    historicalRole:
      'Biểu thị đồn lũy và lực lượng phòng ngự đối phương đặt ở phía đối diện nhằm làm nổi bật thế đối đầu trực diện.',
    stemMeaning:
      'Khối hộp thành lũy rỗng nhẹ kết hợp voi chiến đặt trên nền phẳng bên phải giúp cân đối khối lượng hai nửa sa bàn.',
    accentHex: '#7c2d12',
    focusCamera: {
      position: { x: 6.6, y: 4.8, z: 8.9 },
      target: { x: 4.3, y: 1.5, z: -0.6 },
    },
  },
] as const;

export const TRUNG_CAMERA_PRESETS: readonly TrungCameraPreset[] = [
  {
    id: 'overview',
    label: 'Toàn cảnh',
    position: { x: 0.1, y: 7.4, z: 19.6 },
    target: { x: 0.0, y: 0.65, z: -0.2 },
  },
  {
    id: 'hai-ba-trung',
    label: 'Hai Bà Trưng',
    position: { x: -1.1, y: 4.6, z: 6.4 },
    target: { x: -0.1, y: 2.35, z: -0.3 },
  },
  {
    id: 'rebel-army',
    label: 'Quân khởi nghĩa',
    position: { x: -6.4, y: 4.4, z: 8.8 },
    target: { x: -4.2, y: 1.0, z: 1.1 },
  },
  {
    id: 'river-fields',
    label: 'Sông Hát Giang',
    position: { x: 4.8, y: 4.5, z: 10.6 },
    target: { x: 2.9, y: 0.45, z: 2.4 },
  },
  {
    id: 'han-fortress',
    label: 'Thành lũy quân Hán',
    position: { x: 6.6, y: 4.8, z: 8.9 },
    target: { x: 4.3, y: 1.5, z: -0.6 },
  },
  {
    id: 'top-view',
    label: 'Nhìn từ trên',
    position: { x: 0.0, y: 15.8, z: 6.2 },
    target: { x: 0.0, y: 0.8, z: -0.2 },
  },
] as const;

export const TRUNG_BATTLE_STEPS: readonly TrungBattleStep[] = [
  {
    id: 'step-1-hat-giang',
    stepNumber: 1,
    title: 'Hội quân bên Sông Hát Giang',
    tacticalTag: 'Tập hợp đường thủy – Tầng 1',
    summary:
      'Thuyền buồm và bè tre tập kết dọc sông Hát Giang phía trước sa bàn, đưa lực lượng và lương thảo từ vùng đồng bằng tiến vào bến đổ bộ.',
    highlightParts: ['river-fields', 'backdrop-board'],
    camera: {
      position: { x: 3.4, y: 4.7, z: 12.2 },
      target: { x: 1.8, y: 0.7, z: 2.3 },
    },
    routeKind: 'river-gather',
  },
  {
    id: 'step-2-command-hill',
    stepNumber: 2,
    title: 'Hai Bà Trưng hiệu triệu trên gò cao',
    tacticalTag: 'Chỉ huy trung tâm – Tầng 3',
    summary:
      'Trên đỉnh gò cao nhất, Trưng Trắc và Trưng Nhị cưỡi voi chiến vung giáo và gươm phát lệnh tiến công, làm tâm điểm quan sát toàn chiến trường.',
    highlightParts: ['hai-ba-trung', 'terrain-hills'],
    camera: {
      position: { x: -1.4, y: 4.8, z: 7.2 },
      target: { x: -0.1, y: 2.3, z: -0.3 },
    },
    routeKind: 'hill-command',
  },
  {
    id: 'step-3-hill-advance',
    stepNumber: 3,
    title: 'Đội quân Vệ quốc xung phong sườn đồi',
    tacticalTag: 'Mũi tiến công đường bộ – Tầng 2',
    summary:
      'Từ sườn đồi bên trái dưới ba lá cờ hiệu đỏ vàng, đội quân khởi nghĩa tiến lên theo đội hình bậc thang hướng thẳng sang phía Đông.',
    highlightParts: ['rebel-army', 'hai-ba-trung'],
    camera: {
      position: { x: -5.4, y: 5.0, z: 10.6 },
      target: { x: -2.0, y: 1.4, z: 0.4 },
    },
    routeKind: 'hill-charge',
  },
  {
    id: 'step-4-pincer-river',
    stepNumber: 4,
    title: 'Yểm trợ dọc bờ sông & ruộng đồng',
    tacticalTag: 'Hợp vây hai cánh – Tầng 1 & 2',
    summary:
      'Mũi quân ven sông vượt qua bè tre và cánh đồng lúa tiến sát khu vực quân Hán phòng ngự, khép chặt vòng vây từ phía trước.',
    highlightParts: ['river-fields', 'rebel-army'],
    camera: {
      position: { x: 1.6, y: 5.0, z: 11.4 },
      target: { x: 1.6, y: 0.85, z: 1.4 },
    },
    routeKind: 'river-support',
  },
  {
    id: 'step-5-me-linh-assault',
    stepNumber: 5,
    title: 'Công phá Thành lũy quân Hán',
    tacticalTag: 'Đối đầu trực diện – Tầng 2',
    summary:
      'Lực lượng khởi nghĩa đồng loạt áp sát pháo đài Thành Mê Linh có quân khiên giáo và voi chiến Hán trấn giữ ở khu vực đối diện.',
    highlightParts: ['han-fortress', 'hai-ba-trung', 'rebel-army'],
    camera: {
      position: { x: 4.8, y: 5.4, z: 11.6 },
      target: { x: 3.1, y: 1.4, z: -0.5 },
    },
    routeKind: 'fort-assault',
  },
] as const;

export const TRUNG_STEM_PRINCIPLES: readonly TrungStemPrinciple[] = [
  {
    id: 'tier-layout',
    title: 'Bố cục tầng bậc không gian',
    badge: 'Tư duy thiết kế 3D',
    summary:
      'Sa bàn sử dụng sự chênh lệch độ cao giữa các lớp địa hình để người xem đọc ngay thế trận mà không cần thuyết minh dài dòng:',
    highlights: [
      'Tầng 3 (Cao nhất ~1.85m quy đổi): Gò đất trung tâm đặt tượng Hai Bà Trưng cưỡi voi chỉ huy.',
      'Tầng 2 (Sườn đồi & nền thành): Đội quân Vệ quốc bên trái đối diện Thành lũy & quân Hán bên phải.',
      'Tầng 1 (Thấp nhất): Mặt sông Hát Giang có thuyền buồm, bè tre và ruộng đồng ven sông.',
    ],
  },
  {
    id: 'gravity-balance',
    title: 'Kết cấu & cân bằng trọng lực',
    badge: 'Kỹ thuật tiểu học',
    summary:
      'Các khối có chiều cao và khối lượng lớn được neo giữ chắc trên đế ván ép phẳng để sa bàn luôn ổn định khi trưng bày hoặc di chuyển:',
    highlights: [
      'Đế rộng & phẳng làm chân đế chung: giảm áp suất tiếp xúc và chống lật nghiêng.',
      'Hai voi Hai Bà Trưng đặt trên đỉnh gò có chân đế rộng, đường dọi trọng tâm nằm gọn trong vùng lõi.',
      'Thành lũy carton sóng rỗng giúp giảm khối lượng phía phải, cân bằng với khối đồi cây phía trái.',
    ],
  },
] as const;

export const TRUNG_GRAVITY_ANCHORS: readonly TrungGravityAnchor[] = [
  {
    id: 'anchor-center',
    label: 'Gò cao & Hai Bà Trưng (Trọng tâm lõi)',
    partId: 'hai-ba-trung',
    position: { x: -0.1, y: 0.12, z: -0.35 },
    topY: 2.95,
    radius: 1.75,
    colorHex: 0xf59e0b,
    note: 'Tầng 3 • Cao nhất — neo thẳng xuống cốt gò giữa sa bàn',
  },
  {
    id: 'anchor-left-trees',
    label: 'Khối đồi & Rừng cây phía trái',
    partId: 'terrain-hills',
    position: { x: -5.3, y: 0.12, z: -1.4 },
    topY: 2.45,
    radius: 1.35,
    colorHex: 0x16a34a,
    note: 'Tầng 2 • Cân đối tải trọng cánh trái trên bản đế',
  },
  {
    id: 'anchor-fort',
    label: 'Thành lũy Carton sóng quân Hán',
    partId: 'han-fortress',
    position: { x: 4.9, y: 0.12, z: -1.75 },
    topY: 2.35,
    radius: 1.55,
    colorHex: 0xd97706,
    note: 'Tầng 2 • Vật liệu bìa rỗng nhẹ — bám mặt phẳng rộng',
  },
  {
    id: 'anchor-han-elephant',
    label: 'Voi chiến quân Hán',
    partId: 'han-fortress',
    position: { x: 4.65, y: 0.12, z: 0.95 },
    topY: 1.65,
    radius: 0.95,
    colorHex: 0xef4444,
    note: 'Tầng 1–2 • Bốn chân phân bổ lực đều trước cửa thành',
  },
] as const;

export const TRUNG_QUIZ_QUESTIONS: readonly TrungQuizQuestion[] = [
  {
    id: 'q1-commander',
    prompt: 'Hãy chọn bộ phận đóng vai trò điểm nhấn trung tâm trên đỉnh gò cao nhất của sa bàn.',
    correctPartId: 'hai-ba-trung',
    hint: 'Đây là cụm tượng hai vị nữ tướng cưỡi hai voi chiến ở giữa mô hình.',
    explanation:
      'Cụm Hai Bà Trưng cưỡi voi chiến được đặt ở tầng cao nhất (Tầng 3) giúp thu hút ánh nhìn và thể hiện vai trò chỉ huy toàn trận đánh.',
  },
  {
    id: 'q2-river',
    prompt: 'Bộ phận nào ở tầng thấp nhất thể hiện đường thủy tiếp ứng bằng thuyền buồm và bè tre?',
    correctPartId: 'river-fields',
    hint: 'Quan sát khu vực màu xanh dương có sóng trắng ở phía trước bên phải.',
    explanation:
      'Sông Hát Giang và khu ruộng đồng nằm ở Tầng 1 (cao độ thấp nhất), đối chiếu rõ rệt với gò đất cao và tường thành.',
  },
  {
    id: 'q3-fort',
    prompt:
      'Hãy bấm vào khu vực phòng thủ đối diện sử dụng bìa carton sóng nhẹ để cân bằng sa bàn.',
    correctPartId: 'han-fortress',
    hint: 'Tìm công trình có tường thành, chữ HÁN màu đỏ và voi chiến đen ở phía bên phải.',
    explanation:
      'Thành lũy và quân Hán sử dụng bìa carton sóng nhẹ nhưng diện tích chân lớn để đứng vững ở cánh phải.',
  },
  {
    id: 'q4-backdrop',
    prompt:
      'Phần nào giúp người xem định vị các địa danh lịch sử như Sông Hát Giang và Thành Mê Linh?',
    correctPartId: 'backdrop-board',
    hint: 'Đây là tấm bảng đứng màu xanh rêu nằm phía sau cùng.',
    explanation:
      'Bảng nền phía sau đóng vai trò bản đồ lịch sử, kết nối trực quan địa danh với không gian sa bàn phía trước.',
  },
  {
    id: 'q5-base',
    prompt:
      'Bộ phận nào phân bổ tải trọng, chống lật nghiêng khi trưng bày và giới thiệu nhóm lớp 5A?',
    correctPartId: 'base-frame',
    hint: 'Bấm vào phần đế ván ép dày hoặc dải chữ chú thích chạy suốt mặt trước.',
    explanation:
      'Đế gỗ/ván ép phẳng là Tầng 0 giữ thăng bằng trọng lực cho gò cao, tượng voi và thành lũy.',
  },
  {
    id: 'q6-rebel',
    prompt: 'Hãy chỉ ra tuyến lực lượng tiến công bố trí dọc sườn đồi dưới ba lá cờ đỏ viền vàng.',
    correctPartId: 'rebel-army',
    hint: 'Quan sát đoàn quân cầm giáo hướng từ cánh trái lên phía gò trung tâm.',
    explanation:
      'Đội quân khởi nghĩa Vệ quốc bố trí ở Tầng 2 trên sườn đồi trái, tạo thế xung phong hướng về thành lũy đối phương.',
  },
] as const;

export function getTrungPartById(partId: TrungPartId): TrungPartInfo {
  const found = TRUNG_PARTS.find((part) => part.id === partId);
  if (!found) {
    throw new Error(`Không tìm thấy bộ phận sa bàn Hai Bà Trưng: ${partId}`);
  }
  return found;
}

export function getTrungBattleStep(stepIndex: number): TrungBattleStep {
  const clamped = Math.max(0, Math.min(TRUNG_BATTLE_STEPS.length - 1, stepIndex));
  return TRUNG_BATTLE_STEPS[clamped];
}
