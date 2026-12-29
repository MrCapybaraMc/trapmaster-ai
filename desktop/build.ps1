# Builds public/app/TrapMasters-Setup.exe.
# -Sdk: the unpacked NuGet package Microsoft.Web.WebView2.
param([Parameter(Mandatory)][string]$Sdk)
$ErrorActionPreference = "Stop"
$out = Join-Path $PSScriptRoot "..\public\app"
New-Item -ItemType Directory -Force $out | Out-Null
$net = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319"
$core = "$Sdk\lib\net462\Microsoft.Web.WebView2.Core.dll"
$forms = "$Sdk\lib\net462\Microsoft.Web.WebView2.WinForms.dll"
& "$net\csc.exe" /nologo /target:winexe /platform:anycpu /optimize+ /codepage:65001 `
  "/out:$out\TrapMasters-Setup.exe" "/win32icon:$PSScriptRoot\icon.ico" "/win32manifest:$PSScriptRoot\app.manifest" `
  "/reference:$core" "/reference:$forms" /reference:Microsoft.CSharp.dll "/reference:$net\System.Runtime.dll" `
  "/resource:$core,Microsoft.Web.WebView2.Core.dll" "/resource:$forms,Microsoft.Web.WebView2.WinForms.dll" `
  "/resource:$Sdk\runtimes\win-x64\native\WebView2Loader.dll,loader.x64" "/resource:$Sdk\runtimes\win-x86\native\WebView2Loader.dll,loader.x86" `
  "$PSScriptRoot\TrapMasters.cs"
if ($LASTEXITCODE) { throw "csc failed" }
[IO.File]::WriteAllText("$out\version.txt", "1.0.1")
Get-Item "$out\TrapMasters-Setup.exe" | Select-Object Name, Length
