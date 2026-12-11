# Quy trinh Xu ly Tai nguyen 2D — Hue: Mien Ky Uc (Giai doan 02)
# Su dung C# LockBits de tach nen trong suot (Alpha PNG) toc do cao (<1 giay)
# va tao Bang Xem Truoc Truc Quan (Visual Preview Sheet).

Add-Type -AssemblyName System.Drawing

$csharpCode = @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class ArtPackProcessor
{
    public static void CropAndExtract(string sourcePath, int x, int y, int w, int h, string outPath, bool removeBg, int threshold)
    {
        using (var src = new Bitmap(sourcePath))
        using (var bmp = new Bitmap(w, h, PixelFormat.Format32bppArgb))
        {
            using (var g = Graphics.FromImage(bmp))
            {
                g.DrawImage(src, new Rectangle(0, 0, w, h), new Rectangle(x, y, w, h), GraphicsUnit.Pixel);
            }

            if (removeBg)
            {
                var rect = new Rectangle(0, 0, w, h);
                var data = bmp.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
                int byteCount = Math.Abs(data.Stride) * h;
                byte[] pixels = new byte[byteCount];
                Marshal.Copy(data.Scan0, pixels, 0, byteCount);

                int stride = data.Stride;
                byte refB = pixels[0];
                byte refG = pixels[1];
                byte refR = pixels[2];

                bool[] visited = new bool[w * h];
                Queue<int> q = new Queue<int>(w * 2 + h * 2);

                for (int ix = 0; ix < w; ix++)
                {
                    q.Enqueue(ix);
                    q.Enqueue((h - 1) * w + ix);
                }
                for (int iy = 1; iy < h - 1; iy++)
                {
                    q.Enqueue(iy * w);
                    q.Enqueue(iy * w + (w - 1));
                }

                while (q.Count > 0)
                {
                    int idx = q.Dequeue();
                    if (visited[idx]) continue;
                    visited[idx] = true;

                    int cx = idx % w;
                    int cy = idx / w;
                    int off = cy * stride + cx * 4;

                    byte b = pixels[off];
                    byte gVal = pixels[off + 1];
                    byte r = pixels[off + 2];

                    int dr = Math.Abs(r - refR);
                    int dg = Math.Abs(gVal - refG);
                    int db = Math.Abs(b - refB);

                    bool isWhite = (r >= threshold && gVal >= threshold && b >= threshold);
                    bool isNearRef = (dr <= 22 && dg <= 22 && db <= 22);

                    if (isWhite || isNearRef)
                    {
                        pixels[off + 3] = 0; // Transparent alpha
                        if (cx > 0 && !visited[idx - 1]) q.Enqueue(idx - 1);
                        if (cx < w - 1 && !visited[idx + 1]) q.Enqueue(idx + 1);
                        if (cy > 0 && !visited[idx - w]) q.Enqueue(idx - w);
                        if (cy < h - 1 && !visited[idx + w]) q.Enqueue(idx + w);
                    }
                }

                Marshal.Copy(pixels, 0, data.Scan0, byteCount);
                bmp.UnlockBits(data);
            }

            bmp.Save(outPath, ImageFormat.Png);
        }
    }

    public static void KeepLargestOpaqueComponent(string pngPath)
    {
        Bitmap bmp;
        using (var tmp = new Bitmap(pngPath))
        {
            bmp = new Bitmap(tmp.Width, tmp.Height, PixelFormat.Format32bppArgb);
            using (var g = Graphics.FromImage(bmp)) { g.DrawImage(tmp, 0, 0); }
        }
        int w = bmp.Width, h = bmp.Height;
        var rect = new Rectangle(0, 0, w, h);
        var data = bmp.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        int byteCount = Math.Abs(data.Stride) * h;
        byte[] pixels = new byte[byteCount];
        Marshal.Copy(data.Scan0, pixels, 0, byteCount);
        int stride = data.Stride;

        int[] compId = new int[w * h];
        int bestComp = 0, bestSize = 0, nextComp = 1;
        Queue<int> q = new Queue<int>();

        for (int i = 0; i < w * h; i++)
        {
            if (compId[i] != 0) continue;
            int cx = i % w, cy = i / w;
            if (pixels[cy * stride + cx * 4 + 3] == 0) continue;

            int cid = nextComp++;
            int size = 0;
            compId[i] = cid;
            q.Enqueue(i);
            while (q.Count > 0)
            {
                int cur = q.Dequeue();
                size++;
                int x = cur % w, y = cur / w;
                int[] nbs = new int[] {
                    x > 0 ? cur - 1 : -1,
                    x < w - 1 ? cur + 1 : -1,
                    y > 0 ? cur - w : -1,
                    y < h - 1 ? cur + w : -1
                };
                foreach (int nb in nbs)
                {
                    if (nb >= 0 && compId[nb] == 0)
                    {
                        int nx = nb % w, ny = nb / w;
                        if (pixels[ny * stride + nx * 4 + 3] > 0)
                        {
                            compId[nb] = cid;
                            q.Enqueue(nb);
                        }
                    }
                }
            }
            if (size > bestSize) { bestSize = size; bestComp = cid; }
        }

        for (int i = 0; i < w * h; i++)
        {
            if (compId[i] != 0 && compId[i] != bestComp)
            {
                int cx = i % w, cy = i / w;
                pixels[cy * stride + cx * 4 + 3] = 0;
            }
        }

        Marshal.Copy(pixels, 0, data.Scan0, byteCount);
        bmp.UnlockBits(data);
        bmp.Save(pngPath, ImageFormat.Png);
        bmp.Dispose();
    }
}
"@

