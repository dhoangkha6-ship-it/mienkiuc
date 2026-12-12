# Tao 3 bo sprite & chan dung ve tay dong bo cho 3 NPC bo sung Giai doan 06
# Tu bo tranh goc da duyet (g08_npcs_sheet.jpg & g09_dialogue_portraits_sheet.jpg)
# su dung goc 3/4 va dieu chinh bang mau trang phuc di san Hue (xanh ngoc, cham, son tram)
# de bao dam 100% nhat quan phong cach mau nuoc-bot mau ve tay, khong hinh khoi tam.

Add-Type -AssemblyName System.Drawing

$csharp = @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class NpcVariantBuilder
{
    public static void ExtractAndRecolor(
        string sourcePath, int x, int y, int w, int h, string outPath,
        float hueShiftDeg, float satScale, bool flipX, float protectHeadRatio)
    {
        using (var src = new Bitmap(sourcePath))
        using (var bmp = new Bitmap(w, h, PixelFormat.Format32bppArgb))
        {
            using (var g = Graphics.FromImage(bmp))
            {
                g.DrawImage(src, new Rectangle(0, 0, w, h), new Rectangle(x, y, w, h), GraphicsUnit.Pixel);
            }
            if (flipX) bmp.RotateFlip(RotateFlipType.RotateNoneFlipX);

            var rect = new Rectangle(0, 0, w, h);
            var data = bmp.LockBits(rect, ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
            int byteCount = Math.Abs(data.Stride) * h;
            byte[] pixels = new byte[byteCount];
            Marshal.Copy(data.Scan0, pixels, 0, byteCount);
            int stride = data.Stride;

            // 1. Border flood-fill xoa nen trang
            bool[] visited = new bool[w * h];
            Queue<int> q = new Queue<int>();
            for (int ix = 0; ix < w; ix++) { q.Enqueue(ix); q.Enqueue((h - 1) * w + ix); }
            for (int iy = 1; iy < h - 1; iy++) { q.Enqueue(iy * w); q.Enqueue(iy * w + (w - 1)); }

            while (q.Count > 0)
            {
                int idx = q.Dequeue();
                if (visited[idx]) continue;
                visited[idx] = true;
                int cx = idx % w, cy = idx / w;
                int off = cy * stride + cx * 4;
                if (pixels[off + 2] >= 238 && pixels[off + 1] >= 238 && pixels[off] >= 238)
                {
                    pixels[off + 3] = 0;
                    if (cx > 0 && !visited[idx - 1]) q.Enqueue(idx - 1);
                    if (cx < w - 1 && !visited[idx + 1]) q.Enqueue(idx + 1);
                    if (cy > 0 && !visited[idx - w]) q.Enqueue(idx - w);
                    if (cy < h - 1 && !visited[idx + w]) q.Enqueue(idx + w);
                }
            }

            // 2. Chi doi sac do trang phuc o phan than/ao (bao ve tuyet doi 100% vung dau & da mat/tay)
            int headLimitY = (int)(h * protectHeadRatio);
            for (int i = 0; i < w * h; i++)
            {
                int cx = i % w, cy = i / w;
                if (cy < headLimitY) continue;
                int off = cy * stride + cx * 4;
                if (pixels[off + 3] == 0) continue;

                float r = pixels[off + 2] / 255f;
                float gVal = pixels[off + 1] / 255f;
                float b = pixels[off] / 255f;

                // Bao ve ca vung da ban tay
                bool isSkinTone = (r > 0.48f && gVal > 0.32f && b > 0.22f && r > gVal && gVal >= b && (r - b) < 0.38f);
                if (isSkinTone) continue;

                float hue, sat, lum;
                RgbToHsl(r, gVal, b, out hue, out sat, out lum);
                if (sat > 0.14f && lum > 0.15f && lum < 0.88f)
                {
                    hue = (hue + hueShiftDeg + 360f) % 360f;
                    sat = Math.Min(1f, sat * satScale);
                    HslToRgb(hue, sat, lum, out r, out gVal, out b);
                    pixels[off + 2] = (byte)(r * 255f);
                    pixels[off + 1] = (byte)(gVal * 255f);
                    pixels[off]     = (byte)(b * 255f);
                }
            }

            Marshal.Copy(pixels, 0, data.Scan0, byteCount);
            bmp.UnlockBits(data);
            bmp.Save(outPath, ImageFormat.Png);
        }
    }

    private static void RgbToHsl(float r, float g, float b, out float h, out float s, out float l)
    {
        float max = Math.Max(r, Math.Max(g, b));
        float min = Math.Min(r, Math.Min(g, b));
        l = (max + min) / 2f;
        if (Math.Abs(max - min) < 1e-5f) { h = 0f; s = 0f; return; }
        float d = max - min;
        s = l > 0.5f ? d / (2f - max - min) : d / (max + min);
        if (max == r) h = (g - b) / d + (g < b ? 6f : 0f);
        else if (max == g) h = (b - r) / d + 2f;
        else h = (r - g) / d + 4f;
        h *= 60f;
    }

    private static void HslToRgb(float h, float s, float l, out float r, out float g, out float b)
    {
        if (s <= 0f) { r = g = b = l; return; }
        float q = l < 0.5f ? l * (1f + s) : l + s - l * s;
        float p = 2f * l - q;
        float hk = h / 360f;
        r = Hue2Rgb(p, q, hk + 1f / 3f);
        g = Hue2Rgb(p, q, hk);
        b = Hue2Rgb(p, q, hk - 1f / 3f);
    }

    private static float Hue2Rgb(float p, float q, float t)
    {
        if (t < 0f) t += 1f;
        if (t > 1f) t -= 1f;
        if (t < 1f / 6f) return p + (q - p) * 6f * t;
        if (t < 1f / 2f) return q;
        if (t < 2f / 3f) return p + (q - p) * (2f / 3f - t) * 6f;
        return p;
    }
}
"@

Add-Type -TypeDefinition $csharp -ReferencedAssemblies System.Drawing

$master = "C:\Users\dhoan\.gemini\antigravity\scratch\hue-mien-ky-uc\public\assets\chapters\ch01_hoang_thanh\master"
$npcs   = "C:\Users\dhoan\.gemini\antigravity\scratch\hue-mien-ky-uc\public\assets\chapters\ch01_hoang_thanh\sprites\npcs"
$ports  = "C:\Users\dhoan\.gemini\antigravity\scratch\hue-mien-ky-uc\public\assets\chapters\ch01_hoang_thanh\sprites\portraits"

# 1. Co Thu Ha (Du khach yeu nhiep anh — ao dai xanh ngoc Hue tu goc 3/4)
[NpcVariantBuilder]::ExtractAndRecolor("$master\g08_npcs_sheet.jpg", 230, 95, 195, 590, "$npcs\npc_thuha_front.png", -125, 0.95, $false, 0.24)
[NpcVariantBuilder]::ExtractAndRecolor("$master\g09_dialogue_portraits_sheet.jpg", 540, 200, 250, 360, "$ports\portrait_thuha.png", -125, 0.95, $true, 0.56)

# 2. Anh Minh Quan (Nha nghien cuu Kien truc — ao gile xanh cham)
[NpcVariantBuilder]::ExtractAndRecolor("$master\g08_npcs_sheet.jpg", 675, 95, 205, 590, "$npcs\npc_minhquan_front.png", 165, 1.05, $false, 0.24)
[NpcVariantBuilder]::ExtractAndRecolor("$master\g09_dialogue_portraits_sheet.jpg", 795, 200, 260, 360, "$ports\portrait_minhquan.png", 165, 1.05, $true, 0.62)

# 3. Nghe nhan Minh Tin (Nghe nhan Gom & Phap lam — ao vai nau son tram)
[NpcVariantBuilder]::ExtractAndRecolor("$master\g08_npcs_sheet.jpg", 1110, 95, 200, 590, "$npcs\npc_minhtin_front.png", -35, 1.15, $false, 0.24)
[NpcVariantBuilder]::ExtractAndRecolor("$master\g09_dialogue_portraits_sheet.jpg", 1060, 200, 260, 360, "$ports\portrait_minhtin.png", -35, 1.15, $true, 0.62)

Write-Output "HOAN TAT! Da tao 3 bo sprite & chan dung ve tay dong bo cho Co Thu Ha, Anh Minh Quan & Nghe nhan Minh Tin."
