Add-Type -AssemblyName System.Drawing

$ErrorActionPreference = "Stop"

$brainDir = "C:\Users\dhoan\.gemini\antigravity\brain\e6713c22-ff28-4ff9-9080-e06bc81cebf1"
$rootOut = "C:\Users\dhoan\.gemini\antigravity\scratch\hue-mien-ky-uc\public\assets"

$worldMapDir = Join-Path $rootOut "world_map"
$ch02KeyArtDir = Join-Path $rootOut "chapters\ch02_lang_minh_mang\key_art"
$ch02ArchDir = Join-Path $rootOut "chapters\ch02_lang_minh_mang\architecture"
$ch02PropsDir = Join-Path $rootOut "chapters\ch02_lang_minh_mang\props"

foreach ($d in @($worldMapDir, $ch02KeyArtDir, $ch02ArchDir, $ch02PropsDir)) {
  if (-not (Test-Path $d)) { New-Item -ItemType Directory -Path $d -Force | Out-Null }
}

Copy-Item (Join-Path $brainDir "hue_world_map_1797041372786.jpg") (Join-Path $worldMapDir "hue_world_map.jpg") -Force
Copy-Item (Join-Path $brainDir "minh_mang_tomb_key_art_1797041369825.jpg") (Join-Path $ch02KeyArtDir "ch02_minhmang_transition.jpg") -Force

function Extract-QuadrantTransparent {
  param(
    [string]$SourcePath,
    [int]$Col,
    [int]$Row,
    [string]$DestPath,
    [int]$MaxWidth = 640
  )

  $srcImg = [System.Drawing.Bitmap]::FromFile($SourcePath)
  $halfW = [int]($srcImg.Width / 2)
  $halfH = [int]($srcImg.Height / 2)
  $rx = $Col * $halfW
  $ry = $Row * $halfH

  $crop = New-Object System.Drawing.Bitmap($halfW, $halfH, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($crop)
  $g.DrawImage($srcImg, (New-Object System.Drawing.Rectangle(0, 0, $halfW, $halfH)), (New-Object System.Drawing.Rectangle($rx, $ry, $halfW, $halfH)), [System.Drawing.GraphicsUnit]::Pixel)
  $g.Dispose()
  $srcImg.Dispose()

  # LockBits flood-fill background removal from border white pixels
  $w = $crop.Width
  $h = $crop.Height
  $rect = New-Object System.Drawing.Rectangle(0, 0, $w, $h)
  $bmpData = $crop.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadWrite, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $stride = $bmpData.Stride
  $byteCount = $stride * $h
  $pixels = New-Object byte[] $byteCount
  [System.Runtime.InteropServices.Marshal]::Copy($bmpData.Scan0, $pixels, 0, $byteCount)

  $visited = New-Object bool[] ($w * $h)
  $queue = New-Object System.Collections.Generic.Queue[int]

  $isNearWhite = {
    param([int]$idx)
    $b = $pixels[$idx]
    $gr = $pixels[$idx + 1]
    $r = $pixels[$idx + 2]
    return ($r -ge 235 -and $gr -ge 235 -and $b -ge 235)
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
    $bIdx = $cy * $stride + $cx * 4
    $pixels[$bIdx + 3] = 0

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
          if ($r -ge 228 -and $gr -ge 228 -and $b -ge 228) {
            $visited[$nIdx] = $true
            $queue.Enqueue($nIdx)
          }
        }
      }
    }
  }

  # Find tight non-transparent bounding box
  $minX = $w; $minY = $h; $maxX = 0; $maxY = 0
  for ($y = 0; $y -lt $h; $y++) {
    for ($x = 0; $x -lt $w; $x++) {
      $a = $pixels[$y * $stride + $x * 4 + 3]
      if ($a -gt 10) {
        if ($x -lt $minX) { $minX = $x }
        if ($x -gt $maxX) { $maxX = $x }
        if ($y -lt $minY) { $minY = $y }
        if ($y -gt $maxY) { $maxY = $y }
      }
    }
  }

  [System.Runtime.InteropServices.Marshal]::Copy($pixels, 0, $bmpData.Scan0, $byteCount)
  $crop.UnlockBits($bmpData)

  $pad = 8
  $minX = [Math]::Max(0, $minX - $pad)
  $minY = [Math]::Max(0, $minY - $pad)
  $maxX = [Math]::Min($w - 1, $maxX + $pad)
  $maxY = [Math]::Min($h - 1, $maxY + $pad)
  $tw = [Math]::Max(1, $maxX - $minX + 1)
  $th = [Math]::Max(1, $maxY - $minY + 1)

  $scale = 1.0
  if ($tw -gt $MaxWidth) { $scale = $MaxWidth / [double]$tw }
  $outW = [int][Math]::Round($tw * $scale)
  $outH = [int][Math]::Round($th * $scale)

  $final = New-Object System.Drawing.Bitmap($outW, $outH, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $fg = [System.Drawing.Graphics]::FromImage($final)
  $fg.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $fg.DrawImage($crop, (New-Object System.Drawing.Rectangle(0, 0, $outW, $outH)), (New-Object System.Drawing.Rectangle($minX, $minY, $tw, $th)), [System.Drawing.GraphicsUnit]::Pixel)
  $fg.Dispose()
  $crop.Dispose()

  $final.Save($DestPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $final.Dispose()
  Write-Host "Saved $DestPath (${outW}x${outH})"
}

$archSheet = Join-Path $brainDir "minh_mang_tomb_sprite_sheet_1797041375126.jpg"
$propsSheet = Join-Path $brainDir "minh_mang_tomb_props_spritesheet_1797041372170.jpg"

Extract-QuadrantTransparent -SourcePath $archSheet -Col 0 -Row 0 -DestPath (Join-Path $ch02ArchDir "ch02_hienduc_mon.png") -MaxWidth 620
Extract-QuadrantTransparent -SourcePath $archSheet -Col 1 -Row 0 -DestPath (Join-Path $ch02ArchDir "ch02_dien_sungan.png") -MaxWidth 700
Extract-QuadrantTransparent -SourcePath $archSheet -Col 0 -Row 1 -DestPath (Join-Path $ch02ArchDir "ch02_minh_lau.png") -MaxWidth 620
Extract-QuadrantTransparent -SourcePath $archSheet -Col 1 -Row 1 -DestPath (Join-Path $ch02ArchDir "ch02_bi_dinh.png") -MaxWidth 500

Extract-QuadrantTransparent -SourcePath $propsSheet -Col 0 -Row 0 -DestPath (Join-Path $ch02PropsDir "ch02_cau_thongminh.png") -MaxWidth 560
Extract-QuadrantTransparent -SourcePath $propsSheet -Col 1 -Row 0 -DestPath (Join-Path $ch02PropsDir "ch02_pine_trees.png") -MaxWidth 460
Extract-QuadrantTransparent -SourcePath $propsSheet -Col 0 -Row 1 -DestPath (Join-Path $ch02PropsDir "ch02_baidinh_statues.png") -MaxWidth 420
Extract-QuadrantTransparent -SourcePath $propsSheet -Col 1 -Row 1 -DestPath (Join-Path $ch02PropsDir "ch02_buuthanh_gate.png") -MaxWidth 520

Write-Host "ALL CHAPTER 02 & WORLD MAP ASSETS PROCESSED SUCCESSFULLY!"