Add-Type -TypeDefinition $csharpCode -ReferencedAssemblies System.Drawing

$projectRoot = "C:\Users\dhoan\.gemini\antigravity\scratch\hue-mien-ky-uc"
$assetsRoot  = Join-Path $projectRoot "public\assets"
$ch01Master  = Join-Path $assetsRoot "chapters\ch01_hoang_thanh\master"
$ch01Sprites = Join-Path $assetsRoot "chapters\ch01_hoang_thanh\sprites"
$previewDir  = Join-Path $projectRoot "docs\art_preview"

$dirs = @(
    "$ch01Sprites\ground",
    "$ch01Sprites\architecture",
    "$ch01Sprites\foreground",
    "$ch01Sprites\props",
    "$ch01Sprites\npcs",
    "$ch01Sprites\portraits",
    "$assetsRoot\common\characters\sprites",
    "$previewDir"
)
foreach ($d in $dirs) { New-Item -ItemType Directory -Force -Path $d | Out-Null }

Write-Output "1/5 Tach lop Kien truc & Tien canh (Nhom 1 & 2)..."
[ArtPackProcessor]::CropAndExtract("$ch01Master\g01_ngomon_nguphung_sheet.jpg",  20, 245, 960, 500, "$ch01Sprites\architecture\arch_ngomon_base.png", $true, 238)
[ArtPackProcessor]::KeepLargestOpaqueComponent("$ch01Sprites\architecture\arch_ngomon_base.png")
[ArtPackProcessor]::CropAndExtract("$ch01Master\g01_ngomon_nguphung_sheet.jpg", 530,  25, 795, 450, "$ch01Sprites\foreground\fg_nguphung_pavilion_roof.png", $true, 238)
[ArtPackProcessor]::KeepLargestOpaqueComponent("$ch01Sprites\foreground\fg_nguphung_pavilion_roof.png")

