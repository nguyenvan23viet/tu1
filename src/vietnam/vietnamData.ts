import { VIETNAM_GEO_FEATURES, type VietnamGeoFeature, type WoodTone } from './vietnamGeoData';

export type VietnamRegionId =
  | 'mien-nui-bac'
  | 'dong-bang-hong'
  | 'bac-trung-bo'
  | 'nam-trung-bo'
  | 'tay-nguyen'
  | 'dong-nam-bo'
  | 'dbscl'
  | 'bien-dao';

export interface VietnamVec3 {
  x: number;
  y: number;
  z: number;
}

export interface VietnamCameraPose {
  position: VietnamVec3;
  target: VietnamVec3;
}

export interface VietnamCameraPreset extends VietnamCameraPose {
  id: string;
  label: string;
}

export interface VietnamRegionInfo {
  id: VietnamRegionId;
  name: string;
  shortLabel: string;
  accentHex: string;
  camera: VietnamCameraPose;
}

export interface VietnamProvinceMeta {
  id: string;
  name: string;
  shortLabel: string;
  regionId: VietnamRegionId;
  capital: string;
  areaKm2: number;
  highlight: string;
}

export interface VietnamProvinceInfo extends VietnamProvinceMeta, VietnamGeoFeature {
  depth: number;
}

export interface VietnamQuizQuestion {
  id: string;
  prompt: string;
  correctProvinceId: string;
  hint: string;
  explanation: string;
}

const WOOD_DEPTH_MAP: Record<WoodTone, number> = {
  birch: 0.16,
  ash: 0.16,
  oak: 0.22,
  amber: 0.22,
  walnut: 0.28,
  maple: 0.28,
};

export const VIETNAM_REGIONS: readonly VietnamRegionInfo[] = [
  {
    id: 'mien-nui-bac',
    name: 'Trung du & Miền núi Bắc Bộ',
    shortLabel: 'Miền núi Bắc Bộ',
    accentHex: '#92400e',
    camera: { position: { x: -1.6, y: 3.4, z: 9.8 }, target: { x: -1.8, y: 4.1, z: 0 } },
  },
  {
    id: 'dong-bang-hong',
    name: 'Đồng bằng sông Hồng',
    shortLabel: 'ĐB sông Hồng',
    accentHex: '#b45309',
    camera: { position: { x: -0.6, y: 2.6, z: 6.8 }, target: { x: -0.9, y: 3.3, z: 0 } },
  },
  {
    id: 'bac-trung-bo',
    name: 'Bắc Trung Bộ',
    shortLabel: 'Bắc Trung Bộ',
    accentHex: '#d97706',
    camera: { position: { x: -1.0, y: 0.8, z: 9.2 }, target: { x: -1.0, y: 1.5, z: 0 } },
  },
  {
    id: 'nam-trung-bo',
    name: 'Duyên hải Nam Trung Bộ',
    shortLabel: 'Nam Trung Bộ',
    accentHex: '#b91c1c',
    camera: { position: { x: 0.6, y: -2.2, z: 9.6 }, target: { x: 0.4, y: -1.8, z: 0 } },
  },
  {
    id: 'tay-nguyen',
    name: 'Tây Nguyên',
    shortLabel: 'Tây Nguyên',
    accentHex: '#15803d',
    camera: { position: { x: -0.2, y: -2.4, z: 8.6 }, target: { x: -0.2, y: -2.2, z: 0 } },
  },
  {
    id: 'dong-nam-bo',
    name: 'Đông Nam Bộ',
    shortLabel: 'Đông Nam Bộ',
    accentHex: '#7c2d12',
    camera: { position: { x: -0.8, y: -4.2, z: 8.0 }, target: { x: -0.8, y: -3.9, z: 0 } },
  },
  {
    id: 'dbscl',
    name: 'Đồng bằng sông Cửu Long',
    shortLabel: 'ĐB sông Cửu Long',
    accentHex: '#0369a1',
    camera: { position: { x: -1.8, y: -5.4, z: 8.2 }, target: { x: -1.8, y: -5.0, z: 0 } },
  },
  {
    id: 'bien-dao',
    name: 'Biển Đông & Hai quần đảo',
    shortLabel: 'Hoàng Sa – Trường Sa',
    accentHex: '#0284c7',
    camera: { position: { x: 4.5, y: -1.8, z: 12.0 }, target: { x: 4.6, y: -1.8, z: 0 } },
  },
] as const;

