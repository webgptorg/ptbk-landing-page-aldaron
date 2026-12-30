# Homepage films v1

The public Czech and English homepages share the same 17 Czech product films. Each is a fictional example. Preserve the distinction between an action completed, a planned action awaiting review and a decision reserved for a person.

## How to change the order or add an example

1. Set the opening film and both languages of the short benefit for each film in `businesses/new/story-hero/stories.ts`. Use the two-digit film ID from `automationHeadlines.ts`. The first item opens the page. The remaining previews rotate in shuffled order. The heading and the explanation of the service stay fixed. Each rotating benefit sits below its matching illustration and describes a specific action in the customer’s tools.
2. Keep the matching `kind` in both locales of `automationCopy.ts`. Match quantities, approvals and dates against the actual film. Include the drawing and gesture for each film in `story-hero/heroObjects.js` and `story-hero/heroGestures.js`.
3. Supply the MP4, a readable opening WebP still and timed English WebVTT cues. Use a new versioned path for changed media because previously published URLs are cached for a year. Update the path and matching cache rule in `next.config.js`. Master exports and project files stay outside the website.
4. Update the sequence and localization tests if the number of examples changes. Check that the active illustration, caption, benefit and video stay paired without moving the consultation button.
5. The separate `#control` diagram in `businesses/new/ControlFlow.tsx` uses one example to illustrate the approval boundary. Its copy lives in `automationCopy.ts`.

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

## Verification

Run `npx vitest run businesses/new --testTimeout=25000`. Load both homepages with a cold cache. No film should load before a visitor selects it. Verify MP4 range responses, captions on /en, a complete preview transition, mute, pause, seek, fullscreen, arrow keys, direct selection and returning to the illustration after playback. Check background tabs, the consultation modal, reduced motion and offscreen playback. A short viewport must still permit scrolling. At 359, 647, 1147 and 1905 px, check headline fit, the full frame, control reach and the film picker. Do not send live forms.
