<#
.SYNOPSIS
  Rewrites Windows executable version strings from SemVer build metadata to dotted form.
#>
param(
  [Parameter(Mandatory = $true)][string]$Path,
  [Parameter(Mandatory = $true)][string]$Version
)

$ErrorActionPreference = 'Stop'

Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;

public static class FloralVersionResource {
  private delegate bool EnumResLangProc(
    IntPtr module,
    IntPtr type,
    IntPtr name,
    ushort language,
    IntPtr param
  );

  [DllImport("kernel32.dll", SetLastError = true)]
  private static extern IntPtr LoadLibraryEx(string fileName, IntPtr file, uint flags);

  [DllImport("kernel32.dll", SetLastError = true)]
  private static extern bool FreeLibrary(IntPtr module);

  [DllImport("kernel32.dll", SetLastError = true)]
  private static extern IntPtr FindResource(IntPtr module, IntPtr name, IntPtr type);

  [DllImport("kernel32.dll", SetLastError = true)]
  private static extern uint SizeofResource(IntPtr module, IntPtr resource);

  [DllImport("kernel32.dll", SetLastError = true)]
  private static extern IntPtr LoadResource(IntPtr module, IntPtr resource);

  [DllImport("kernel32.dll", SetLastError = true)]
  private static extern IntPtr LockResource(IntPtr data);

  [DllImport("kernel32.dll", SetLastError = true)]
  private static extern bool EnumResourceLanguages(
    IntPtr module,
    IntPtr type,
    IntPtr name,
    EnumResLangProc callback,
    IntPtr param
  );

  [DllImport("kernel32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
  private static extern IntPtr BeginUpdateResource(string fileName, bool deleteExistingResources);

  [DllImport("kernel32.dll", SetLastError = true)]
  private static extern bool UpdateResource(
    IntPtr update,
    IntPtr type,
    IntPtr name,
    ushort language,
    byte[] data,
    uint size
  );

  [DllImport("kernel32.dll", SetLastError = true)]
  private static extern bool EndUpdateResource(IntPtr update, bool discardChanges);

  private static int FindBytes(byte[] source, byte[] value) {
    for (var index = 0; index <= source.Length - value.Length; index += 1) {
      var matched = true;
      for (var valueIndex = 0; valueIndex < value.Length; valueIndex += 1) {
        if (source[index + valueIndex] != value[valueIndex]) {
          matched = false;
          break;
        }
      }
      if (matched) return index;
    }
    return -1;
  }

  public static void Rewrite(string path, string oldVersion, string newVersion) {
    if (oldVersion == newVersion) return;

    // Replacing '+' with '.' preserves the UTF-16 string length, so the
    // existing StringFileInfo layout can be updated in place safely.
    var oldBytes = Encoding.Unicode.GetBytes(oldVersion + "\0");
    var newBytes = Encoding.Unicode.GetBytes(newVersion + "\0");
    if (oldBytes.Length != newBytes.Length) {
      throw new InvalidOperationException("Version resource rewrite requires equal string lengths.");
    }

    const uint loadAsDataFile = 0x2;
    var module = LoadLibraryEx(path, IntPtr.Zero, loadAsDataFile);
    if (module == IntPtr.Zero) {
      throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
    }

    try {
      var type = new IntPtr(16); // RT_VERSION
      var name = new IntPtr(1);
      var resource = FindResource(module, name, type);
      if (resource == IntPtr.Zero) {
        throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
      }

      var size = SizeofResource(module, resource);
      var data = LoadResource(module, resource);
      var pointer = LockResource(data);
      if (size == 0 || pointer == IntPtr.Zero) {
        throw new InvalidOperationException("Could not lock the executable version resource.");
      }

      var bytes = new byte[size];
      Marshal.Copy(pointer, bytes, 0, bytes.Length);

      var languages = new List<ushort>();
      var callback = new EnumResLangProc((m, t, n, language, p) => {
        languages.Add(language);
        return true;
      });
      if (!EnumResourceLanguages(module, type, name, callback, IntPtr.Zero)) {
        throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
      }
      if (languages.Count == 0) {
        throw new InvalidOperationException("No executable version resource language was found.");
      }

      var replaced = 0;
      var offset = 0;
      while ((offset = FindBytes(bytes, oldBytes)) >= 0) {
        Array.Copy(newBytes, 0, bytes, offset, newBytes.Length);
        replaced += 1;
        offset += newBytes.Length;
      }
      if (replaced == 0) {
        throw new InvalidOperationException("The executable version string was not found.");
      }

      // Release the data-file mapping before opening the EXE for writing.
      FreeLibrary(module);
      module = IntPtr.Zero;

      var update = BeginUpdateResource(path, false);
      if (update == IntPtr.Zero) {
        throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
      }
      try {
        if (!UpdateResource(update, type, name, languages[0], bytes, size)) {
          throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
        }
      }
      finally {
        if (!EndUpdateResource(update, false)) {
          throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
        }
      }

      Console.WriteLine("Rewrote {0} executable version string(s) to {1}.", replaced, newVersion);
    }
    finally {
      if (module != IntPtr.Zero) FreeLibrary(module);
    }
  }
}
'@

$resolvedPath = (Resolve-Path -LiteralPath $Path).Path
$versionInfo = [System.Diagnostics.FileVersionInfo]::GetVersionInfo($resolvedPath)
if ([string]::IsNullOrWhiteSpace($versionInfo.FileVersion) -or
    [string]::IsNullOrWhiteSpace($versionInfo.ProductVersion)) {
  throw "The executable has no version strings."
}
if ($versionInfo.FileVersion -ne $versionInfo.ProductVersion) {
  throw "FileVersion and ProductVersion differ."
}

[FloralVersionResource]::Rewrite($resolvedPath, $versionInfo.FileVersion, $Version)

$updatedInfo = [System.Diagnostics.FileVersionInfo]::GetVersionInfo($resolvedPath)
if ($updatedInfo.FileVersion -ne $Version -or $updatedInfo.ProductVersion -ne $Version) {
  throw "Version rewrite failed: expected $Version, got $($updatedInfo.FileVersion)."
}
