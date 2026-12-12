import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../../config/gameConfig';
import { HUE_PALETTE } from '../../config/qualityPresets';

export class LoadingScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.LOADING);
  }

  preload(): void {
    this.cameras.main.setBackgroundColor('#1e1613');

    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    this.add
      .text(cx, cy - 110, 'HUẾ: MIỀN KÝ ỨC', {
        fontFamily: '"Times New Roman", "Segoe UI", serif',
        fontSize: '54px',
        fontStyle: 'bold',
        color: HUE_PALETTE.ivoryHex,
      })
      .setOrigin(0.5);

    this.add
      .text(cx, cy - 52, 'Đang tải tài nguyên mỹ thuật Chương 01: Hoàng thành Huế...', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '22px',
        color: HUE_PALETTE.goldBrightHex,
      })
      .setOrigin(0.5);

    const barWidth = 680;
    const barHeight = 24;
    this.add
      .rectangle(cx, cy + 20, barWidth + 8, barHeight + 8, HUE_PALETTE.darkWood)
      .setStrokeStyle(2, HUE_PALETTE.gold);

    const progressFill = this.add.rectangle(cx - barWidth / 2, cy + 20, 0, barHeight, HUE_PALETTE.gold).setOrigin(0, 0.5);
    const percentText = this.add
      .text(cx, cy + 68, '0%', {
        fontFamily: '"Segoe UI", system-ui, sans-serif',
        fontSize: '20px',
        color: HUE_PALETTE.ivoryHex,
      })
      .setOrigin(0.5);

    this.load.on('progress', (value: number) => {
      progressFill.width = Math.max(8, barWidth * value);
      percentText.setText(`${Math.round(value * 100)}%`);
    });

    // Bản đồ chuẩn Tiled JSON 11 lớp (Chương 01: Hoàng thành Huế & Nội điện Điện Thái Hòa)
    const ch01Maps = 'assets/chapters/ch01_hoang_thanh/maps';
    this.load.json('map_ch01_imperial_courtyard', `${ch01Maps}/ch01_imperial_courtyard.json`);
    this.load.json('map_ch01_thaihoa_hall', `${ch01Maps}/ch01_thaihoa_hall.json`);

    // Nạp toàn bộ tài nguyên mỹ thuật đã kiểm duyệt từ Giai đoạn 02 + Bản đồ Thế giới Huế
    this.load.image('bg_title_hue', 'assets/worldmap/g10a_title_background.jpg');
    this.load.image('hue_world_map', 'assets/world_map/hue_world_map.jpg');

    // Mặt nền & nước Chương 01
    const ch01 = 'assets/chapters/ch01_hoang_thanh/sprites';
    this.load.image('ground_battrang_tiles', `${ch01}/ground/ground_battrang_tiles.png`);
    this.load.image('ground_bluestone_path', `${ch01}/ground/ground_bluestone_path.png`);
    this.load.image('ground_stone_stairs', `${ch01}/ground/ground_stone_stairs.png`);
    this.load.image('water_thaidich_f1', `${ch01}/ground/water_thaidich_f1.png`);
    this.load.image('water_thaidich_f2', `${ch01}/ground/water_thaidich_f2.png`);
    this.load.image('water_thaidich_f3', `${ch01}/ground/water_thaidich_f3.png`);

    // Kiến trúc & Tiền cảnh che khuất
    this.load.image('arch_ngomon_base', `${ch01}/architecture/arch_ngomon_base.png`);
    this.load.image('fg_nguphung_pavilion_roof', `${ch01}/foreground/fg_nguphung_pavilion_roof.png`);
    this.load.image('arch_thaihoa_palace', `${ch01}/architecture/arch_thaihoa_palace.png`);
    this.load.image('arch_tavu_corridor', `${ch01}/architecture/arch_tavu_corridor.png`);
    this.load.image('arch_palace_wall', `${ch01}/architecture/arch_palace_wall.png`);
    this.load.image('bridge_cau_trungdao', `${ch01}/architecture/bridge_cau_trungdao.png`);

    // Thực vật & Đạo cụ di sản
    this.load.image('veg_frangipani_tree', `${ch01}/props/veg_frangipani_tree.png`);
    this.load.image('veg_poinciana_tree', `${ch01}/props/veg_poinciana_tree.png`);
    this.load.image('veg_garden_bushes', `${ch01}/props/veg_garden_bushes.png`);
    this.load.image('prop_mandarin_stele', `${ch01}/props/prop_mandarin_stele.png`);
    this.load.image('prop_bronze_cauldron', `${ch01}/props/prop_bronze_cauldron.png`);
    this.load.image('prop_bonsai_pot', `${ch01}/props/prop_bonsai_pot.png`);
    this.load.image('prop_stone_lantern', `${ch01}/props/prop_stone_lantern.png`);
    this.load.image('prop_binh_phong', `${ch01}/props/prop_binh_phong.png`);

    // Họa tiết gốm & pháp lam cho Mini-game Phục chế
    this.load.image('motif_hoang_luu_ly', `${ch01}/props/motif_hoang_luu_ly.png`);
    this.load.image('motif_thanh_luu_ly', `${ch01}/props/motif_thanh_luu_ly.png`);
    this.load.image('motif_phap_lam_panel', `${ch01}/props/motif_phap_lam_panel.png`);
    this.load.image('motif_ceramic_dragon', `${ch01}/props/motif_ceramic_dragon.png`);

    // Hai nhân vật học sinh (Sprite Sheet 36 khung hình 192x360 + ảnh tĩnh chọn nhân vật)
    const chars = 'assets/common/characters/sprites';
    const sheets = 'assets/common/characters/sheets';
    this.load.spritesheet('char_minhkhoi_sheet', `${sheets}/char_minhkhoi_sheet.png`, {
      frameWidth: 192,
      frameHeight: 360,
    });
    this.load.spritesheet('char_thaonguyen_sheet', `${sheets}/char_thaonguyen_sheet.png`, {
      frameWidth: 192,
      frameHeight: 360,
    });
    this.load.spritesheet('char_minhkhoi_walk8_sheet', `${sheets}/char_minhkhoi_walk8_sheet.png`, {
      frameWidth: 192,
      frameHeight: 360,
    });
    this.load.spritesheet('char_thaonguyen_walk8_sheet', `${sheets}/char_thaonguyen_walk8_sheet.png`, {
      frameWidth: 192,
      frameHeight: 360,
    });
    this.load.image('char_minhkhoi_front', `${chars}/char_minhkhoi_front.png`);
    this.load.image('char_thaonguyen_front', `${chars}/char_thaonguyen_front.png`);

    // 6 NPC & Chân dung đối thoại Chương 01
    this.load.image('npc_lanhuong_front', `${ch01}/npcs/npc_lanhuong_front.png`);
    this.load.image('npc_baoson_front', `${ch01}/npcs/npc_baoson_front.png`);
    this.load.image('npc_tranlam_front', `${ch01}/npcs/npc_tranlam_front.png`);
    this.load.image('npc_minhquan_front', `${ch01}/npcs/npc_minhquan_front.png`);
    this.load.image('npc_minhtin_front', `${ch01}/npcs/npc_minhtin_front.png`);
    this.load.image('npc_thuha_front', `${ch01}/npcs/npc_thuha_front.png`);

    this.load.image('portrait_minhkhoi', `${ch01}/portraits/portrait_minhkhoi.png`);
    this.load.image('portrait_thaonguyen', `${ch01}/portraits/portrait_thaonguyen.png`);
    this.load.image('portrait_lanhuong', `${ch01}/portraits/portrait_lanhuong.png`);
    this.load.image('portrait_baoson', `${ch01}/portraits/portrait_baoson.png`);
    this.load.image('portrait_tranlam', `${ch01}/portraits/portrait_tranlam.png`);
    this.load.image('portrait_minhquan', `${ch01}/portraits/portrait_minhquan.png`);
    this.load.image('portrait_minhtin', `${ch01}/portraits/portrait_minhtin.png`);
    this.load.image('portrait_thuha', `${ch01}/portraits/portrait_thuha.png`);
  }

  create(): void {
    this.scene.start(SCENE_KEYS.MAIN_MENU);
  }
}
