param(
  [int]$Port = 8080,
  [string]$Root = $PSScriptRoot
)

$ErrorActionPreference = 'Stop'

$mimeTypes = @{
  '.html' = 'text/html; charset=utf-8'
  '.htm'  = 'text/html; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.js'   = 'application/javascript; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.png'  = 'image/png'
  '.jpg'  = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.gif'  = 'image/gif'
  '.webp' = 'image/webp'
  '.svg'  = 'image/svg+xml'
  '.ico'  = 'image/x-icon'
  '.mp4'  = 'video/mp4'
  '.webm' = 'video/webm'
  '.woff2'= 'font/woff2'
}

$listener = $null
$started = $false
for ($p = $Port; $p -lt ($Port + 10); $p++) {
  try {
    $prefix = "http://localhost:$p/"
    $listener = New-Object System.Net.HttpListener
    $listener.Prefixes.Add($prefix)
    $listener.Start()
    $Port = $p
    $started = $true
    break
  } catch {
    if ($listener) { $listener.Close() }
  }
}

if (-not $started) {
  Write-Error "Could not bind to any port in range $Port..$($Port + 9)."
  exit 1
}

$resolvedRoot = (Resolve-Path $Root).Path.TrimEnd('\')
Write-Host "SWE 47 C Magazine server running at http://localhost:$Port/"
Write-Host "Serving: $resolvedRoot"

try {
  while ($listener.IsListening) {
    $context = $listener.GetContext()
    $request = $context.Request
    $response = $context.Response

    try {
      $relPath = [System.Uri]::UnescapeDataString($request.Url.AbsolutePath.TrimStart('/'))
      if ([string]::IsNullOrWhiteSpace($relPath)) {
        $relPath = 'index.html'
      }

      $fullPath = [System.IO.Path]::GetFullPath((Join-Path $resolvedRoot ($relPath -replace '/', '\')))
      if (-not $fullPath.StartsWith($resolvedRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
        $response.StatusCode = 403
        $bytes = [System.Text.Encoding]::UTF8.GetBytes('403 Forbidden')
        $response.ContentLength64 = $bytes.Length
        $response.OutputStream.Write($bytes, 0, $bytes.Length)
      } elseif (Test-Path $fullPath -PathType Leaf) {
        $fileInfo = Get-Item $fullPath
        $fileLen = $fileInfo.Length
        $ext = $fileInfo.Extension.ToLowerInvariant()
        $response.ContentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { 'application/octet-stream' }
        $response.AddHeader('Accept-Ranges', 'bytes')
        if ($ext -in @('.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.mp4', '.webm', '.woff2')) {
          $response.AddHeader('Cache-Control', 'public, max-age=86400')
        } else {
          $response.AddHeader('Cache-Control', 'no-cache')
        }

        $start = [int64]0
        $end = $fileLen - 1
        $rangeHeader = $request.Headers['Range']

        if ($rangeHeader -and $rangeHeader -match '^bytes=(\d*)-(\d*)$') {
          if ($Matches[1] -ne '') { $start = [int64]$Matches[1] }
          if ($Matches[2] -ne '') { $end = [int64]$Matches[2] }
          if ($end -ge $fileLen) { $end = $fileLen - 1 }
          if ($start -gt $end -or $start -ge $fileLen) {
            $response.StatusCode = 416
            $response.AddHeader('Content-Range', "bytes */$fileLen")
            continue
          }
          $length = ($end - $start) + 1
          $response.StatusCode = 206
          $response.AddHeader('Content-Range', "bytes $start-$end/$fileLen")
          $response.ContentLength64 = $length
        } else {
          $length = $fileLen
          $response.StatusCode = 200
          $response.ContentLength64 = $length
        }

        if ($request.HttpMethod -ne 'HEAD') {
          $fs = [System.IO.File]::Open($fullPath, [System.IO.FileMode]::Open, [System.IO.FileAccess]::Read, [System.IO.FileShare]::ReadWrite)
          try {
            $fs.Position = $start
            $buffer = New-Object byte[] 65536
            $remaining = $length
            while ($remaining -gt 0) {
              $toRead = [int][Math]::Min($buffer.Length, $remaining)
              $read = $fs.Read($buffer, 0, $toRead)
              if ($read -le 0) { break }
              $response.OutputStream.Write($buffer, 0, $read)
              $remaining -= $read
            }
          } finally {
            $fs.Close()
          }
        }
      } else {
        $response.StatusCode = 404
        $bytes = [System.Text.Encoding]::UTF8.GetBytes('404 Not Found')
        $response.ContentLength64 = $bytes.Length
        $response.OutputStream.Write($bytes, 0, $bytes.Length)
      }
    } catch {
      # Client aborted range stream (normal during video seeking/buffering)
    } finally {
      try { $response.OutputStream.Close() } catch {}
    }
  }
} finally {
  $listener.Stop()
  $listener.Close()
}