[ArtPackProcessor]::CropAndExtract("$ch01Master\g02_palace_corridor_wall_sheet.jpg",  15,  40, 755, 685, "$ch01Sprites\architecture\arch_thaihoa_palace.png", $true, 238)
[ArtPackProcessor]::CropAndExtract("$ch01Master\g02_palace_corridor_wall_sheet.jpg", 770,  35, 540, 390, "$ch01Sprites\architecture\arch_tavu_corridor.png", $true, 238)
[ArtPackProcessor]::CropAndExtract("$ch01Master\g02_palace_corridor_wall_sheet.jpg", 785, 375, 510, 345, "$ch01Sprites\architecture\arch_palace_wall.png", $true, 238)
[ArtPackProcessor]::KeepLargestOpaqueComponent("$ch01Sprites\architecture\arch_palace_wall.png")

Write-Output "2/5 Tach lop Nen dat, Da thanh, Ho sen & Cau Trung Dao (Nhom 3 & 4)..."
[ArtPackProcessor]::CropAndExtract("$ch01Master\g03_g04_ground_water_bridge_sheet.jpg",  82,  82, 538, 271, "$ch01Sprites\ground\ground_battrang_tiles.png", $false, 255)
[ArtPackProcessor]::CropAndExtract("$ch01Master\g03_g04_ground_water_bridge_sheet.jpg",  75, 415, 275, 110, "$ch01Sprites\ground\ground_bluestone_path.png", $true, 235)
[ArtPackProcessor]::CropAndExtract("$ch01Master\g03_g04_ground_water_bridge_sheet.jpg", 365, 410, 265, 295, "$ch01Sprites\ground\ground_stone_stairs.png", $true, 235)
[ArtPackProcessor]::CropAndExtract("$ch01Master\g03_g04_ground_water_bridge_sheet.jpg", 722,  82, 156, 126, "$ch01Sprites\ground\water_thaidich_f1.png", $false, 255)
[ArtPackProcessor]::CropAndExtract("$ch01Master\g03_g04_ground_water_bridge_sheet.jpg", 912,  82, 156, 126, "$ch01Sprites\ground\water_thaidich_f2.png", $false, 255)
[ArtPackProcessor]::CropAndExtract("$ch01Master\g03_g04_ground_water_bridge_sheet.jpg", 1105,  82, 156, 126, "$ch01Sprites\ground\water_thaidich_f3.png", $false, 255)
[ArtPackProcessor]::CropAndExtract("$ch01Master\g03_g04_ground_water_bridge_sheet.jpg", 745, 425, 505, 275, "$ch01Sprites\architecture\bridge_cau_trungdao.png", $true, 235)

Write-Output "3/5 Tach lop Thuc vat, Dao cu di san & Hoa van gom (Nhom 5 & 6)..."
[ArtPackProcessor]::CropAndExtract("$ch01Master\g05_g06_flora_props_ceramics_sheet.jpg",  90,  25, 375, 280, "$ch01Sprites\props\veg_frangipani_tree.png", $true, 238)
[ArtPackProcessor]::CropAndExtract("$ch01Master\g05_g06_flora_props_ceramics_sheet.jpg", 480,  20, 390, 285, "$ch01Sprites\props\veg_poinciana_tree.png", $true, 238)
[ArtPackProcessor]::CropAndExtract("$ch01Master\g05_g06_flora_props_ceramics_sheet.jpg", 900,  50, 345, 250, "$ch01Sprites\props\veg_garden_bushes.png", $true, 238)
[ArtPackProcessor]::CropAndExtract("$ch01Master\g05_g06_flora_props_ceramics_sheet.jpg",  70, 315, 200, 245, "$ch01Sprites\props\prop_mandarin_stele.png", $true, 238)
[ArtPackProcessor]::CropAndExtract("$ch01Master\g05_g06_flora_props_ceramics_sheet.jpg", 310, 330, 220, 225, "$ch01Sprites\props\prop_bronze_cauldron.png", $true, 238)
[ArtPackProcessor]::CropAndExtract("$ch01Master\g05_g06_flora_props_ceramics_sheet.jpg", 555, 340, 225, 220, "$ch01Sprites\props\prop_bonsai_pot.png", $true, 238)
[ArtPackProcessor]::CropAndExtract("$ch01Master\g05_g06_flora_props_ceramics_sheet.jpg", 815, 315, 165, 245, "$ch01Sprites\props\prop_stone_lantern.png", $true, 238)
[ArtPackProcessor]::CropAndExtract("$ch01Master\g05_g06_flora_props_ceramics_sheet.jpg", 1015, 315, 265, 245, "$ch01Sprites\props\prop_binh_phong.png", $true, 238)
[ArtPackProcessor]::CropAndExtract("$ch01Master\g05_g06_flora_props_ceramics_sheet.jpg",  65, 565, 270, 170, "$ch01Sprites\props\motif_hoang_luu_ly.png", $true, 238)
[ArtPackProcessor]::CropAndExtract("$ch01Master\g05_g06_flora_props_ceramics_sheet.jpg", 375, 565, 270, 170, "$ch01Sprites\props\motif_thanh_luu_ly.png", $true, 238)
[ArtPackProcessor]::CropAndExtract("$ch01Master\g05_g06_flora_props_ceramics_sheet.jpg", 695, 585, 265, 135, "$ch01Sprites\props\motif_phap_lam_panel.png", $true, 238)
[ArtPackProcessor]::CropAndExtract("$ch01Master\g05_g06_flora_props_ceramics_sheet.jpg", 1005, 565, 270, 170, "$ch01Sprites\props\motif_ceramic_dragon.png", $true, 238)

