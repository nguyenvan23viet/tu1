import type { UnifiedModelId } from '../modelTypes';

export type HomeCategoryId = 'tu-nhien' | 'xa-hoi';
export type HomeViewId = 'landing' | HomeCategoryId;

export interface HomeModelCard {
  id: UnifiedModelId;
  category: HomeCategoryId;
  title: string;
  subtitle: string;
  gradeTag: string;
  highlights: string[];
  thumbnail: string;
  accentHex: string;
  hash: string;
}

export interface HomeCategoryMeta {
  id: HomeCategoryId;
  title: string;
  shortLabel: string;
  headline: string;
  description: string;
  badgeText: string;
  accentHex: string;
}

export interface HomeHeroSlide {
  id: string;
  image: string;
  alt: string;
  captionTitle: string;
  captionSubtitle: string;
  targetModel?: UnifiedModelId;
  targetView?: HomeViewId;
}

export const HOME_SCHOOL_INFO = {
  parentUniversity: 'ĐẠI HỌC ĐÀ NẴNG',
  universityName: 'TRƯỜNG ĐẠI HỌC SƯ PHẠM',
  reportLabel: 'Bài báo cáo',
  topicLabel: 'Đề tài : Sản phẩm stem hỗ trợ dạy học trực quan môn TNXH',
  footerTitle: 'TRƯỜNG ĐẠI HỌC SƯ PHẠM - ĐHĐN (UED)',
  footerAddress: 'Địa chỉ: 459 Tôn Đức Thắng, phường Hòa Khánh, thành phố Đà Nẵng.',
  logoSrc: './images/ued-logo.png',
} as const;

export const HOME_HERO_SLIDES: readonly HomeHeroSlide[] = [
  {
    id: 'ued-campus',
    image: './images/ued-campus.jpg',
    alt: 'Khuôn viên Trường Đại học Sư phạm - Đại học Đà Nẵng (UED)',
    captionTitle: 'Trường Đại học Sư phạm - Đại học Đà Nẵng (UED)',
    captionSubtitle:
      'Kho sản phẩm mô hình STEM 3D trực quan phục vụ dạy học môn Tự nhiên và Xã hội bậc Tiểu học',
  },
  {
    id: 'featured-gallery',
    image: './images/thumb-gallery.jpg',
    alt: 'Không gian 3 căn phòng trưng bày mô hình STEM Tự nhiên',
    captionTitle: 'Không gian 3 Căn phòng Trưng bày STEM 3D',
    captionSubtitle:
      'Khám phá Cơ thể động vật, Cơ thể con người và Chuỗi thức ăn trên hệ trưng bày tương tác',
    targetModel: 'gallery',
  },
  {
    id: 'featured-vietnam',
    image: './images/thumb-vietnam.jpg',
    alt: 'Mô hình 3D Bản đồ gỗ Việt Nam lắp ghép 63 tỉnh thành',
    captionTitle: 'Xã Hội — Bản đồ gỗ Việt Nam 63 tỉnh thành',
    captionSubtitle: 'Lắp ghép mảnh gỗ từng địa phương cùng quần đảo Hoàng Sa, Trường Sa trực quan',
    targetModel: 'vietnam-map',
  },
  {
    id: 'featured-trung',
    image: './images/thumb-trung.jpg',
    alt: 'Sa bàn 3D Cuộc khởi nghĩa Hai Bà Trưng năm 40 - 43 SCN',
    captionTitle: 'Xã Hội — Sa bàn Khởi nghĩa Hai Bà Trưng (40–43 SCN)',
    captionSubtitle: 'Sa bàn địa hình tầng bậc tái hiện sông Hát Giang và Thành Mê Linh lịch sử',
    targetModel: 'hai-ba-trung',
  },
  {
    id: 'featured-bach-dang',
    image: './images/thumb-bach-dang.jpg',
    alt: 'Sa bàn chiến thuật Trận Bạch Đằng năm 938 với cọc gỗ và thủy triều',
    captionTitle: 'Xã Hội — Chiến thuật Trận Bạch Đằng (938)',
    captionSubtitle: 'Mô phỏng bãi cọc gỗ ngầm, rừng sác mai phục và cơ chế dâng – rút thủy triều',
    targetModel: 'bach-dang',
  },
] as const;

