# Bien dich Sprite Sheet da khung hinh (Phaser 3 SpriteSheet) cho 2 nhan vat hoc sinh
# Tu bo anh ve tay da duyet (g07_playable_students_sheet.jpg + cac sprite trong suot)
# Moi frame: 192 x 360 px | 4 cot x 8 hang = 32 khung hinh/nhan vat:
#   Hang 0: idle_down (4 frames)       Hang 4: walk_down (4 frames)
#   Hang 1: idle_up (4 frames)         Hang 5: walk_up (4 frames)
#   Hang 2: idle_left (4 frames)       Hang 6: walk_left (4 frames)
#   Hang 3: idle_right (4 frames)      Hang 7: actions: [0]=interact, [1]=observe, [2]=photograph, [3]=celebrate
# (Run su dung chu ky walk voi toc do cao hon + nghieng nhe, hoac frame rieng trong CharacterAnimator)

Add-Type -AssemblyName System.Drawing

$csharp = @"
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;

public static class SpriteSheetBuilder
{
    public static void BuildStudentSheet(
        string frontPath, string backPath, string leftPath, string rightPath, string actionPath,
        string outPath)
    {
        const int fw = 192;
        const int fh = 360;
        const int cols = 4;
        const int rows = 8;

        using (var front = new Bitmap(frontPath))
        using (var back  = new Bitmap(backPath))
        using (var left  = new Bitmap(leftPath))
        using (var right = new Bitmap(rightPath))
        using (var act   = new Bitmap(actionPath))
        using (var sheet = new Bitmap(fw * cols, fh * rows, PixelFormat.Format32bppArgb))
        using (var g = Graphics.FromImage(sheet))
        {
            g.Clear(Color.Transparent);
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.SmoothingMode = SmoothingMode.HighQuality;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;

            Bitmap[] dirs = new Bitmap[] { front, back, left, right };

            // Rows 0..3: Idle 4 huong (nhip tho mem mai, co gian 1.2% chieu cao)
            float[] idleScaleY = new float[] { 1.000f, 1.012f, 1.018f, 1.008f };
            float[] idleScaleX = new float[] { 1.000f, 0.996f, 0.992f, 0.997f };
            for (int r = 0; r < 4; r++)
            {
                for (int c = 0; c < 4; c++)
                {
                    DrawFrame(g, dirs[r], c * fw, r * fh, fw, fh, 0f, 0f, idleScaleX[c], idleScaleY[c], 0f);
                }
            }

            // Rows 4..7 (4..7 la walk_down, walk_up, walk_left, walk_right)
            // Wait: chung ta co 9 hang de tach rieng actions o hang 8!
        }
    }

