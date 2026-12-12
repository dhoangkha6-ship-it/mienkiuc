Add-Type -AssemblyName System.Drawing

$ErrorActionPreference = "Stop"

$brainDir = "C:\Users\dhoan\.gemini\antigravity\brain\e6713c22-ff28-4ff9-9080-e06bc81cebf1"
$outDir = "C:\Users\dhoan\.gemini\antigravity\scratch\hue-mien-ky-uc\public\assets\common\characters\sheets"
if (-not (Test-Path $outDir)) { New-Item -ItemType Directory -Path $outDir -Force | Out-Null }

function Slice-HandDrawnWalk8 {
  param(
    [string]$SourcePath,
    [string]$OutFileName
  )

  $src = [System.Drawing.Bitmap]::FromFile($SourcePath)
  $w = $src.Width
  $h = $src.Height

  # Chuyen sang Format32bppArgb va tach nen trang (#FFFFFF) bang flood-fill tu bien anh
  $bmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g0 = [System.Drawing.Graphics]::FromImage($bmp)
  $g0.DrawImage($src, 0, 0, $w, $h)
  $g0.Dispose()
  $src.Dispose()

  $rect = New-Object System.Drawing.Rectangle(0, 0, $w, $h)
  $bmpData = $bmp.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadWrite, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $stride = $bmpData.Stride
  $byteCount = $stride * $h
  $pixels = New-Object byte[] $byteCount
  [System.Runtime.InteropServices.Marshal]::Copy($bmpData.Scan0, $pixels, 0, $byteCount)

  $visited = New-Object bool[] ($w * $h)
  $queue = New-Object System.Collections.Generic.Queue[int]

  $isNearWhite = {
    param([int]$bIdx)
    $b = $pixels[$bIdx]
    $gr = $pixels[$bIdx + 1]
    $r = $pixels[$bIdx + 2]
    return ($r -ge 236 -and $gr -ge 236 -and $b -ge 236)
  }

  for ($x = 0; $x -lt $w; $x++) {
    foreach ($y in @(0, ($h - 1))) {
      $pIdx = $y * $w + $x
      if (-not $visited[$pIdx] -and (& $isNearWhite ($y * $stride + $x * 4))) {
        $visited[$pIdx] = $true
        $queue.Enqueue($pIdx)
      }
    }
  }
  for ($y = 0; $y -lt $h; $y++) {
    foreach ($x in @(0, ($w - 1))) {
      $pIdx = $y * $w + $x
      if (-not $visited[$pIdx] -and (& $isNearWhite ($y * $stride + $x * 4))) {
        $visited[$pIdx] = $true
        $queue.Enqueue($pIdx)
      }
    }
  }

  while ($queue.Count -gt 0) {
    $curr = $queue.Dequeue()
    $cy = [int][Math]::Floor($curr / $w)
    $cx = $curr - ($cy * $w)
    $pixels[$cy * $stride + $cx * 4 + 3] = 0

    foreach ($d in @(@(1,0), @(-1,0), @(0,1), @(0,-1))) {
      $nx = $cx + $d[0]
      $ny = $cy + $d[1]
      if ($nx -ge 0 -and $nx -lt $w -and $ny -ge 0 -and $ny -lt $h) {
        $nIdx = $ny * $w + $nx
        if (-not $visited[$nIdx]) {
          $nbIdx = $ny * $stride + $nx * 4
          $b = $pixels[$nbIdx]
          $gr = $pixels[$nbIdx + 1]
          $r = $pixels[$nbIdx + 2]
          if ($r -ge 232 -and $gr -ge 232 -and $b -ge 232) {
            $visited[$nIdx] = $true
            $queue.Enqueue($nIdx)
          }
        }
      }
    }
  }

  [System.Runtime.InteropServices.Marshal]::Copy($pixels, 0, $bmpData.Scan0, $byteCount)
  $bmp.UnlockBits($bmpData)

  # Cat theo luoi 8 cot x 4 hang bang bounding-box tinh cua tung nhan vat, chuan hoa chieu cao & duong chan
  $cols = 8
  $rows = 4
  $cellW = 192
  $cellH = 360
  $targetH = 310.0
  $footBaselineY = 342.0

  $outSheet = New-Object System.Drawing.Bitmap(($cellW * $cols), ($cellH * $rows), [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $og = [System.Drawing.Graphics]::FromImage($outSheet)
  $og.Clear([System.Drawing.Color]::Transparent)
  $og.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $og.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality

  $bmpRead = $bmp.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadOnly, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $readBytes = New-Object byte[] $byteCount
  [System.Runtime.InteropServices.Marshal]::Copy($bmpRead.Scan0, $readBytes, 0, $byteCount)
  $bmp.UnlockBits($bmpRead)

  $rawColW = $w / [double]$cols
  $rawRowH = $h / [double]$rows

  for ($r = 0; $r -lt $rows; $r++) {
    $ry0 = [int][Math]::Round($r * $rawRowH)
    $ry1 = [int][Math]::Min($h - 1, [Math]::Round(($r + 1) * $rawRowH) - 1)
    for ($c = 0; $c -lt $cols; $c++) {
      $rx0 = [int][Math]::Round($c * $rawColW)
      $rx1 = [int][Math]::Min($w - 1, [Math]::Round(($c + 1) * $rawColW) - 1)

      $minX = $rx1; $maxX = $rx0; $minY = $ry1; $maxY = $ry0
      for ($yy = $ry0; $yy -le $ry1; $yy++) {
        $rowOff = $yy * $stride
        for ($xx = $rx0; $xx -le $rx1; $xx++) {
          if ($readBytes[$rowOff + $xx * 4 + 3] -gt 24) {
            if ($xx -lt $minX) { $minX = $xx }
            if ($xx -gt $maxX) { $maxX = $xx }
            if ($yy -lt $minY) { $minY = $yy }
            if ($yy -gt $maxY) { $maxY = $yy }
          }
        }
      }

      if ($maxX -gt $minX -and $maxY -gt $minY) {
        $bw = $maxX - $minX + 1
        $bh = $maxY - $minY + 1
        $scale = $targetH / [double]$bh
        $dw = $bw * $scale
        $dh = $bh * $scale
        $dx = ($c * $cellW) + (($cellW - $dw) / 2.0)
        $dy = ($r * $cellH) + $footBaselineY - $dh
        $og.DrawImage($bmp, (New-Object System.Drawing.RectangleF([float]$dx, [float]$dy, [float]$dw, [float]$dh)), (New-Object System.Drawing.RectangleF([float]$minX, [float]$minY, [float]$bw, [float]$bh)), [System.Drawing.GraphicsUnit]::Pixel)
      }
    }
  }

  $og.Dispose()
  $bmp.Dispose()
  $destPath = Join-Path $outDir $OutFileName
  $outSheet.Save($destPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $outSheet.Dispose()
  Write-Host "Sliced & aligned transparent 8x4 sheet: $destPath"
}

Slice-HandDrawnWalk8 -SourcePath (Join-Path $brainDir "char_minhkhoi_walk_sheet_v3_1797045712204.jpg") -OutFileName "char_minhkhoi_walk8_sheet.png"
Slice-HandDrawnWalk8 -SourcePath (Join-Path $brainDir "char_thaonguyen_walk_sheet_v2_1797045802842.jpg") -OutFileName "char_thaonguyen_walk8_sheet.png"