export const VIETNAM_PROVINCE_METAS: readonly VietnamProvinceMeta[] = [
  {
    id: 'ha-giang',
    name: 'Hà Giang',
    shortLabel: 'Hà Giang',
    regionId: 'mien-nui-bac',
    capital: 'TP. Hà Giang',
    areaKm2: 7929,
    highlight: 'Cực Bắc Tổ quốc với cao nguyên đá Đồng Văn và cột cờ Lũng Cú.',
  },
  {
    id: 'cao-bang',
    name: 'Cao Bằng',
    shortLabel: 'Cao Bằng',
    regionId: 'mien-nui-bac',
    capital: 'TP. Cao Bằng',
    areaKm2: 6700,
    highlight: 'Có thác Bản Giốc hùng vĩ và khu di tích lịch sử Pác Bó.',
  },
  {
    id: 'bac-kan',
    name: 'Bắc Kạn',
    shortLabel: 'Bắc Kạn',
    regionId: 'mien-nui-bac',
    capital: 'TP. Bắc Kạn',
    areaKm2: 4860,
    highlight: 'Nổi tiếng với Vườn quốc gia và hồ nước ngọt Ba Bể.',
  },
  {
    id: 'tuyen-quang',
    name: 'Tuyên Quang',
    shortLabel: 'Tuyên Quang',
    regionId: 'mien-nui-bac',
    capital: 'TP. Tuyên Quang',
    areaKm2: 5868,
    highlight: 'Thủ đô khu giải phóng với khu di tích lịch sử Tân Trào.',
  },
  {
    id: 'lao-cai',
    name: 'Lào Cai',
    shortLabel: 'Lào Cai',
    regionId: 'mien-nui-bac',
    capital: 'TP. Lào Cai',
    areaKm2: 6364,
    highlight: 'Nơi có đỉnh Fansipan – nóc nhà Đông Dương và thị xã Sa Pa.',
  },
  {
    id: 'dien-bien',
    name: 'Điện Biên',
    shortLabel: 'Điện Biên',
    regionId: 'mien-nui-bac',
    capital: 'TP. Điện Biên Phủ',
    areaKm2: 9540,
    highlight: 'Chiến trường Điện Biên Phủ lừng lẫy năm châu và điểm cực Tây A Pa Chải.',
  },
  {
    id: 'lai-chau',
    name: 'Lai Châu',
    shortLabel: 'Lai Châu',
    regionId: 'mien-nui-bac',
    capital: 'TP. Lai Châu',
    areaKm2: 9069,
    highlight: 'Vùng núi cao Tây Bắc với đèo Ô Quy Hồ và nhiều đỉnh núi trên 3.000 m.',
  },
  {
    id: 'son-la',
    name: 'Sơn La',
    shortLabel: 'Sơn La',
    regionId: 'mien-nui-bac',
    capital: 'TP. Sơn La',
    areaKm2: 14123,
    highlight: 'Tỉnh rộng nhất miền Bắc với cao nguyên Mộc Châu và thủy điện Sơn La.',
  },
  {
    id: 'yen-bai',
    name: 'Yên Bái',
    shortLabel: 'Yên Bái',
    regionId: 'mien-nui-bac',
    capital: 'TP. Yên Bái',
    areaKm2: 6893,
    highlight: 'Nổi bật với ruộng bậc thang Mù Cang Chải và hồ Thác Bà.',
  },
  {
    id: 'hoa-binh',
    name: 'Hòa Bình',
    shortLabel: 'Hòa Bình',
    regionId: 'mien-nui-bac',
    capital: 'TP. Hòa Bình',
    areaKm2: 4591,
    highlight: 'Cửa ngõ Tây Bắc, nổi tiếng với công trình Thủy điện Hòa Bình và văn hóa Mường.',
  },
  {
    id: 'thai-nguyen',
    name: 'Thái Nguyên',
    shortLabel: 'Thái Nguyên',
    regionId: 'mien-nui-bac',
    capital: 'TP. Thái Nguyên',
    areaKm2: 3522,
    highlight: 'Trung tâm giáo dục – công nghiệp trung du và vùng chè Tân Cương trứ danh.',
  },
  {
    id: 'lang-son',
    name: 'Lạng Sơn',
    shortLabel: 'Lạng Sơn',
    regionId: 'mien-nui-bac',
    capital: 'TP. Lạng Sơn',
    areaKm2: 8310,
    highlight: 'Cửa khẩu quốc tế Hữu Nghị và ải Chi Lăng lịch sử.',
  },
  {
    id: 'quang-ninh',
    name: 'Quảng Ninh',
    shortLabel: 'Quảng Ninh',
    regionId: 'mien-nui-bac',
    capital: 'TP. Hạ Long',
    areaKm2: 6178,
    highlight: 'Di sản thiên nhiên thế giới Vịnh Hạ Long cùng tuyến biên giới Móng Cái.',
  },
  {
    id: 'bac-giang',
    name: 'Bắc Giang',
    shortLabel: 'Bắc Giang',
    regionId: 'mien-nui-bac',
    capital: 'TP. Bắc Giang',
    areaKm2: 3896,
    highlight: 'Vùng cây ăn quả vải thiều Lục Ngạn và khu di tích Yên Thế.',
  },
  {
    id: 'phu-tho',
    name: 'Phú Thọ',
    shortLabel: 'Phú Thọ',
    regionId: 'mien-nui-bac',
    capital: 'TP. Việt Trì',
    areaKm2: 3535,
    highlight: 'Đất Tổ cội nguồn dân tộc Việt Nam với Khu di tích Đền Hùng.',
  },

  {
    id: 'ha-noi',
    name: 'TP. Hà Nội',
    shortLabel: 'Hà Nội',
    regionId: 'dong-bang-hong',
    capital: 'Thủ đô Hà Nội',
    areaKm2: 3359,
    highlight: 'Thủ đô ngàn năm văn hiến bên sông Hồng, trung tâm chính trị và văn hóa cả nước.',
  },
  {
    id: 'vinh-phuc',
    name: 'Vĩnh Phúc',
    shortLabel: 'Vĩnh Phúc',
    regionId: 'dong-bang-hong',
    capital: 'TP. Vĩnh Yên',
    areaKm2: 1236,
    highlight: 'Tỉnh công nghiệp phát triển với khu du lịch sinh thái Tam Đảo.',
  },
  {
    id: 'bac-ninh',
    name: 'Bắc Ninh',
    shortLabel: 'Bắc Ninh',
    regionId: 'dong-bang-hong',
    capital: 'TP. Bắc Ninh',
    areaKm2: 823,
    highlight: 'Tỉnh nhỏ nhất Việt Nam nhưng đậm đà di sản Dân ca Quan họ.',
  },
  {
    id: 'hai-duong',
    name: 'Hải Dương',
    shortLabel: 'Hải Dương',
    regionId: 'dong-bang-hong',
    capital: 'TP. Hải Dương',
    areaKm2: 1668,
    highlight: 'Trung tâm châu thổ sông Hồng với khu di tích Côn Sơn – Kiếp Bạc.',
  },
  {
    id: 'hai-phong',
    name: 'TP. Hải Phòng',
    shortLabel: 'Hải Phòng',
    regionId: 'dong-bang-hong',
    capital: 'TP. Hải Phòng',
    areaKm2: 1526,
    highlight: 'Thành phố cảng lớn nhất miền Bắc với quần đảo Cát Bà và Đồ Sơn.',
  },
  {
    id: 'hung-yen',
    name: 'Hưng Yên',
    shortLabel: 'Hưng Yên',
    regionId: 'dong-bang-hong',
    capital: 'TP. Hưng Yên',
    areaKm2: 930,
    highlight: 'Phố Hiến xưa nổi tiếng và đặc sản nhãn lồng.',
  },
  {
    id: 'thai-binh',
    name: 'Thái Bình',
    shortLabel: 'Thái Bình',
    regionId: 'dong-bang-hong',
    capital: 'TP. Thái Bình',
    areaKm2: 1585,
    highlight: 'Quê hương năm tấn lúa ven biển đồng bằng Bắc Bộ.',
  },
  {
    id: 'ha-nam',
    name: 'Hà Nam',
    shortLabel: 'Hà Nam',
    regionId: 'dong-bang-hong',
    capital: 'TP. Phủ Lý',
    areaKm2: 861,
    highlight: 'Nổi tiếng với quần thể Tam Chúc và vùng đồng bằng chiêm trũng xưa.',
  },
  {
    id: 'nam-dinh',
    name: 'Nam Định',
    shortLabel: 'Nam Định',
    regionId: 'dong-bang-hong',
    capital: 'TP. Nam Định',
    areaKm2: 1669,
    highlight: 'Vùng đất học truyền thống gắn với Đền Trần và Vườn quốc gia Xuân Thủy.',
  },
  {
    id: 'ninh-binh',
    name: 'Ninh Bình',
    shortLabel: 'Ninh Bình',
    regionId: 'dong-bang-hong',
    capital: 'TP. Hoa Lư',
    areaKm2: 1387,
    highlight: 'Quần thể danh thắng Tràng An, cố đô Hoa Lư và rừng Cúc Phương.',
  },

  {
    id: 'thanh-hoa',
    name: 'Thanh Hóa',
    shortLabel: 'Thanh Hóa',
    regionId: 'bac-trung-bo',
    capital: 'TP. Thanh Hóa',
    areaKm2: 11115,
    highlight: 'Vùng đất địa linh nhân kiệt với Thành nhà Hồ và khu di tích Lam Kinh.',
  },
  {
    id: 'nghe-an',
    name: 'Nghệ An',
    shortLabel: 'Nghệ An',
    regionId: 'bac-trung-bo',
    capital: 'TP. Vinh',
    areaKm2: 16486,
    highlight: 'Tỉnh có diện tích lớn nhất Việt Nam, quê hương Chủ tịch Hồ Chí Minh.',
  },
  {
    id: 'ha-tinh',
    name: 'Hà Tĩnh',
    shortLabel: 'Hà Tĩnh',
    regionId: 'bac-trung-bo',
    capital: 'TP. Hà Tĩnh',
    areaKm2: 5994,
    highlight: 'Gắn với đại thi hào Nguyễn Du, Ngã ba Đồng Lộc và dãy Hoành Sơn.',
  },
  {
    id: 'quang-binh',
    name: 'Quảng Bình',
    shortLabel: 'Quảng Bình',
    regionId: 'bac-trung-bo',
    capital: 'TP. Đồng Hới',
    areaKm2: 8000,
    highlight: 'Vương quốc hang động Phong Nha – Kẻ Bàng với hang Sơn Đoòng.',
  },
  {
    id: 'quang-tri',
    name: 'Quảng Trị',
    shortLabel: 'Quảng Trị',
    regionId: 'bac-trung-bo',
    capital: 'TP. Đông Hà',
    areaKm2: 4701,
    highlight: 'Thành cổ Quảng Trị, cầu Hiền Lương – sông Bến Hải và đảo Cồn Cỏ.',
  },
  {
    id: 'thua-thien-hue',
    name: 'Thừa Thiên Huế',
    shortLabel: 'Huế',
    regionId: 'bac-trung-bo',
    capital: 'TP. Huế',
    areaKm2: 4947,
    highlight: 'Cố đô triều Nguyễn với Quần thể Di tích Cố đô Huế và sông Hương.',
  },

  {
    id: 'da-nang',
    name: 'TP. Đà Nẵng',
    shortLabel: 'Đà Nẵng',
    regionId: 'nam-trung-bo',
    capital: 'TP. Đà Nẵng',
    areaKm2: 1285,
    highlight: 'Thành phố đáng sống bên sông Hàn với bán đảo Sơn Trà và Bà Nà Hills.',
  },
  {
    id: 'quang-nam',
    name: 'Quảng Nam',
    shortLabel: 'Quảng Nam',
    regionId: 'nam-trung-bo',
    capital: 'TP. Tam Kỳ',
    areaKm2: 10575,
    highlight: 'Sở hữu hai di sản thế giới: Phố cổ Hội An và Thánh địa Mỹ Sơn.',
  },
  {
    id: 'quang-ngai',
    name: 'Quảng Ngãi',
    shortLabel: 'Quảng Ngãi',
    regionId: 'nam-trung-bo',
    capital: 'TP. Quảng Ngãi',
    areaKm2: 5156,
    highlight: 'Có đảo Lý Sơn (vương quốc tỏi) và chứng tích Sơn Mỹ.',
  },
  {
    id: 'binh-dinh',
    name: 'Bình Định',
    shortLabel: 'Bình Định',
    regionId: 'nam-trung-bo',
    capital: 'TP. Quy Nhơn',
    areaKm2: 6066,
    highlight: 'Đất võ Tây Sơn với tháp Chăm Bánh Ít và Kỳ Co – Eo Gió.',
  },
  {
    id: 'phu-yen',
    name: 'Phú Yên',
    shortLabel: 'Phú Yên',
    regionId: 'nam-trung-bo',
    capital: 'TP. Tuy Hòa',
    areaKm2: 5026,
    highlight: 'Nổi tiếng với Ghềnh Đá Đĩa và Mũi Điện đón ánh bình minh đầu tiên.',
  },
  {
    id: 'khanh-hoa',
    name: 'Khánh Hòa',
    shortLabel: 'Khánh Hòa',
    regionId: 'nam-trung-bo',
    capital: 'TP. Nha Trang',
    areaKm2: 5138,
    highlight: 'Vịnh Nha Trang – Cam Ranh nổi tiếng và quản lý huyện đảo Trường Sa.',
  },
  {
    id: 'ninh-thuan',
    name: 'Ninh Thuận',
    shortLabel: 'Ninh Thuận',
    regionId: 'nam-trung-bo',
    capital: 'TP. Phan Rang – Tháp Chàm',
    areaKm2: 3355,
    highlight: 'Thủ phủ nho, táo và điện gió tái tạo cùng vịnh Vĩnh Hy.',
  },
  {
    id: 'binh-thuan',
    name: 'Bình Thuận',
    shortLabel: 'Bình Thuận',
    regionId: 'nam-trung-bo',
    capital: 'TP. Phan Thiết',
    areaKm2: 7944,
    highlight: 'Nổi bật với đồi cát Mũi Né, thanh long và đảo Phú Quý.',
  },

  {
    id: 'kon-tum',
    name: 'Kon Tum',
    shortLabel: 'Kon Tum',
    regionId: 'tay-nguyen',
    capital: 'TP. Kon Tum',
    areaKm2: 9674,
    highlight: 'Ngã ba Đông Dương (cột mốc Bờ Y) và mái nhà rông Tây Nguyên.',
  },
  {
    id: 'gia-lai',
    name: 'Gia Lai',
    shortLabel: 'Gia Lai',
    regionId: 'tay-nguyen',
    capital: 'TP. Pleiku',
    areaKm2: 15510,
    highlight: 'Cao nguyên Pleiku rộng lớn với Biển Hồ T’Nưng và không gian cồng chiêng.',
  },
  {
    id: 'dak-lak',
    name: 'Đắk Lắk',
    shortLabel: 'Đắk Lắk',
    regionId: 'tay-nguyen',
    capital: 'TP. Buôn Ma Thuột',
    areaKm2: 13070,
    highlight: 'Thủ phủ cà phê Việt Nam cùng hồ Lắk và Vườn quốc gia Yok Đôn.',
  },
  {
    id: 'dak-nong',
    name: 'Đắk Nông',
    shortLabel: 'Đắk Nông',
    regionId: 'tay-nguyen',
    capital: 'TP. Gia Nghĩa',
    areaKm2: 6509,
    highlight: 'Công viên địa chất toàn cầu Đắk Nông và hồ Tà Đùng.',
  },
  {
    id: 'lam-dong',
    name: 'Lâm Đồng',
    shortLabel: 'Lâm Đồng',
    regionId: 'tay-nguyen',
    capital: 'TP. Đà Lạt',
    areaKm2: 9783,
    highlight: 'Cao nguyên Langbiang ôn đới với thành phố ngàn hoa Đà Lạt.',
  },

  {
    id: 'binh-phuoc',
    name: 'Bình Phước',
    shortLabel: 'Bình Phước',
    regionId: 'dong-nam-bo',
    capital: 'TP. Đồng Xoài',
    areaKm2: 6877,
    highlight: 'Thủ phủ cây điều, cao su và Vườn quốc gia Bù Gia Mập.',
  },
  {
    id: 'tay-ninh',
    name: 'Tây Ninh',
    shortLabel: 'Tây Ninh',
    regionId: 'dong-nam-bo',
    capital: 'TP. Tây Ninh',
    areaKm2: 4041,
    highlight: 'Núi Bà Đen – nóc nhà Nam Bộ và hồ Dầu Tiếng.',
  },
  {
    id: 'binh-duong',
    name: 'Bình Dương',
    shortLabel: 'Bình Dương',
    regionId: 'dong-nam-bo',
    capital: 'TP. Thủ Dầu Một',
    areaKm2: 2695,
    highlight: 'Trung tâm công nghiệp – đô thị năng động liền kề TP. Hồ Chí Minh.',
  },
  {
    id: 'dong-nai',
    name: 'Đồng Nai',
    shortLabel: 'Đồng Nai',
    regionId: 'dong-nam-bo',
    capital: 'TP. Biên Hòa',
    areaKm2: 5864,
    highlight: 'Có Vườn quốc gia Cát Tiên và hồ Trị An rộng lớn.',
  },
  {
    id: 'ba-ria-vung-tau',
    name: 'Bà Rịa – Vũng Tàu',
    shortLabel: 'Vũng Tàu',
    regionId: 'dong-nam-bo',
    capital: 'TP. Bà Rịa',
    areaKm2: 1982,
    highlight: 'Trung tâm dầu khí, du lịch biển Vũng Tàu và quần đảo Côn Đảo.',
  },
  {
    id: 'ho-chi-minh',
    name: 'TP. Hồ Chí Minh',
    shortLabel: 'TP. HCM',
    regionId: 'dong-nam-bo',
    capital: 'TP. Hồ Chí Minh',
    areaKm2: 2095,
    highlight: 'Đô thị đặc biệt, trung tâm kinh tế – tài chính – khoa học lớn nhất cả nước.',
  },

  {
    id: 'long-an',
    name: 'Long An',
    shortLabel: 'Long An',
    regionId: 'dbscl',
    capital: 'TP. Tân An',
    areaKm2: 4495,
    highlight: 'Cửa ngõ nối Đông Nam Bộ với Đồng bằng sông Cửu Long cùng Đồng Tháp Mười.',
  },
  {
    id: 'tien-giang',
    name: 'Tiền Giang',
    shortLabel: 'Tiền Giang',
    regionId: 'dbscl',
    capital: 'TP. Mỹ Tho',
    areaKm2: 2511,
    highlight: 'Vùng cây trái miệt vườn Cái Bè và di tích Rạch Gầm – Xoài Mút.',
  },
  {
    id: 'ben-tre',
    name: 'Bến Tre',
    shortLabel: 'Bến Tre',
    regionId: 'dbscl',
    capital: 'TP. Bến Tre',
    areaKm2: 2395,
    highlight: 'Xứ dừa ba cù lao giữa các nhánh sông Tiền.',
  },
  {
    id: 'tra-vinh',
    name: 'Trà Vinh',
    shortLabel: 'Trà Vinh',
    regionId: 'dbscl',
    capital: 'TP. Trà Vinh',
    areaKm2: 2358,
    highlight: 'Vùng giao thoa văn hóa Kinh – Khmer – Hoa với nhiều ngôi chùa cổ.',
  },
  {
    id: 'vinh-long',
    name: 'Vĩnh Long',
    shortLabel: 'Vĩnh Long',
    regionId: 'dbscl',
    capital: 'TP. Vĩnh Long',
    areaKm2: 1526,
    highlight: 'Nằm giữa sông Tiền và sông Hậu với các cù lao cây ăn trái.',
  },
  {
    id: 'dong-thap',
    name: 'Đồng Tháp',
    shortLabel: 'Đồng Tháp',
    regionId: 'dbscl',
    capital: 'TP. Cao Lãnh',
    areaKm2: 3384,
    highlight: 'Đất Sen Hồng nổi tiếng với Vườn quốc gia Tràm Chim và làng hoa Sa Đéc.',
  },
  {
    id: 'an-giang',
    name: 'An Giang',
    shortLabel: 'An Giang',
    regionId: 'dbscl',
    capital: 'TP. Long Xuyên',
    areaKm2: 3537,
    highlight: 'Vùng Bảy Núi Thất Sơn, rừng tràm Trà Sư và núi Sam Châu Đốc.',
  },
  {
    id: 'kien-giang',
    name: 'Kiên Giang',
    shortLabel: 'Kiên Giang',
    regionId: 'dbscl',
    capital: 'TP. Rạch Giá',
    areaKm2: 6349,
    highlight: 'Có đảo ngọc Phú Quốc – thành phố đảo đầu tiên của Việt Nam.',
  },
  {
    id: 'can-tho',
    name: 'TP. Cần Thơ',
    shortLabel: 'Cần Thơ',
    regionId: 'dbscl',
    capital: 'TP. Cần Thơ',
    areaKm2: 1439,
    highlight: 'Đô thị trung tâm miền Tây với chợ nổi Cái Răng và bến Ninh Kiều.',
  },
  {
    id: 'hau-giang',
    name: 'Hậu Giang',
    shortLabel: 'Hậu Giang',
    regionId: 'dbscl',
    capital: 'TP. Vị Thanh',
    areaKm2: 1622,
    highlight: 'Vùng lúa gạo và mạng lưới kênh rạch chằng chịt vùng Tây sông Hậu.',
  },
  {
    id: 'soc-trang',
    name: 'Sóc Trăng',
    shortLabel: 'Sóc Trăng',
    regionId: 'dbscl',
    capital: 'TP. Sóc Trăng',
    areaKm2: 3312,
    highlight: 'Nổi tiếng với lễ hội Oóc Om Bóc – Đua ghe Ngo và chùa Dơi.',
  },
  {
    id: 'bac-lieu',
    name: 'Bạc Liêu',
    shortLabel: 'Bạc Liêu',
    regionId: 'dbscl',
    capital: 'TP. Bạc Liêu',
    areaKm2: 2669,
    highlight: 'Gắn với cánh đồng điện gió ven biển và bản Dạ cổ hoài lang.',
  },
  {
    id: 'ca-mau',
    name: 'Cà Mau',
    shortLabel: 'Cà Mau',
    regionId: 'dbscl',
    capital: 'TP. Cà Mau',
    areaKm2: 5221,
    highlight: 'Mũi Cà Mau – điểm cực Nam trên đất liền với hệ sinh thái rừng ngập mặn.',
  },

  {
    id: 'hoang-sa',
    name: 'Quần đảo Hoàng Sa',
    shortLabel: 'Hoàng Sa',
    regionId: 'bien-dao',
    capital: 'Huyện đảo Hoàng Sa (Đà Nẵng)',
    areaKm2: 305,
    highlight: 'Quần đảo tiền tiêu trên Biển Đông thuộc chủ quyền thiêng liêng của Việt Nam.',
  },
  {
    id: 'truong-sa',
    name: 'Quần đảo Trường Sa',
    shortLabel: 'Trường Sa',
    regionId: 'bien-dao',
    capital: 'Huyện đảo Trường Sa (Khánh Hòa)',
    areaKm2: 496,
    highlight: 'Quần đảo chiến lược phía Đông Nam Biển Đông thuộc tỉnh Khánh Hòa.',
  },
] as const;

