Add-Type -AssemblyName System.Drawing

$ErrorActionPreference = "Stop"

$brainDir = "C:\Users\dhoan\.gemini\antigravity\brain\e6713c22-ff28-4ff9-9080-e06bc81cebf1"
$outDir = "C:\Users\dhoan\.gemini\antigravity\scratch\hue-mien-ky-uc\public\assets\common\environment_pack"
$previewDir = "C:\Users\dhoan\.gemini\antigravity\scratch\hue-mien-ky-uc\docs\art_preview\environment_pack"

foreach ($d in @($outDir, $previewDir)) {
  if (-not (Test-Path $d)) { New-Item -ItemType Directory -Path $d -Force | Out-Null }
}

$sheetA = Join-Path $brainDir "hue_foliage_asset_sheet_1797046898695.jpg"
$sheetB = Join-Path $brainDir "hue_garden_environment_sheet_1797046896302.jpg"

Copy-Item $sheetA (Join-Path $previewDir "sheet_01_trees_bamboo_occlusion.jpg") -Force
Copy-Item $sheetB (Join-Path $previewDir "sheet_02_stones_lotus_water_flora.jpg") -Force

function Extract-Grid3x2Transparent {
  param(
    [string]$SourcePath,
    [int]$Col,
    [int]$Row,
    [string]$DestPath,
    [int]$MaxDim = 640
  )

  $src = [System.Drawing.Bitmap]::FromFile($SourcePath)
  $cellW = [int][Math]::Floor($src.Width / 3.0)
  $cellH = [int][Math]::Floor($src.Height / 2.0)
  $rx = $Col * $cellW
  $ry = $Row * $cellH

  $crop = New-Object System.Drawing.Bitmap($cellW, $cellH, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($crop)
  $g.DrawImage($src, (New-Object System.Drawing.Rectangle(0, 0, $cellW, $cellH)), (New-Object System.Drawing.Rectangle($rx, $ry, $cellW, $cellH)), [System.Drawing.GraphicsUnit]::Pixel)
  $g.Dispose()
  $src.Dispose()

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

  $isWhite = {
    param([int]$bIdx)
    return ($pixels[$bIdx + 2] -ge 236 -and $pixels[$bIdx + 1] -ge 236 -and $pixels[$bIdx] -ge 236)
  }

  for ($x = 0; $x -lt $w; $x++) {
    foreach ($y in @(0, ($h - 1))) {
      $pIdx = $y * $w + $x
      if (-not $visited[$pIdx] -and (& $isWhite ($y * $stride + $x * 4))) {
        $visited[$pIdx] = $true
        $queue.Enqueue($pIdx)
      }
    }
  }
  for ($y = 0; $y -lt $h; $y++) {
    foreach ($x in @(0, ($w - 1))) {
      $pIdx = $y * $w + $x
      if (-not $visited[$pIdx] -and (& $isWhite ($y * $stride + $x * 4))) {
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
          if ($pixels[$nbIdx + 2] -ge 230 -and $pixels[$nbIdx + 1] -ge 230 -and $pixels[$nbIdx] -ge 230) {
            $visited[$nIdx] = $true
            $queue.Enqueue($nIdx)
          }
        }
      }
    }
  }

  $minX = $w; $minY = $h; $maxX = 0; $maxY = 0
  for ($y = 0; $y -lt $h; $y++) {
    for ($x = 0; $x -lt $w; $x++) {
      if ($pixels[$y * $stride + $x * 4 + 3] -gt 16) {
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
  $longest = [Math]::Max($tw, $th)
  if ($longest -gt $MaxDim) { $scale = $MaxDim / [double]$longest }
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
  Write-Host "Extracted $DestPath (${outW}x${outH})"
}

# Sheet A: Separate Tree Trunks & Canopies + Bamboo + Imperial Shrub
Extract-Grid3x2Transparent -SourcePath $sheetA -Col 0 -Row 0 -DestPath (Join-Path $outDir "env_tropical_tree_trunk.png")
Extract-Grid3x2Transparent -SourcePath $sheetA -Col 1 -Row 0 -DestPath (Join-Path $outDir "env_tropical_tree_canopy.png")
Extract-Grid3x2Transparent -SourcePath $sheetA -Col 2 -Row 0 -DestPath (Join-Path $outDir "env_flame_tree_canopy.png")
Extract-Grid3x2Transparent -SourcePath $sheetA -Col 0 -Row 1 -DestPath (Join-Path $outDir "env_flame_tree_trunk.png")
Extract-Grid3x2Transparent -SourcePath $sheetA -Col 1 -Row 1 -DestPath (Join-Path $outDir "env_bamboo_cluster.png")
Extract-Grid3x2Transparent -SourcePath $sheetA -Col 2 -Row 1 -DestPath (Join-Path $outDir "env_imperial_garden_shrub.png")

# Sheet B: Mossy Stones, Flowering Bush, Grasses/Ferns, Lotus, Lily Pads, Water Plants
Extract-Grid3x2Transparent -SourcePath $sheetB -Col 0 -Row 0 -DestPath (Join-Path $outDir "env_mossy_sandstone_rocks.png")
Extract-Grid3x2Transparent -SourcePath $sheetB -Col 1 -Row 0 -DestPath (Join-Path $outDir "env_flowering_garden_bush.png")
Extract-Grid3x2Transparent -SourcePath $sheetB -Col 2 -Row 0 -DestPath (Join-Path $outDir "env_grass_fern_tuft.png")
Extract-Grid3x2Transparent -SourcePath $sheetB -Col 0 -Row 1 -DestPath (Join-Path $outDir "env_lotus_flowers.png")
Extract-Grid3x2Transparent -SourcePath $sheetB -Col 1 -Row 1 -DestPath (Join-Path $outDir "env_lily_pads_cluster.png")
Extract-Grid3x2Transparent -SourcePath $sheetB -Col 2 -Row 1 -DestPath (Join-Path $outDir "env_water_reeds_plants.png")

Write-Host "ALL 12 HUE ENVIRONMENT PACK SPRITES EXTRACTED SUCCESSFULLY!"
