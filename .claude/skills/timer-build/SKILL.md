---
name: timer-build
description: How to run, test, version and build the Teacher Timer Windows installer (Tauri v2 + TypeScript, NSIS). Use when asked to run the app, run tests, make or release a new installer, bump the version, change the app icon, or fix a build error in this project.
---

# Building Teacher Timer

Stack: Tauri v2, Vite, TypeScript (strict), Vitest, Rust. Windows only; installer is NSIS (`.exe`).

## 0. Shell setup (every new PowerShell)

Rust/cargo is often missing from the shell's PATH. Refresh it first:

```powershell
$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')
```

Git Bash does not have `cargo`; run Tauri commands from PowerShell.

## 1. Check the code

```powershell
npx tsc --noEmit     # types (strict, no unused locals/params)
npm test             # vitest: engine, time entry, i18n, settings, exam, setup
```

Both must pass before any build or commit. The i18n test fails if a key is in `en.json` but not `ar.json`.

## 2. Run while developing

```powershell
npm run tauri dev    # run in the background; opens the app window
```

- Vite serves http://localhost:1420; the built-in browser pane can open it for UI checks (`window.__timer()` exists in dev to set short times).
- The pane blocks fullscreen and the screen wake lock — check those in the app window.
- Closing the app window ends the dev command. Editing anything in `src-tauri/` rebuilds Rust; a broken `Cargo.toml` stops it (exit 101) — read its output.
- Stop only the dev task you started.

## 3. New version

Change the version in **all three** places, same number:

- `package.json` → `"version"`
- `src-tauri/Cargo.toml` → `version`
- `src-tauri/tauri.conf.json` → `"version"`

Run `npm version <version> --no-git-tag-version` for the first one (it also updates `package-lock.json`), and change the installer file name in both languages of `README.md`. Then commit.

## 4. Build the installer

```powershell
npm run tauri build  # runs `tsc && vite build`, then a release Rust build, then NSIS
```

- First release build takes several minutes (LTO); run it in the background.
- Output: `src-tauri\target\release\bundle\nsis\Teacher Timer_<version>_x64-setup.exe`
- Plain app exe: `src-tauri\target\release\teacher-timer.exe`
- NSIS settings (`tauri.conf.json` → `bundle.windows.nsis`): per-user install (no admin), English + Arabic installer with language picker, MIT license page from `LICENSE`.
- The installer is unsigned, so Windows SmartScreen warns ("More info → Run anyway"); mention this when sharing.

**If the build ends with `invalid peer certificate: UnknownIssuer`:** the app compiled, but Tauri could not download its NSIS tools, because this PC's certificate store is behind (Windows' own `Invoke-WebRequest` to `release-assets.githubusercontent.com` fails too). Don't work around TLS. Ask the user to download the two zips named at the top of `scripts/install-nsis-tools.ps1` in their browser, then run `powershell -ExecutionPolicy Bypass -File scripts\install-nsis-tools.ps1` and build again. The script checks fingerprints and fills `src-tauri/target/.tauri` (`bundle.useLocalToolsDir` in `tauri.conf.json`), so `cargo clean` means running it again. If the Tauri CLI version changes, take the new links, fingerprints and folder names from `crates/tauri-bundler/src/bundle/windows/nsis/mod.rs` in the tauri repo at that version's tag; don't guess them from the CLI binary.

If only that last step failed (the output says `Built application`), don't compile again: after the script, run `npm run tauri bundle -- --bundles nsis`. The tools folder can lose files between builds, so run the script again whenever Tauri says `NSIS.exe is missing`.

After building, test the installed app, not only dev: settings saved after reopening, fullscreen (F), sound Test, and that fonts/styles load (the CSP in `tauri.conf.json` is strict: `script-src 'self'`; inline `style=""` is allowed). If something works in dev but not in the build, check the CSP first.

## Web version (GitHub Pages)

https://samad20.github.io/teacher-timer/ is the same app in a browser. Every push to `main` runs `.github/workflows/web.yml`: tests, `npm run build:web`, publish. To try it locally: `npm run build:web`, then `npx vite preview --base=/teacher-timer/ --outDir dist-web --port 4173` and open http://localhost:4173/teacher-timer/. Anything from `@tauri-apps/*` must stay behind the `inApp` check, with a browser fallback.

## 5. App icon

Source is `app-icon.svg` (purple tile, white sand clock, amber sand). To change it:

```powershell
npx tauri icon app-icon.svg
Copy-Item app-icon.svg public/icon.svg   # browser tab icon
Remove-Item -Recurse -Force src-tauri/icons/android, src-tauri/icons/ios
```

The window/taskbar icon updates only after the Rust app is rebuilt (restart `tauri dev`).

## 6. Commit

Git repo on branch `main`. `node_modules`, `dist`, `src-tauri/target` are ignored — never commit build output or the installer; attach the `.exe` to a GitHub Release instead.

## Settings storage (for debugging)

In the app, settings are in `%APPDATA%\app.teachertimer.desktop\settings.json` (key `settings`); in the browser dev page, `localStorage["teacher-timer.settings"]`. `sanitizeSettings` repairs bad or old values on load.
