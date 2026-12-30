# Homepage films v1

The public Czech and English homepages share the same 17 Czech product films. Each is a fictional example. Preserve the distinction between an action completed, a planned action awaiting review and a decision reserved for a person.

## How to change the order or add an example

1. Set the opening film and both languages of the short benefit for each film in `businesses/new/story-hero/stories.ts`. Use the two-digit film ID from `automationHeadlines.ts`. The first item opens the page. The remaining previews rotate in shuffled order. The heading and the explanation of the service stay fixed. Each rotating benefit sits below its matching illustration and describes a specific action in the customer’s tools.
2. Keep the matching `kind` in both locales of `automationCopy.ts`. Match quantities, approvals and dates against the actual film. Build the prop and hand action for each film in `story-hero/scene` and add a question in both languages in `scene/chatPanel.js`.
3. Supply the MP4, a readable opening WebP still and timed English WebVTT cues. Use a new versioned path for changed media because previously published URLs are cached for a year. Update the path and matching cache rule in `next.config.js`. Master exports and project files stay outside the website.
4. Update the sequence and localization tests if the number of examples changes. Check that the active illustration, caption, benefit and video stay paired without moving the consultation button.
5. The separate `#control` diagram in `businesses/new/ControlFlow.tsx` uses one example to illustrate the approval boundary. Its copy lives in `automationCopy.ts`.

## Interactive illustration

The server supplies a static parcel and the native film controls. After hydration, `mountStoryHero.js` loads the 3D scene separately from the picker and video player. The renderer uses the local Three.js r180 modules (MIT, licence in `scene/vendor`) and a CPU triangle renderer where WebGL2 is unavailable. Use `?scene=13&frame=2400` to inspect a settled example. The public entry point starts on the parcel and shuffles the remaining 16 examples.

Drag to orbit. Click a visible part of the robot to open the guided questions, or activate the chat button with the keyboard. Click a prop or the play bar for the matching film. The same rig moves to the corner when the hero leaves view or a movie starts. Scrolling preserves the conversation. The answers come from the localized example synopses and do not call a chat service.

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

When a film opens, the 16:9 player meets the top and both horizontal edges of the hero stage on mobile and desktop. Keep the whole frame visible, with no surrounding padding or rounded frame. The 44px close button floats over the top-right corner on a contrasting background. The title, example picker and error message retain their text gutters beneath the frame. The illustrated teaser and headline are unchanged.

## Verification

Run `npx vitest run businesses/new --testTimeout=25000`. Load both homepages with a cold cache. No film should load before a visitor selects it. Verify MP4 range responses, captions on /en, a complete preview transition, mute, pause, seek, fullscreen, arrow keys, direct selection and returning to the illustration after playback. Check background tabs, the consultation modal, reduced motion and offscreen playback. A short viewport must still permit scrolling. At 359, 647, 1147 and 1905 px, check headline fit, the full frame, control reach and the film picker. Do not send live forms.
