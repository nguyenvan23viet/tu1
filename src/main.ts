import './style.css';
import { BachDangUIController } from './bachdang/BachDangUIController';
import { BodyUIController } from './body/BodyUIController';
import { DigestiveUIController } from './digestive/DigestiveUIController';
import { DogUIController } from './dog/DogUIController';
import { FishUIController } from './fish/FishUIController';
import { GalleryUIController } from './gallery/GalleryUIController';
import { HomeUIController } from './home/HomeUIController';
import { type HomeViewId } from './home/homeData';
import { parseHomeViewFromHash } from './home/homeState';
import type { UnifiedModelId } from './modelTypes';
import { PigeonUIController } from './pigeon/PigeonUIController';
import { TrungUIController } from './trung/TrungUIController';
import { UIController } from './ui/UIController';
import { VietnamUIController } from './vietnam/VietnamUIController';

const appEl = document.getElementById('app');
const canvasHost = document.getElementById('canvas-host');

if (!appEl || !canvasHost) {
  throw new Error('Không tìm thấy phần tử #app hoặc #canvas-host trong trang.');
}

let activeController: { dispose: () => void } | null = null;

function mountModel(model: UnifiedModelId, homeView: HomeViewId = 'landing'): void {
  if (activeController) {
    activeController.dispose();
    activeController = null;
  }

  if (model === 'home') {
    document.title = 'Sản phẩm STEM hỗ trợ dạy học trực quan môn TNXH — UED';
    const targetHash =
      homeView === 'tu-nhien' ? '#tu-nhien' : homeView === 'xa-hoi' ? '#xa-hoi' : '#trang-chu';
    window.history.replaceState(null, '', targetHash);
    activeController = new HomeUIController(appEl!, canvasHost!, homeView, (next) =>
      mountModel(next),
    );
  } else if (model === 'food-chain') {
    document.title = 'Mô hình STEM 3D — Chuỗi thức ăn trên đồng lúa';
    canvasHost!.setAttribute('aria-label', 'Khung mô hình 3D Chuỗi thức ăn trên đồng lúa');
    window.history.replaceState(null, '', '#chuoi-thuc-an');
    activeController = new UIController(appEl!, canvasHost!, (next) => mountModel(next));
  } else if (model === 'digestive') {
    document.title = 'Mô hình STEM 3D — Hành trình của thức ăn (Hệ tiêu hóa)';
    canvasHost!.setAttribute('aria-label', 'Khung mô hình 3D Hành trình của thức ăn — Hệ tiêu hóa');
    window.history.replaceState(null, '', '#he-tieu-hoa');
    activeController = new DigestiveUIController(appEl!, canvasHost!, (next) => mountModel(next));
  } else if (model === 'body') {
    document.title = 'Mô hình STEM 3D — Khám phá cơ thể người';
    canvasHost!.setAttribute('aria-label', 'Khung mô hình 3D Khám phá cơ thể người');
    window.history.replaceState(null, '', '#co-the-nguoi');
    activeController = new BodyUIController(appEl!, canvasHost!, (next) => mountModel(next));
  } else if (model === 'fish') {
    document.title = 'Mô hình STEM 3D — Khám phá cơ thể cá';
    canvasHost!.setAttribute('aria-label', 'Khung mô hình 3D Khám phá cơ thể cá');
    window.history.replaceState(null, '', '#co-the-ca');
    activeController = new FishUIController(appEl!, canvasHost!, (next) => mountModel(next));
  } else if (model === 'pigeon') {
    document.title = 'Mô hình STEM 3D — Khám phá cơ thể chim bồ câu';
    canvasHost!.setAttribute('aria-label', 'Khung mô hình 3D Khám phá cơ thể chim bồ câu');
    window.history.replaceState(null, '', '#chim-bo-cau');
    activeController = new PigeonUIController(appEl!, canvasHost!, (next) => mountModel(next));
  } else if (model === 'dog') {
    document.title = 'Mô hình STEM 3D — Khám phá cơ thể chó';
    canvasHost!.setAttribute('aria-label', 'Khung mô hình 3D Khám phá cơ thể chó');
    window.history.replaceState(null, '', '#co-the-cho');
    activeController = new DogUIController(appEl!, canvasHost!, (next) => mountModel(next));
  } else if (model === 'hai-ba-trung') {
    document.title = 'Mô hình STEM 3D — Khởi nghĩa Hai Bà Trưng (40–43 SCN)';
    canvasHost!.setAttribute(
      'aria-label',
      'Khung mô hình sa bàn STEM 3D Cuộc khởi nghĩa Hai Bà Trưng',
    );
    window.history.replaceState(null, '', '#hai-ba-trung');
    activeController = new TrungUIController(appEl!, canvasHost!, (next) => mountModel(next));
  } else if (model === 'bach-dang') {
    document.title = 'Mô hình STEM 3D — Chiến thuật Trận Bạch Đằng (938)';
    canvasHost!.setAttribute(
      'aria-label',
      'Khung mô hình sa bàn STEM 3D Chiến thuật Trận Bạch Đằng 938',
    );
    window.history.replaceState(null, '', '#bach-dang');
    activeController = new BachDangUIController(appEl!, canvasHost!, (next) => mountModel(next));
  } else if (model === 'vietnam-map') {
    document.title = 'Mô hình STEM 3D — Bản đồ gỗ Việt Nam lắp ghép 63 tỉnh thành';
    canvasHost!.setAttribute(
      'aria-label',
      'Khung mô hình gỗ 3D Bản đồ Việt Nam lắp ghép 63 tỉnh thành và quần đảo Hoàng Sa, Trường Sa',
    );
    window.history.replaceState(null, '', '#ban-do-viet-nam');
    activeController = new VietnamUIController(appEl!, canvasHost!, (next) => mountModel(next));
  } else {
    document.title = 'Phòng trưng bày STEM 3D — 3 Căn phòng sản phẩm';
    canvasHost!.setAttribute(
      'aria-label',
      'Không gian 3 căn phòng trưng bày Cơ thể động vật, Cơ thể con người và Chuỗi thức ăn',
    );
    window.history.replaceState(null, '', '#phong-trung-bay');
    activeController = new GalleryUIController(appEl!, canvasHost!, (next) => mountModel(next));
  }
}