Write-Output "4/5 Tach lop Nhan vat, NPC & Chan dung doi thoai (Nhom 7, 8, 9)..."
[ArtPackProcessor]::CropAndExtract("$assetsRoot\common\characters\g07_playable_students_sheet.jpg",   80,  30, 175, 345, "$assetsRoot\common\characters\sprites\char_minhkhoi_front.png", $true, 240)
[ArtPackProcessor]::CropAndExtract("$assetsRoot\common\characters\g07_playable_students_sheet.jpg",  335,  30, 175, 345, "$assetsRoot\common\characters\sprites\char_minhkhoi_back.png", $true, 240)
[ArtPackProcessor]::CropAndExtract("$assetsRoot\common\characters\g07_playable_students_sheet.jpg",  595,  30, 175, 345, "$assetsRoot\common\characters\sprites\char_minhkhoi_left.png", $true, 240)
[ArtPackProcessor]::CropAndExtract("$assetsRoot\common\characters\g07_playable_students_sheet.jpg",  835,  30, 175, 345, "$assetsRoot\common\characters\sprites\char_minhkhoi_right.png", $true, 240)
[ArtPackProcessor]::CropAndExtract("$assetsRoot\common\characters\g07_playable_students_sheet.jpg", 1070,  30, 195, 345, "$assetsRoot\common\characters\sprites\char_minhkhoi_camera.png", $true, 240)

[ArtPackProcessor]::CropAndExtract("$assetsRoot\common\characters\g07_playable_students_sheet.jpg",   80, 390, 175, 350, "$assetsRoot\common\characters\sprites\char_thaonguyen_front.png", $true, 240)
[ArtPackProcessor]::CropAndExtract("$assetsRoot\common\characters\g07_playable_students_sheet.jpg",  335, 390, 175, 350, "$assetsRoot\common\characters\sprites\char_thaonguyen_back.png", $true, 240)
[ArtPackProcessor]::CropAndExtract("$assetsRoot\common\characters\g07_playable_students_sheet.jpg",  595, 390, 175, 350, "$assetsRoot\common\characters\sprites\char_thaonguyen_left.png", $true, 240)
[ArtPackProcessor]::CropAndExtract("$assetsRoot\common\characters\g07_playable_students_sheet.jpg",  835, 390, 175, 350, "$assetsRoot\common\characters\sprites\char_thaonguyen_right.png", $true, 240)
[ArtPackProcessor]::CropAndExtract("$assetsRoot\common\characters\g07_playable_students_sheet.jpg", 1070, 390, 195, 350, "$assetsRoot\common\characters\sprites\char_thaonguyen_examine.png", $true, 240)