const GEO_BY_ID = new Map<string, VietnamGeoFeature>(VIETNAM_GEO_FEATURES.map((f) => [f.id, f]));

export const VIETNAM_PROVINCES: readonly VietnamProvinceInfo[] = VIETNAM_PROVINCE_METAS.map(
  (meta) => {
    const geo = GEO_BY_ID.get(meta.id);
    if (!geo) {
      throw new Error(`Thiếu dữ liệu hình học bản đồ cho tỉnh/quần đảo: ${meta.id}`);
    }
    return {
      ...meta,
      ...geo,
      depth: WOOD_DEPTH_MAP[geo.woodTone],
    };
  },
);

export const VIETNAM_CAMERA_PRESETS: readonly VietnamCameraPreset[] = [
  {
    id: 'overview',
    label: 'Toàn quốc',
    position: { x: 0.2, y: -1.9, z: 25.4 },
    target: { x: 0.2, y: -1.45, z: 0 },
  },
  {
    id: 'north',
    label: 'Miền Bắc',
    position: { x: -1.3, y: 3.1, z: 9.8 },
    target: { x: -1.4, y: 3.7, z: 0 },
  },
  {
    id: 'central',
    label: 'Miền Trung',
    position: { x: -0.4, y: -0.3, z: 10.6 },
    target: { x: -0.4, y: 0.1, z: 0 },
  },
  {
    id: 'south',
    label: 'Tây Nguyên & Nam Bộ',
    position: { x: -1.2, y: -4.1, z: 10.6 },
    target: { x: -1.1, y: -3.7, z: 0 },
  },
  {
    id: 'sea',
    label: 'Biển Đông – Hải đảo',
    position: { x: 3.8, y: -2.0, z: 13.0 },
    target: { x: 3.8, y: -1.9, z: 0 },
  },
] as const;

