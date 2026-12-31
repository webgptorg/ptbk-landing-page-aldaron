# Homepage films v1

The public Czech and English homepages share the same 17 Czech product films. Each is a fictional example. Preserve the distinction between an action completed, a planned action awaiting review and a decision reserved for a person.

## How to change the picker order or add an example

1. Set the picker order and both languages of the short benefit for each film in `businesses/new/story-hero/stories.ts`. Use the two-digit film ID from `automationHeadlines.ts`. The heading and the explanation of the service stay fixed. Each rotating benefit sits below its matching illustration and describes a specific action in the customer’s tools.
2. Keep the matching `kind` in both locales of `automationCopy.ts`. Match quantities, approvals and dates against the actual film. Build the prop and hand action for each film in `story-hero/scene` and add a question in both languages in `scene/chatPanel.js`.
3. Supply the MP4, a readable opening WebP still and timed English WebVTT cues. Use a new versioned path for changed media because previously published URLs are cached for a year. Update the path and matching cache rule in `next.config.js`. Master exports and project files stay outside the website.
4. Update the sequence and localization tests if the number of examples changes. Check that the active illustration, caption, benefit and video stay paired without moving the consultation button.
5. The separate `#control` diagram in `businesses/new/ControlFlow.tsx` uses one example to illustrate the approval boundary. Its copy lives in `automationCopy.ts`.

## Interactive illustration

For each homepage request, `StoryHero` shuffles all 17 previews once on the server. Every film can open the page. The first caption, play button and 3D illustration use the same order. Automatic rotation, keyboard navigation and swipes on the play bar wrap in that order. Choosing a film from the picker moves the cursor to its position in the cycle. A link such as `?scene=01` opens on the requested film with rotation paused. An unknown ID leaves the shuffle unchanged.

The server reserves space for the canvas and supplies the film controls. The first visible robot is a transparent 4,180-byte WebP of the actual rig. It has no story-specific prop or text. The image occupies the same coordinates as the canvas robot and stays visible until the renderer finishes drawing. A failed 3D import leaves the still and the independent film controls in place. After hydration, `mountStoryHero.js` loads the 3D scene separately from the picker and video player. The renderer uses the local Three.js r180 modules (MIT, licence in `scene/vendor`) and a CPU triangle renderer where WebGL2 is unavailable. Use `?scene=13&frame=2400` to inspect a settled example. On every screen the robot starts standing beside the first example. Keep the jump to chat and back on scroll and video playback.

When changing the rig or projection, regenerate the still from the neutral frame at 0 ms before adding grain. Render only the robot at 2× with the software renderer and the default camera, cropped to x=260…540 and y=0…390 on the 560 × 390 artboard. Save a transparent lossless WebP under a new versioned name in `public/showcase/v1`. Recheck alignment on both screen sizes. Grain starts with neutral texels and is built in short idle slices after the first draw.

The illustration starts locked so a swipe over the robot scrolls the page. A quick double tap in the drawing toggles one-finger rotation. Scrolling outside the drawing locks touch rotation again. Pinch zoom stays available. A single tap inside the drawing waits up to 300 ms for the second tap. The caption and play bar respond immediately.

Drag with the right mouse button to pan the camera and unlock rotation with the left button. A right click without movement leaves rotation locked. Escape resets the camera and locks both controls. No gesture state persists across page loads. A drag never opens chat or plays a film, even if it ends where it began.

Tap the visible head to open the homepage chat, or use the keyboard chat button. The hit test uses the camera and solid meshes from the displayed frame, so the target moves with the head and excludes parts hidden behind a prop or arm. Tap anywhere else on the poster, including the body or play bar, to play the current film. The same rig moves to the corner when the hero leaves view or a movie starts. Scrolling preserves the conversation.

## Preparing the public media

Run the following with the desired original, output prefix and poster timestamp. The 08 poster uses 2.82 seconds. Keep audio in the file. The player starts muted.

```sh
input=08-master.mp4
prefix=public/showcase/v1/08
ffmpeg -ss 2.82 -i "$input" -vf scale=1280:720:flags=lanczos -frames:v 1 -c:v libwebp -quality 91 "$prefix.webp"
ffmpeg -i "$input" -map 0:v:0 -map 0:a:0 -map_metadata -1 \
  -vf scale=1280:720:flags=lanczos:out_color_matrix=bt709 \
  -c:v libx264 -preset medium -crf 20 -g 60 -pix_fmt yuv420p \
  -color_primaries bt709 -colorspace bt709 -color_trc bt709 \
  -c:a aac -b:a 112k -ar 48000 -ac 2 -movflags +faststart "$prefix.mp4"
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration "$prefix.mp4"
```

Time the English descriptions of the visual actions to scene changes. The soundtrack has no spoken dialogue. The in-page player shows cues below the frame to leave the progress strip visible. Native iOS fullscreen uses the subtitle track.

## Player layout

The illustrated teaser determines the responsive stage size at all times, even when hidden and inert. The player overlays that exact stage without changing its dimensions or the document positions of the headline, CTA or following sections. The video fills the available player area with centered `object-fit: contain` (16:9, full width where height permits); the film-blue background fills any unused space. The 44px close button floats over the top-right corner. Keep the title, picker and error message on the same dark surface beneath the video. Reserve the longest preview titles to prevent jumps between stories or after closing a film. Direct playback never scrolls the page; a picker may bring a completely offscreen stage into view. Resize during playback follows the teaser's responsive geometry, and the renderer is refreshed when the teaser returns.

## Verification

Run `npx vitest run businesses/new --testTimeout=25000`. Load both homepages with a cold cache. Check the first caption before and after the renderer starts, follow all 17 examples and verify the same sequence begins again. Check the neighbours of a film after choosing it from the picker. No film should load before a visitor selects it. Verify MP4 range responses, captions on /en, a complete preview transition, mute, pause, seek, fullscreen, arrow keys, direct selection and returning to the illustration after playback. Check background tabs, the consultation modal, reduced motion and offscreen playback. A short viewport must still permit scrolling. At 359, 647, 1147 and 1905 px, check headline fit, the full frame, control reach and the film picker. Measure the stage, CTA and next section before play, while playing, after an alternate film selection, and after closing. Check a viewport resize during playback and verify that the preview returns to the same measured stage. Do not send live forms.