export const HOME_CATEGORIES: Record<HomeCategoryId, HomeCategoryMeta> = {
  'tu-nhien': {
    id: 'tu-nhien',
    title: 'Tự Nhiên',
    shortLabel: 'Tự Nhiên',
    headline: 'Kho mô hình STEM 3D — Chủ đề Tự Nhiên',
    description:
      'Gồm 6 sản phẩm mô phỏng trực quan cơ thể động vật, giải phẫu cơ thể người, hành trình hệ tiêu hóa và chuỗi thức ăn sinh thái.',
    badgeText: '6 sản phẩm 3D',
    accentHex: '#1d7a5f',
  },
  'xa-hoi': {
    id: 'xa-hoi',
    title: 'Xã Hội',
    shortLabel: 'Xã Hội',
    headline: 'Kho mô hình STEM 3D — Chủ đề Xã Hội',
    description:
      'Gồm 3 sản phẩm sa bàn lịch sử và bản đồ địa lý Việt Nam tương tác 3D giúp học sinh quan sát không gian và lắp ghép trực tiếp.',
    badgeText: '3 sản phẩm 3D',
    accentHex: '#b45309',
  },
} as const;

export const HOME_MODELS: readonly HomeModelCard[] = [
  {
    id: 'dog',
    category: 'tu-nhien',
    title: 'Cơ thể chó',
    subtitle:
      'Mô hình vải nỉ 2 lớp lật nắp lưng, quan sát vùng ngực và vùng bụng với 5 cơ quan gắn gai.',
    gradeTag: 'Tự Nhiên • Động vật',
    highlights: ['Nắp lật vùng lưng', 'Phổi, tim, gan, dạ dày, ruột'],
    thumbnail: './images/thumb-dog.jpg',
    accentHex: '#15803d',
    hash: '#co-the-cho',
  },
  {
    id: 'fish',
    category: 'tu-nhien',
    title: 'Cơ thể cá',
    subtitle:
      'Mô hình cá lật nắp thân và nắp mang, khám phá mang, tim, gan, ruột và bóng hơi điều chỉnh độ nổi.',
    gradeTag: 'Tự Nhiên • Động vật',
    highlights: ['Nắp thân & nắp mang', 'Mang hô hấp & bóng hơi'],
    thumbnail: './images/thumb-fish.jpg',
    accentHex: '#0284c7',
    hash: '#co-the-ca',
  },
  {
    id: 'pigeon',
    category: 'tu-nhien',
    title: 'Chim bồ câu',
    subtitle:
      'Mô hình cánh xoay bằng đinh hai chân mở ra 6 cơ quan đặc trưng: diều, tim, phổi, gan, mề và ruột.',
    gradeTag: 'Tự Nhiên • Động vật',
    highlights: ['Cánh xoay linh hoạt', 'Quan sát diều & mề chim'],
    thumbnail: './images/thumb-pigeon.jpg',
    accentHex: '#7c3aed',
    hash: '#chim-bo-cau',
  },
  {
    id: 'body',
    category: 'tu-nhien',
    title: 'Cơ thể người',
    subtitle:
      'Mô hình giải phẫu 3D gồm hệ cơ, khung xương và 7 cơ quan nội tạng cho phép tách lớp và ghép lại.',
    gradeTag: 'Tự Nhiên • Con người',
    highlights: ['Tách lớp cơ – xương', '7 cơ quan & câu đố'],
    thumbnail: './images/thumb-body.jpg',
    accentHex: '#2563eb',
    hash: '#co-the-nguoi',
  },
  {
    id: 'digestive',
    category: 'tu-nhien',
    title: 'Hệ tiêu hóa',
    subtitle:
      'Mô phỏng hành trình thức ăn từ miệng, thực quản, dạ dày túi co bóp đến ruột non, ruột già và trực tràng.',
    gradeTag: 'Tự Nhiên • Con người',
    highlights: ['Bóp đẩy thức ăn 3D', 'Sắp xếp thứ tự 6 cơ quan'],
    thumbnail: './images/thumb-digestive.jpg',
    accentHex: '#ea580c',
    hash: '#he-tieu-hoa',
  },
  {
    id: 'food-chain',
    category: 'tu-nhien',
    title: 'Chuỗi thức ăn',
    subtitle:
      'Sa bàn đồng lúa 6 mắt xích sinh vật cùng luồng truyền năng lượng và bài thực hành sắp xếp chuỗi.',
    gradeTag: 'Tự Nhiên • Sinh thái',
    highlights: ['6 mắt xích hệ sinh thái', 'Kính lúp soi vi sinh vật'],
    thumbnail: './images/thumb-food-chain.jpg',
    accentHex: '#0d9488',
    hash: '#chuoi-thuc-an',
  },
  {
    id: 'vietnam-map',
    category: 'xa-hoi',
    title: 'Bản đồ VN',
    subtitle:
      'Bản đồ gỗ Việt Nam 3D lắp ghép 63 tỉnh thành theo vùng miền cùng quần đảo Hoàng Sa và Trường Sa.',
    gradeTag: 'Xã Hội • Địa lý',
    highlights: ['Lắp ghép 63 tỉnh thành', 'Hoàng Sa & Trường Sa'],
    thumbnail: './images/thumb-vietnam.jpg',
    accentHex: '#b45309',
    hash: '#ban-do-viet-nam',
  },
  {
    id: 'hai-ba-trung',
    category: 'xa-hoi',
    title: 'Hai Bà Trưng',
    subtitle:
      'Sa bàn địa hình tầng bậc tái hiện Hai Bà Trưng cưỡi voi chiến tại sông Hát Giang và Thành Mê Linh.',
    gradeTag: 'Xã Hội • Lịch sử',
    highlights: ['Tư duy thiết kế STEM', 'Mô phỏng diễn biến trận đánh'],
    thumbnail: './images/thumb-trung.jpg',
    accentHex: '#c2410c',
    hash: '#hai-ba-trung',
  },
  {
    id: 'bach-dang',
    category: 'xa-hoi',
    title: 'Bạch Đằng',
    subtitle:
      'Sa bàn chiến thuật năm 938 với thanh kéo thủy triều lộ bãi cọc gỗ ngầm, rừng sác và đoàn thuyền chiến.',
    gradeTag: 'Xã Hội • Lịch sử',
    highlights: ['Cơ chế dâng – rút thủy triều', 'Diễn biến 3 giai đoạn'],
    thumbnail: './images/thumb-bach-dang.jpg',
    accentHex: '#0369a1',
    hash: '#bach-dang',
  },
] as const;

export const HOME_GALLERY_SHORTCUT: Omit<HomeModelCard, 'category'> = {
  id: 'gallery',
  title: 'Phòng trưng bày 3D',
  subtitle:
    'Bước vào không gian 3 căn phòng trưng bày liền kề: Cơ thể động vật, Cơ thể con người và Chuỗi thức ăn.',
  gradeTag: 'Tham quan 3 phòng Tự Nhiên',
  highlights: ['Tự động tham quan', 'Di chuyển giữa 3 phòng'],
  thumbnail: './images/thumb-gallery.jpg',
  accentHex: '#0f766e',
  hash: '#phong-trung-bay',
};

export function getHomeModelsByCategory(category: HomeCategoryId): readonly HomeModelCard[] {
  return HOME_MODELS.filter((item) => item.category === category);
}