export const VIETNAM_QUIZ_QUESTIONS: readonly VietnamQuizQuestion[] = [
  {
    id: 'vn-q1-hagiang',
    prompt: 'Hãy tìm và bấm lên tỉnh địa đầu cực Bắc của Tổ quốc trên bản đồ gỗ 3D.',
    correctProvinceId: 'ha-giang',
    hint: 'Tìm mảnh gỗ nhô cao nhất ở đỉnh phía Bắc (giáp Lào Cai và Cao Bằng).',
    explanation: 'Hà Giang là tỉnh địa đầu cực Bắc với cột cờ Lũng Cú và cao nguyên đá Đồng Văn.',
  },
  {
    id: 'vn-q2-hanoi',
    prompt: 'Hãy chọn Thủ đô của nước Việt Nam nằm giữa Đồng bằng sông Hồng.',
    correctProvinceId: 'ha-noi',
    hint: 'Tìm vùng trung tâm đồng bằng Bắc Bộ (kẹp giữa Phú Thọ, Vĩnh Phúc, Hưng Yên).',
    explanation: 'TP. Hà Nội nằm ở trung tâm châu thổ sông Hồng, là Thủ đô của cả nước.',
  },
  {
    id: 'vn-q3-nghean',
    prompt: 'Tỉnh nào có diện tích lớn nhất Việt Nam ở khu vực Bắc Trung Bộ?',
    correctProvinceId: 'nghe-an',
    hint: 'Tìm mảnh gỗ lớn màu nâu vàng ngay phía dưới Thanh Hóa và phía trên Hà Tĩnh.',
    explanation: 'Nghệ An có diện tích tự nhiên lớn nhất cả nước (16.486 km²).',
  },
  {
    id: 'vn-q4-hue',
    prompt: 'Hãy chỉ ra tỉnh Cố đô nằm bên dòng sông Hương và dải ven biển miền Trung.',
    correctProvinceId: 'thua-thien-hue',
    hint: 'Nằm ngay phía trên TP. Đà Nẵng và phía dưới Quảng Trị.',
    explanation:
      'Thừa Thiên Huế nổi tiếng với Quần thể Di tích Cố đô Huế – Di sản văn hóa thế giới.',
  },
  {
    id: 'vn-q5-lamdong',
    prompt: 'Hãy bấm vào tỉnh có thành phố Đà Lạt ở phía Nam vùng Tây Nguyên.',
    correctProvinceId: 'lam-dong',
    hint: 'Tìm mảnh gỗ lớn ở nam Tây Nguyên giáp Khánh Hòa, Ninh Thuận và Đồng Nai.',
    explanation: 'Lâm Đồng nằm trên cao nguyên Di Linh – Lâm Viên với thành phố hoa Đà Lạt.',
  },
  {
    id: 'vn-q6-hcm',
    prompt: 'Chọn đô thị kinh tế lớn nhất cả nước nằm giáp biển Cần Giờ ở Đông Nam Bộ.',
    correctProvinceId: 'ho-chi-minh',
    hint: 'Tìm ở giữa Tây Ninh, Bình Dương, Đồng Nai, Long An và Vũng Tàu.',
    explanation: 'TP. Hồ Chí Minh là trung tâm kinh tế, tài chính và công nghệ hàng đầu cả nước.',
  },
  {
    id: 'vn-q7-camau',
    prompt: 'Hãy chọn tỉnh cực Nam trên đất liền của Việt Nam ở cuối Đồng bằng sông Cửu Long.',
    correctProvinceId: 'ca-mau',
    hint: 'Tìm mảnh gỗ nằm tận cùng phía dưới bản đồ chữ S.',
    explanation: 'Cà Mau là điểm cực Nam trên đất liền của Tổ quốc, ba mặt giáp biển.',
  },
  {
    id: 'vn-q8-hoangsa',
    prompt: 'Chọn quần đảo tiền tiêu phía trên của chữ “Biển Đông” thuộc TP. Đà Nẵng.',
    correctProvinceId: 'hoang-sa',
    hint: 'Tìm cụm đảo gỗ phía trên Biển Đông, ngang vĩ độ Đà Nẵng – Huế.',
    explanation: 'Quần đảo Hoàng Sa nằm trên vùng Biển Đông, trực thuộc TP. Đà Nẵng.',
  },
] as const;

