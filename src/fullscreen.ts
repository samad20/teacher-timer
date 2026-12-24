// Fullscreen for the projector. In the app it uses the Windows window itself;
// in a normal browser (during development) it falls back to the browser's fullscreen.
import { getCurrentWindow } from "@tauri-apps/api/window";

const inApp = "__TAURI_INTERNALS__" in window;

/** False where the browser has no fullscreen for pages (iPhone): then there is no button either. */
export const canFullscreen = inApp || document.fullscreenEnabled === true;

export async function isFullscreen(): Promise<boolean> {
  return inApp ? getCurrentWindow().isFullscreen() : document.fullscreenElement !== null;
}

export async function setFullscreen(on: boolean): Promise<void> {
  if (inApp) {
    await getCurrentWindow().setFullscreen(on);
  } else if (on && !document.fullscreenElement) {
    await document.documentElement.requestFullscreen();
  } else if (!on && document.fullscreenElement) {
    await document.exitFullscreen();
  }
  document.documentElement.classList.toggle("is-fullscreen", on);
}

export async function toggleFullscreen(): Promise<void> {
  await setFullscreen(!(await isFullscreen()));
}