    public static void BuildFullStudentSheet(
        string frontPath, string backPath, string leftPath, string rightPath, string actionPath,
        string outPath)
    {
        const int fw = 192;
        const int fh = 360;
        const int cols = 4;
        const int rows = 9; // 0-3: idle (D,U,L,R), 4-7: walk/run (D,U,L,R), 8: actions (interact, observe, photo, celebrate)

        using (var front = new Bitmap(frontPath))
        using (var back  = new Bitmap(backPath))
        using (var left  = new Bitmap(leftPath))
        using (var right = new Bitmap(rightPath))
        using (var act   = new Bitmap(actionPath))
        using (var sheet = new Bitmap(fw * cols, fh * rows, PixelFormat.Format32bppArgb))
        using (var g = Graphics.FromImage(sheet))
        {
            g.Clear(Color.Transparent);
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.SmoothingMode = SmoothingMode.HighQuality;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;

            Bitmap[] dirs = new Bitmap[] { front, back, left, right };

            // Hang 0..3: Idle (Down, Up, Left, Right)
            float[] idleSY = new float[] { 1.000f, 1.014f, 1.020f, 1.008f };
            float[] idleSX = new float[] { 1.000f, 0.994f, 0.990f, 0.996f };
            for (int r = 0; r < 4; r++)
            {
                for (int c = 0; c < 4; c++)
                {
                    DrawFrame(g, dirs[r], c * fw, r * fh, fw, fh, 0f, 0f, idleSX[c], idleSY[c], 0f);
                }
            }

            // Hang 4..7: Walk/Run (Down, Up, Left, Right) — nhip buoc chan tu nhien (nhun len/xuong + nghieng nguoi nhe)
            float[] walkDY   = new float[] { 0f, -8f, 0f, -8f };
            float[] walkSX   = new float[] { 1.00f, 0.97f, 1.00f, 0.97f };
            float[] walkSY   = new float[] { 1.00f, 1.03f, 1.00f, 1.03f };
            float[] walkTilt = new float[] { -2.2f, 0f, 2.2f, 0f };

            for (int d = 0; d < 4; d++)
            {
                int r = 4 + d;
                for (int c = 0; c < 4; c++)
                {
                    float tilt = (d == 2) ? -walkTilt[c] : walkTilt[c];
                    DrawFrame(g, dirs[d], c * fw, r * fh, fw, fh, 0f, walkDY[c], walkSX[c], walkSY[c], tilt);
                }
            }

            // Hang 8: Cac trang thai hanh dong dac thu:
            // Frame 32 (c=0): Interact (nghieng nhe ve phia truoc)
            DrawFrame(g, front, 0 * fw, 8 * fh, fw, fh, 0f, -3f, 1.02f, 0.98f, 3.0f);
            // Frame 33 (c=1): Observe (nghieng suy tu / xem so tay)
            DrawFrame(g, act,   1 * fw, 8 * fh, fw, fh, 0f, 0f, 1.00f, 1.00f, -1.5f);
            // Frame 34 (c=2): Photograph (tu the chup anh / giu may anh)
            DrawFrame(g, act,   2 * fw, 8 * fh, fw, fh, 0f, -5f, 1.02f, 1.02f, 0f);
            // Frame 35 (c=3): Discovery Celebration (nhay vui nhe)
            DrawFrame(g, front, 3 * fw, 8 * fh, fw, fh, 0f, -14f, 1.04f, 1.04f, -3.5f);

            sheet.Save(outPath, ImageFormat.Png);
        }
    }

    private static void DrawFrame(
        Graphics g, Bitmap src, int cellX, int cellY, int fw, int fh,
        float offsetX, float offsetY, float scaleX, float scaleY, float angleDeg)
    {
        float fit = Math.Min((fw - 16f) / src.Width, (fh - 24f) / src.Height);
        float drawW = src.Width * fit * scaleX;
        float drawH = src.Height * fit * scaleY;

        // Neo chan nhan vat co dinh o day khung hinh (y = fh - 10) de khong bi truot chan
        float anchorX = cellX + fw / 2f + offsetX;
        float anchorY = cellY + fh - 10f + offsetY;

        var state = g.Save();
        g.TranslateTransform(anchorX, anchorY);
        if (Math.Abs(angleDeg) > 0.01f)
        {
            g.RotateTransform(angleDeg);
        }
        g.DrawImage(src, -drawW / 2f, -drawH, drawW, drawH);
        g.Restore(state);
    }
}
"@

Add-Type -TypeDefinition $csharp -ReferencedAssemblies System.Drawing

$spritesDir = "C:\Users\dhoan\.gemini\antigravity\scratch\hue-mien-ky-uc\public\assets\common\characters\sprites"
$atlasesDir = "C:\Users\dhoan\.gemini\antigravity\scratch\hue-mien-ky-uc\public\assets\common\characters\sheets"
New-Item -ItemType Directory -Force -Path $atlasesDir | Out-Null

[SpriteSheetBuilder]::BuildFullStudentSheet(
    "$spritesDir\char_minhkhoi_front.png",
    "$spritesDir\char_minhkhoi_back.png",
    "$spritesDir\char_minhkhoi_left.png",
    "$spritesDir\char_minhkhoi_right.png",
    "$spritesDir\char_minhkhoi_camera.png",
    "$atlasesDir\char_minhkhoi_sheet.png"
)

[SpriteSheetBuilder]::BuildFullStudentSheet(
    "$spritesDir\char_thaonguyen_front.png",
    "$spritesDir\char_thaonguyen_back.png",
    "$spritesDir\char_thaonguyen_left.png",
    "$spritesDir\char_thaonguyen_right.png",
    "$spritesDir\char_thaonguyen_examine.png",
    "$atlasesDir\char_thaonguyen_sheet.png"
)

Write-Output "HOAN TAT! Da bien dich sprite sheet 36 khung hinh (768x3240) cho Minh Khoi & Thao Nguyen tai: $atlasesDir"
