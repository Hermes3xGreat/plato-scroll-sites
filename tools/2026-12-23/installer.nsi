Unicode true
!define VERSION "5.26s"
!define UK "Software\Microsoft\Windows\CurrentVersion\Uninstall\PlatoScroll"
Name "Plato Scroll"
OutFile "out/PlatoScroll-Setup.exe"
InstallDir "$PROGRAMFILES64\Plato Scroll"
InstallDirRegKey HKLM "${UK}" "InstallLocation"
RequestExecutionLevel admin
SetCompressor /SOLID lzma
Icon "icon.ico"
UninstallIcon "icon.ico"
BrandingText "Plato Scroll installer"
VIProductVersion "5.26.326.0"
VIAddVersionKey "ProductName" "Plato Scroll"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "FileDescription" "Plato Scroll installer"
VIAddVersionKey "CompanyName" "Mitchell J. Cizek"
VIAddVersionKey "LegalCopyright" "Public-domain texts; app by Mitchell J. Cizek"
Page directory
Page instfiles
UninstPage uninstConfirm
UninstPage instfiles
Section "Install"
  SetShellVarContext all
  nsExec::Exec 'taskkill /F /IM PlatoScroll.exe'
  SetOutPath "$INSTDIR"
  File "PlatoScroll.exe"
  File "icon.ico"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateDirectory "$SMPROGRAMS\Plato Scroll"
  CreateShortcut "$SMPROGRAMS\Plato Scroll\Plato Scroll.lnk" "$INSTDIR\PlatoScroll.exe" "" "$INSTDIR\icon.ico"
  CreateShortcut "$SMPROGRAMS\Plato Scroll\Uninstall Plato Scroll.lnk" "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\Plato Scroll.lnk" "$INSTDIR\PlatoScroll.exe" "" "$INSTDIR\icon.ico"
  WriteRegStr HKLM "${UK}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKLM "${UK}" "DisplayName" "Plato Scroll"
  WriteRegStr HKLM "${UK}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKLM "${UK}" "Publisher" "Mitchell J. Cizek"
  WriteRegStr HKLM "${UK}" "URLInfoAbout" "https://plato-scroll.com"
  WriteRegStr HKLM "${UK}" "DisplayIcon" "$INSTDIR\icon.ico"
  WriteRegStr HKLM "${UK}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKLM "${UK}" "NoModify" 1
  WriteRegDWORD HKLM "${UK}" "NoRepair" 1
  Exec '"$INSTDIR\PlatoScroll.exe"'
SectionEnd
Section "Uninstall"
  SetShellVarContext all
  nsExec::Exec 'taskkill /F /IM PlatoScroll.exe'
  Delete "$INSTDIR\PlatoScroll.exe"
  Delete "$INSTDIR\icon.ico"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  Delete "$SMPROGRAMS\Plato Scroll\Plato Scroll.lnk"
  Delete "$SMPROGRAMS\Plato Scroll\Uninstall Plato Scroll.lnk"
  RMDir "$SMPROGRAMS\Plato Scroll"
  Delete "$DESKTOP\Plato Scroll.lnk"
  DeleteRegKey HKLM "${UK}"
SectionEnd