[ArtPackProcessor]::CropAndExtract("$ch01Master\g08_npcs_sheet.jpg",  40,  95, 195, 590, "$ch01Sprites\npcs\npc_lanhuong_front.png", $true, 240)
[ArtPackProcessor]::CropAndExtract("$ch01Master\g08_npcs_sheet.jpg", 455,  95, 225, 590, "$ch01Sprites\npcs\npc_baoson_front.png", $true, 240)
[ArtPackProcessor]::CropAndExtract("$ch01Master\g08_npcs_sheet.jpg", 900,  95, 215, 590, "$ch01Sprites\npcs\npc_tranlam_front.png", $true, 240)

[ArtPackProcessor]::CropAndExtract("$ch01Master\g09_dialogue_portraits_sheet.jpg",   25, 200, 245, 360, "$ch01Sprites\portraits\portrait_minhkhoi.png", $true, 240)
[ArtPackProcessor]::CropAndExtract("$ch01Master\g09_dialogue_portraits_sheet.jpg",  285, 200, 245, 360, "$ch01Sprites\portraits\portrait_thaonguyen.png", $true, 240)
[ArtPackProcessor]::CropAndExtract("$ch01Master\g09_dialogue_portraits_sheet.jpg",  540, 200, 250, 360, "$ch01Sprites\portraits\portrait_lanhuong.png", $true, 240)
[ArtPackProcessor]::CropAndExtract("$ch01Master\g09_dialogue_portraits_sheet.jpg",  795, 200, 260, 360, "$ch01Sprites\portraits\portrait_baoson.png", $true, 240)
[ArtPackProcessor]::CropAndExtract("$ch01Master\g09_dialogue_portraits_sheet.jpg", 1060, 200, 260, 360, "$ch01Sprites\portraits\portrait_tranlam.png", $true, 240)

Write-Output "5/5 Tao Bang Xem Truoc Truc Quan (Visual Preview Sheet 2400x1620)..."
$sheetW = 2400
$sheetH = 1620
$canvas = [System.Drawing.Bitmap]::new($sheetW, $sheetH)
$gr = [System.Drawing.Graphics]::FromImage($canvas)
$gr.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$gr.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$gr.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

$bgBrush     = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(244, 236, 216))
$headerBrush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(62, 39, 35))
$goldPen     = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(201, 151, 56), 4)
$borderPen   = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(158, 128, 86), 2)
$ivoryBrush  = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(244, 236, 216))
$goldBrush   = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(224, 184, 92))
$darkBrush   = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(62, 39, 35))

$titleFont = [System.Drawing.Font]::new("Segoe UI", 28, [System.Drawing.FontStyle]::Bold)
$subFont   = [System.Drawing.Font]::new("Segoe UI", 13, [System.Drawing.FontStyle]::Regular)
$labelFont = [System.Drawing.Font]::new("Segoe UI", 12, [System.Drawing.FontStyle]::Bold)

$gr.FillRectangle($bgBrush, 0, 0, $sheetW, $sheetH)
$gr.FillRectangle($headerBrush, 0, 0, $sheetW, 110)
$gr.DrawLine($goldPen, 0, 110, $sheetW, 110)

$gr.DrawString("HUE: MIEN KY UC — VISUAL PREVIEW SHEET (CHUONG 01: HOANG THANH HUE)", $titleFont, $ivoryBrush, 40, 18)
$gr.DrawString("Giai doan 02: Bo Tai nguyen My thuat 2D Ve tay Cao cap (10 Nhom Tai nguyen + Mockup Boi canh + Tach lop PNG Trong suot)", $subFont, $goldBrush, 42, 70)

