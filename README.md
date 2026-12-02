# Beautiful Lady Yu · 虞美人

An interactive poetic landscape inspired by Li Yu’s *虞美人*.

## Deploy

This folder is the complete static website. Upload its **contents** to your GitHub repository, keeping `index.html` at the published root and preserving all subfolders. Do not upload the ZIP file as the website.

- Build command: none
- Publish directory: repository root (`.`)
- Use HTTPS for camera access on the deployed site.
- Relative asset paths support a GitHub Pages project subdirectory as well as a root domain.

所有资源已打包。解压后，将文件与文件夹原样上传到仓库根目录，保留层级；不需要 npm install 或 build。

## Local preview

From this directory:

```sh
python3 -m http.server 8766
```

Open http://localhost:8766/ rather than double-clicking index.html.

## Controls

Click the cover, then choose camera gestures or keyboard controls.

- Open palm: walk; fist or no hand: stop.
- Point and move sideways: look around.
- Clockwise circle: reveal a memory; counterclockwise: return.
- Hold Space: walk; release: stop.
- Shift + Space: walk backward; drag: look.
- Sound on/off: mute toggle. Sound begins after a user interaction.
- Restart: return to the cover.

The gesture model, hand tracker, libraries, paintings and audio are bundled locally. Webcam processing stays in the browser. No API key, environment variable, package installation or server-side service is required.

## Contents and credits

The project includes the provided calligraphy, flower painting and named sound recordings, plus the scene artwork and application code. Original ownership and any original asset license requirements remain unchanged. Third-party dependency versions and licenses are in `licenses/DEPENDENCIES.md`.

This release excludes development backups, test screenshots, tests and obsolete versions. Typography retains the existing Georgia/Songti family; interface text and verse use restrained tracking and upright styles, with italic reserved for the cover subtitle.
