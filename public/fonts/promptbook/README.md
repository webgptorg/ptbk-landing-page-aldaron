# Promptbook fonts

Headings: Exo 2, weight 600. Body/UI: Barlow 400, emphasis 500-700.
The Czech homepage hero uses the approved Montserrat Bold (700), a local
Latin/Czech WOFF subset with one regular upright style. Other headlines,
including the English homepage and licence page, retain Exo 2.
The deployment subtitle uses Exo 2 500. Body text uses line-height 1.6.

The English homepage heading uses HeroDetails.woff2 for the italic word AI.
A and I come from Exo 2 Italic at weight 740 (@fontsource-variable/exo-2).
The Czech ř and ů use modified Exo 2 600 outlines with matching right edges
and accent centres for variant E. This subset is licensed under exo2-OFL.txt.

Desktop: install Exo2-Variable.ttf and Barlow-*.ttf in your operating system
before editing the SVG slide/social templates. These are the same complete
font sources used for the website's WOFF2 files; Czech characters are included.

Web: keep fonts.css beside the WOFF2 files and include it with a stylesheet link.
Use font-family: "Exo 2", Arial, sans-serif for headings, and "Barlow", Arial,
sans-serif for body text. The brand.css file in the kit provides palette/type tokens.

Exo 2, Barlow and Montserrat are distributed under SIL Open Font License 1.1.
Keep exo2-OFL.txt, barlow-OFL.txt, montserrat-OFL.txt and provenance.json with
the respective fonts when redistributing them.
The outlined Promptbook wordmark is supplied as artwork; do not retype it.