interface ResolvedRoute {
  model: UnifiedModelId;
  homeView?: HomeViewId;
}

function resolveRouteFromHash(hash: string): ResolvedRoute {
  const homeView = parseHomeViewFromHash(hash);
  if (homeView !== null) {
    return { model: 'home', homeView };
  }
  if (hash === '#ban-do-viet-nam') return { model: 'vietnam-map' };
  if (hash === '#phong-trung-bay') return { model: 'gallery' };
  if (hash === '#bach-dang') return { model: 'bach-dang' };
  if (hash === '#hai-ba-trung') return { model: 'hai-ba-trung' };
  if (hash === '#chuoi-thuc-an') return { model: 'food-chain' };
  if (hash === '#he-tieu-hoa') return { model: 'digestive' };
  if (hash === '#co-the-nguoi') return { model: 'body' };
  if (hash === '#co-the-ca') return { model: 'fish' };
  if (hash === '#chim-bo-cau') return { model: 'pigeon' };
  if (hash === '#co-the-cho') return { model: 'dog' };
  return { model: 'home', homeView: 'landing' };
}

const initialRoute = resolveRouteFromHash(window.location.hash);
mountModel(initialRoute.model, initialRoute.homeView);

window.addEventListener('hashchange', () => {
  const nextRoute = resolveRouteFromHash(window.location.hash);
  mountModel(nextRoute.model, nextRoute.homeView);
});

window.addEventListener('beforeunload', () => {
  activeController?.dispose();
});