$cards = @(
    @{ Path = "$ch01Master\g01_ngomon_nguphung_sheet.jpg";            Title = "01. Ngo Mon & Lau Ngu Phung (Nen + Mai)" },
    @{ Path = "$ch01Master\g02_palace_corridor_wall_sheet.jpg";       Title = "02. Dien Thai Hoa, Ta Vu & Tuong co" },
    @{ Path = "$ch01Master\g03_g04_ground_water_bridge_sheet.jpg";    Title = "03 & 04. Gach Bat Trang, Ho sen & Cau Trung Dao" },
    @{ Path = "$ch01Master\g05_g06_flora_props_ceramics_sheet.jpg";   Title = "05 & 06. Thuc vat, Dao cu & Hoa van Gom" },
    @{ Path = "$assetsRoot\common\characters\g07_playable_students_sheet.jpg"; Title = "07. Hai Nhan vat Hoc sinh (Minh Khoi & Thao Nguyen)" },
    @{ Path = "$ch01Master\g08_npcs_sheet.jpg";                       Title = "08. Ba NPC Chinh (Lan Huong, Bao Son, Tran Lam)" },
    @{ Path = "$ch01Master\g09_dialogue_portraits_sheet.jpg";         Title = "09. Bo 5 Chan dung Doi thoai Ve tay" },
    @{ Path = "$assetsRoot\worldmap\g10a_title_background.jpg";       Title = "10A. Tranh Nen Man hinh Mo dau (Ngo Mon)" },
    @{ Path = "$assetsRoot\common\ui\g10b_hud_menu_ui_kit.jpg";       Title = "10B. Bo Vat lieu HUD, Hop thoai & So tay" },
    @{ Path = "$previewDir\ch01_environment_mockup.jpg";              Title = "MOCKUP. Boi canh In-Game Hoang thanh Hue" }
)

$cols = 5; $cardW = 440; $cardH = 248; $gapX = 32; $gapY = 62; $startX = 36; $startY = 140
for ($i = 0; $i -lt $cards.Count; $i++) {
    $r = [int]([Math]::Floor($i / $cols))
    $c = $i % $cols
    $x = $startX + $c * ($cardW + $gapX)
    $y = $startY + $r * ($cardH + $gapY)
    $img = [System.Drawing.Image]::FromFile($cards[$i].Path)
    $gr.DrawImage($img, $x, $y, $cardW, $cardH)
    $gr.DrawRectangle($borderPen, $x, $y, $cardW, $cardH)
    $gr.DrawString($cards[$i].Title, $labelFont, $darkBrush, $x, $y + $cardH + 6)
    $img.Dispose()
}

$alphaY = 785
$gr.FillRectangle($headerBrush, 36, $alphaY, $sheetW - 72, 42)
$gr.DrawString("KIEM CHUNG TACH LOP PNG TRONG SUOT (ALPHA TRANSPARENCY — ARCHITECTURE / FOREGROUND / CHARACTERS / PORTRAITS)", $labelFont, $goldBrush, 52, $alphaY + 11)

$chkY = $alphaY + 52
$chkH = 740
$c1 = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(232, 228, 218))
$c2 = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(212, 207, 196))
$tile = 24
for ($py = $chkY; $py -lt ($chkY + $chkH); $py += $tile) {
    for ($px = 36; $px -lt ($sheetW - 36); $px += $tile) {
        $isAlt = ((([int]([Math]::Floor($px / $tile))) + ([int]([Math]::Floor($py / $tile)))) % 2) -eq 0
        $wDraw = [Math]::Min($tile, ($sheetW - 36) - $px)
        $hDraw = [Math]::Min($tile, ($chkY + $chkH) - $py)
        $gr.FillRectangle($(if ($isAlt) { $c1 } else { $c2 }), $px, $py, $wDraw, $hDraw)
    }
}
$gr.DrawRectangle($borderPen, 36, $chkY, $sheetW - 72, $chkH)