export function normalizeVietnameseSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim();
}

export function getVietnamProvinceById(id: string): VietnamProvinceInfo {
  const found = VIETNAM_PROVINCES.find((p) => p.id === id);
  if (!found) {
    throw new Error(`Không tìm thấy tỉnh/thành trên bản đồ: ${id}`);
  }
  return found;
}

export function getVietnamRegionById(id: VietnamRegionId): VietnamRegionInfo {
  const found = VIETNAM_REGIONS.find((r) => r.id === id);
  if (!found) {
    throw new Error(`Không tìm thấy vùng địa lý: ${id}`);
  }
  return found;
}

export function getProvincesByRegion(
  regionId: VietnamRegionId | 'all',
): readonly VietnamProvinceInfo[] {
  if (regionId === 'all') {
    return VIETNAM_PROVINCES;
  }
  return VIETNAM_PROVINCES.filter((p) => p.regionId === regionId);
}

export function searchVietnamProvinces(
  query: string,
  regionId: VietnamRegionId | 'all' = 'all',
): readonly VietnamProvinceInfo[] {
  const pool = getProvincesByRegion(regionId);
  const q = normalizeVietnameseSearch(query);
  if (!q) return pool;
  return pool.filter(
    (p) =>
      normalizeVietnameseSearch(p.name).includes(q) ||
      normalizeVietnameseSearch(p.shortLabel).includes(q) ||
      normalizeVietnameseSearch(p.capital).includes(q),
  );
}
