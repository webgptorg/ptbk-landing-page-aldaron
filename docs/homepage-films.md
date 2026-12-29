# Homepage films v1

The public Czech and English homepages share the same 17 Czech product films. Each is a fictional example. Preserve the distinction between an action completed, a planned action awaiting review and a decision reserved for a person.

## How to change the order or add an example

1. Edit the entry in `businesses/new/automationHeadlines.ts`. The two-digit film ID is independent of the display order. Move a whole entry to change the first example. The first entry also supplies the accessible homepage promise.
2. Keep the matching `kind` in both locales of `automationCopy.ts`. Match quantities, approvals and dates against the actual film. Configure the icons and any special workflow output in `AutomationExamples.tsx`.
3. Supply the MP4, a readable opening WebP still and timed English WebVTT cues. Use a new versioned path for changed media because previously published URLs are cached for a year. Update the path and matching cache rule in `next.config.js`. Master exports and project files stay outside the website.
4. Update the sequence and localization tests if the number of examples changes.
5. Six examples also appear in the control section through `DESK` in `businesses/new/WorkDesk.tsx`. If the film changes what a person decides, move the entry to the other group. A new drawing needs its own view box there.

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

Run `npx vitest run businesses/new --testTimeout=25000`. Load both homepages with a cold cache. Only the active film should load. Verify MP4 range responses, captions on /en, a complete automatic transition, mute, pause, seek, fullscreen, previous/next, direct selection and closing the old disclosure. Check background tabs, the consultation modal, reduced motion and offscreen playback. A short viewport must still permit scrolling. At 359, 647, 1147 and 1905 px, check headline fit, the full frame, control reach and the expanded workflow. Do not send live forms.
