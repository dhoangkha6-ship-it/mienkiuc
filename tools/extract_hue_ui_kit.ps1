Add-Type -AssemblyName System.Drawing

$ErrorActionPreference = "Stop"

$brainDir = "C:\Users\dhoan\.gemini\antigravity\brain\e6713c22-ff28-4ff9-9080-e06bc81cebf1"
$outDir = "C:\Users\dhoan\.gemini\antigravity\scratch\hue-mien-ky-uc\public\assets\common\ui_kit"
$previewDir = "C:\Users\dhoan\.gemini\antigravity\scratch\hue-mien-ky-uc\docs\art_preview\ui_kit"

foreach ($d in @($outDir, $previewDir)) {
  if (-not (Test-Path $d)) { New-Item -ItemType Directory -Path $d -Force | Out-Null }
}

$sheet1 = Join-Path $brainDir "hue_rpg_ui_asset_sheet_1797047479181.jpg"
$sheet2 = Join-Path $brainDir "hue_imperial_rpg_ui_sheet_1797047478799.jpg"

Copy-Item $sheet1 (Join-Path $previewDir "ui_sheet_01_hud_dialogue_portrait_minimap.jpg") -Force
Copy-Item $sheet2 (Join-Path $previewDir "ui_sheet_02_quest_tabs_settings_slots_buttons.jpg") -Force

function Extract-RegionTransparent {
  param(
    [string]$SourcePath,
    [double]$X0, [double]$Y0, [double]$X1, [double]$Y1,
    [string]$DestPath
  )

  $src = [System.Drawing.Bitmap]::FromFile($SourcePath)
  $rx = [int][Math]::Round($src.Width * $X0)
  $ry = [int][Math]::Round($src.Height * $Y0)
  $rw = [int][Math]::Round($src.Width * ($X1 - $X0))
  $rh = [int][Math]::Round($src.Height * ($Y1 - $Y0))

  $crop = New-Object System.Drawing.Bitmap($rw, $rh, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($crop)
  $g.DrawImage($src, (New-Object System.Drawing.Rectangle(0, 0, $rw, $rh)), (New-Object System.Drawing.Rectangle($rx, $ry, $rw, $rh)), [System.Drawing.GraphicsUnit]::Pixel)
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
    return ($pixels[$bIdx + 2] -ge 242 -and $pixels[$bIdx + 1] -ge 242 -and $pixels[$bIdx] -ge 242)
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
          if ($pixels[$nbIdx + 2] -ge 238 -and $pixels[$nbIdx + 1] -ge 238 -and $pixels[$nbIdx] -ge 238) {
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
      if ($pixels[$y * $stride + $x * 4 + 3] -gt 20) {
        if ($x -lt $minX) { $minX = $x }
        if ($x -gt $maxX) { $maxX = $x }
        if ($y -lt $minY) { $minY = $y }
        if ($y -gt $maxY) { $maxY = $y }
      }
    }
  }

  [System.Runtime.InteropServices.Marshal]::Copy($pixels, 0, $bmpData.Scan0, $byteCount)
  $crop.UnlockBits($bmpData)

  $pad = 6
  $minX = [Math]::Max(0, $minX - $pad)
  $minY = [Math]::Max(0, $minY - $pad)
  $maxX = [Math]::Min($w - 1, $maxX + $pad)
  $maxY = [Math]::Min($h - 1, $maxY + $pad)
  $tw = [Math]::Max(1, $maxX - $minX + 1)
  $th = [Math]::Max(1, $maxY - $minY + 1)

  $final = New-Object System.Drawing.Bitmap($tw, $th, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $fg = [System.Drawing.Graphics]::FromImage($final)
  $fg.DrawImage($crop, (New-Object System.Drawing.Rectangle(0, 0, $tw, $th)), (New-Object System.Drawing.Rectangle($minX, $minY, $tw, $th)), [System.Drawing.GraphicsUnit]::Pixel)
  $fg.Dispose()
  $crop.Dispose()

  $final.Save($DestPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $final.Dispose()
  Write-Host "Extracted $DestPath (${tw}x${th})"
}

# Sheet 1 (asymmetric 2x2: left col 0..0.665, right col 0.665..1.0; top 0..0.52, bot 0.52..1.0)
Extract-RegionTransparent -SourcePath $sheet1 -X0 0.00 -Y0 0.00 -X1 0.665 -Y1 0.52 -DestPath (Join-Path $outDir "ui_hud_minimal_frame.png")
Extract-RegionTransparent -SourcePath $sheet1 -X0 0.665 -Y0 0.00 -X1 1.00 -Y1 0.52 -DestPath (Join-Path $outDir "ui_portrait_frame.png")
Extract-RegionTransparent -SourcePath $sheet1 -X0 0.00 -Y0 0.52 -X1 0.665 -Y1 1.00 -DestPath (Join-Path $outDir "ui_dialogue_box.png")
Extract-RegionTransparent -SourcePath $sheet1 -X0 0.665 -Y0 0.52 -X1 1.00 -Y1 1.00 -DestPath (Join-Path $outDir "ui_minimap_frame.png")

# Sheet 2 (2x3 grid)
Extract-RegionTransparent -SourcePath $sheet2 -X0 0.00 -Y0 0.00 -X1 0.50 -Y1 0.36 -DestPath (Join-Path $outDir "ui_quest_notification_frame.png")
Extract-RegionTransparent -SourcePath $sheet2 -X0 0.50 -Y0 0.00 -X1 1.00 -Y1 0.36 -DestPath (Join-Path $outDir "ui_journal_tabs.png")
Extract-RegionTransparent -SourcePath $sheet2 -X0 0.00 -Y0 0.36 -X1 0.50 -Y1 0.66 -DestPath (Join-Path $outDir "ui_settings_panel.png")
Extract-RegionTransparent -SourcePath $sheet2 -X0 0.50 -Y0 0.36 -X1 1.00 -Y1 0.66 -DestPath (Join-Path $outDir "ui_inventory_slots.png")
Extract-RegionTransparent -SourcePath $sheet2 -X0 0.00 -Y0 0.66 -X1 0.50 -Y1 1.00 -DestPath (Join-Path $outDir "ui_button_primary_vermilion.png")
Extract-RegionTransparent -SourcePath $sheet2 -X0 0.50 -Y0 0.66 -X1 1.00 -Y1 1.00 -DestPath (Join-Path $outDir "ui_button_secondary_jade.png")

Write-Host "ALL 10 HUE UI KIT COMPONENTS EXTRACTED SUCCESSFULLY!"