$alphaSamples = @(
    @{ Path = "$ch01Sprites\architecture\arch_ngomon_base.png";        X = 55;   Y = $chkY + 25;  W = 540; H = 280; Label = "Layer 4: Ngo Mon Base" },
    @{ Path = "$ch01Sprites\foreground\fg_nguphung_pavilion_roof.png"; X = 620;  Y = $chkY + 25;  W = 500; H = 280; Label = "Layer 10 (Occlusion): Lau Ngu Phung" },
    @{ Path = "$ch01Sprites\architecture\arch_thaihoa_palace.png";     X = 1150; Y = $chkY + 15;  W = 350; H = 310; Label = "Layer 4: Dien Thai Hoa" },
    @{ Path = "$ch01Sprites\architecture\bridge_cau_trungdao.png";     X = 1540; Y = $chkY + 60;  W = 380; H = 210; Label = "Layer 2/4: Cau Trung Dao" },
    @{ Path = "$ch01Sprites\props\veg_frangipani_tree.png";            X = 1955; Y = $chkY + 35;  W = 360; H = 265; Label = "Layer 6/10: Cay Su Co thu" },

    @{ Path = "$ch01Sprites\props\prop_mandarin_stele.png";            X = 65;   Y = $chkY + 390; W = 175; H = 215; Label = "Prop: Bia Pham trat" },
    @{ Path = "$ch01Sprites\props\prop_binh_phong.png";                X = 270;  Y = $chkY + 390; W = 250; H = 230; Label = "Prop: Binh phong" },
    @{ Path = "$assetsRoot\common\characters\sprites\char_minhkhoi_front.png";   X = 560; Y = $chkY + 375; W = 150; H = 295; Label = "Minh Khoi" },
    @{ Path = "$assetsRoot\common\characters\sprites\char_thaonguyen_front.png"; X = 735; Y = $chkY + 375; W = 150; H = 295; Label = "Thao Nguyen" },
    @{ Path = "$ch01Sprites\npcs\npc_lanhuong_front.png";              X = 925;  Y = $chkY + 375; W = 115; H = 295; Label = "Co Lan Huong" },
    @{ Path = "$ch01Sprites\npcs\npc_baoson_front.png";                X = 1070; Y = $chkY + 375; W = 125; H = 295; Label = "Chu Bao Son" },
    @{ Path = "$ch01Sprites\npcs\npc_tranlam_front.png";               X = 1225; Y = $chkY + 375; W = 120; H = 295; Label = "Bac Tran Lam" },
    @{ Path = "$ch01Sprites\portraits\portrait_minhkhoi.png";          X = 1400; Y = $chkY + 410; W = 175; H = 255; Label = "Portrait: Minh Khoi" },
    @{ Path = "$ch01Sprites\portraits\portrait_thaonguyen.png";        X = 1590; Y = $chkY + 410; W = 175; H = 255; Label = "Portrait: Thao Nguyen" },
    @{ Path = "$ch01Sprites\portraits\portrait_lanhuong.png";          X = 1780; Y = $chkY + 410; W = 175; H = 255; Label = "Portrait: Lan Huong" },
    @{ Path = "$ch01Sprites\portraits\portrait_baoson.png";            X = 1970; Y = $chkY + 410; W = 175; H = 255; Label = "Portrait: Bao Son" },
    @{ Path = "$ch01Sprites\portraits\portrait_tranlam.png";           X = 2160; Y = $chkY + 410; W = 175; H = 255; Label = "Portrait: Tran Lam" }
)

foreach ($s in $alphaSamples) {
    $img = [System.Drawing.Image]::FromFile($s.Path)
    $gr.DrawImage($img, $s.X, $s.Y, $s.W, $s.H)
    $gr.DrawString($s.Label, $subFont, $darkBrush, $s.X, $s.Y + $s.H + 4)
    $img.Dispose()
}

$previewOut = Join-Path $previewDir "CH01_VISUAL_PREVIEW_SHEET.png"
$canvas.Save($previewOut, [System.Drawing.Imaging.ImageFormat]::Png)
$gr.Dispose()
$canvas.Dispose()

Write-Output "HOAN TAT! Da xuat 34 tep PNG trong suot & Visual Preview Sheet: $previewOut"
