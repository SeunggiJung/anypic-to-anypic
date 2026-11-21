import type { PairPages } from "../../../seo/pairLogic";

/**
 * Hand-written body of the 8 remaining pair pages (English).
 * Same measurements as ko/pairNotes.ts (2026-11-21, 1 KB = 1024 bytes). See that file for how they were taken.
 * `[text](/path/)` inside a sentence becomes a locale-prefixed link.
 */
export const PAIR_NOTES: PairPages = {
  "heic-to-jpg": {
    title: "HEIC to JPG – Open iPhone Photos on Windows",
    description:
      "Convert iPhone HEIC photos to JPG when Windows or an upload form won't take them. Measured: why the JPG can get larger, and what happens to the date and location.",
    h1: "Convert HEIC to JPG",
    purpose: [
      "Use this page when photos copied off an iPhone end in .HEIC and won't open in the Windows Photos app, or when a job site, online store or government form refuses the file. As JPGs, they open almost anywhere.",
      "For the background (why HEIC doesn't open, and how to add HEIC support to Windows), see the [HEIC guide](/guides/what-is-heic/).",
    ],
    watchOut: [
      "Photo metadata (EXIF) such as the capture date, location and camera model is not carried over to the JPG. Apps that sort by date may file the photo under the day you converted it, so keep the original HEIC.",
      "A small HEIC saved as a quality-90 JPG can come out nearly twice as large, because HEIC stores the same picture in fewer bytes.",
      "A Live Photo copied to a PC arrives as two files: the still (.HEIC) and a short clip (.MOV). Only the still is converted here.",
      "If the upload form has a hard limit such as 1 MB or 500 KB, [Compress to a target size](/tools/compress-to-size/) adjusts quality and dimensions for you.",
    ],
    measured: {
      input:
        "Two photos taken by the site's operator (a roast chicken and a dog). The HEIC files in table 1 were encoded with libheif (x265), not by an iPhone. Table 2 uses the chicken photo at its original 3000×4000, the same 12 megapixels as a standard iPhone photo.",
      settings:
        "Table 1 repeats the figures published in the [HEIC guide](/guides/what-is-heic/) (this site's converter, JPG quality 90). Table 2 was saved with Chrome's JPG encoder, the same path the converter uses.",
      tables: [
        {
          caption: "Table 1. Test HEIC files → JPG quality 90",
          head: ["Photo", "HEIC", "JPG 90", "Change"],
          rows: [
            ["Chicken", "176 KB (quality 50)", "343 KB", "1.9× larger"],
            ["Chicken", "464 KB (quality 70)", "371 KB", "20% smaller"],
            ["Dog", "119 KB (quality 50)", "268 KB", "2.3× larger"],
            ["Dog", "399 KB (quality 70)", "296 KB", "26% smaller"],
          ],
        },
        {
          caption: "Table 2. A 12-megapixel photo saved as JPG",
          head: ["Setting", "JPG size"],
          rows: [
            ["Full size, quality 90", "2.1 MB"],
            ["Full size, quality 80", "1.4 MB"],
            ["Long side 2048 px, quality 85", "568 KB"],
          ],
        },
      ],
      takeaway:
        "The smaller the HEIC, the more the JPG grew. To get under an upload limit, shrinking the long side to about 2048 px did far more than lowering quality (2.1 MB → 568 KB).",
      note:
        "HEIC files from an actual iPhone use different encoder settings, so the ratios in table 1 may differ. Photos full of fine texture, like leaves or fur, come out larger at every setting.",
    },
    sections: [
      {
        title: "Getting JPGs from the iPhone in the first place",
        body: [
          "Convert existing photos here, and change the phone for future ones: Settings → Camera → Formats → Most Compatible saves new photos as JPG. Setting Settings → Photos → Transfer to Mac or PC to Automatic converts photos when they're copied over a cable. Either way, the photos take more space on the phone.",
        ],
      },
    ],
    faq: [
      {
        q: "The JPG is bigger than the HEIC. Did something go wrong?",
        a: "No. In a test with two photos, HEIC was about 37–39% smaller than JPG at the same PSNR, so moving a compact HEIC into a high-quality JPG adds bytes. Lowering the quality to 80 or reducing the dimensions brings it back down.",
      },
      {
        q: "Does the JPG keep the date and location the photo was taken?",
        a: "No. This converter doesn't copy photo metadata when converting HEIC to JPG; the option to keep it only applies to JPG → JPG. That's handy when sharing a photo without its location, but keep the HEIC if you need the date.",
      },
      {
        q: "Wouldn't installing the HEIC extension on Windows be enough?",
        a: "For viewing on your own PC, yes. The extension only affects that PC's Photos app and File Explorer, though. Upload forms on websites and the person receiving the photo may still be unable to open HEIC, so photos you send or upload are safer as JPG.",
      },
    ],
    links: [
      { href: "/guides/what-is-heic/", label: "What is HEIC and why won't it open?", note: "Why HEIC fails on Windows, the extension, and HEIC vs JPG sizes" },
      { href: "/tools/exif-viewer/", label: "EXIF viewer & remover", note: "Check whether a photo still carries location data before posting it" },
      { href: "/tools/compress-to-size/", label: "Compress to a target size", note: "Fit an upload limit such as 1 MB automatically" },
      { href: "/guides/remove-photo-location-exif/", label: "How to remove location data (EXIF) from photos", note: "Other ways to strip location on phones and PCs" },
    ],
  },

  "heic-to-png": {
    title: "HEIC to PNG – Lossless iPhone Photos for Editing",
    description:
      "Convert iPhone HEIC photos to PNG. When PNG is actually worth it, a measured 17 MB PNG from a 12-megapixel photo, and how to keep the file size manageable.",
    h1: "Convert HEIC to PNG",
    purpose: [
      "There are only a few good reasons to turn an iPhone photo into a PNG: an editor or upload form that accepts nothing else, or a working copy you plan to edit and save many times without adding compression loss.",
      "If you just want to view or send the photo, [HEIC → JPG](/heic-to-jpg/) produces files about eight times smaller.",
    ],
    watchOut: [
      "PNG barely compresses photographs. A 12-megapixel photo came out above 17 MB (see the measurements). Check the size before emailing it.",
      "No transparent background appears. Camera photos have no transparency, so the PNG shows the background exactly as shot.",
      "The PNG carries no capture date or location. Extra data such as the depth map from Portrait mode is dropped as well; only the main image is kept.",
    ],
    measured: {
      input:
        "The operator's chicken photo, at its original 3000×4000 (12 MP) and at two smaller sizes. The source was a JPG with the same pixel count, not a HEIC.",
      settings:
        "Decoded in Chrome and saved as PNG and as JPG quality 90, the same way the converter works. The 960×1280 figures match those in the [HEIC guide](/guides/what-is-heic/).",
      tables: [
        {
          caption: "The same photo saved as PNG and JPG",
          head: ["Dimensions", "PNG", "JPG 90", "PNG ÷ JPG"],
          rows: [
            ["3000×4000", "17.4 MB", "2.1 MB", "about 8×"],
            ["1536×2048", "5.9 MB", "717 KB", "about 8×"],
            ["960×1280", "2.6 MB", "343 KB", "about 8×"],
          ],
        },
      ],
      takeaway:
        "If it has to be PNG, reduce the dimensions first: a 2048 px long side took the file from 17.4 MB to 5.9 MB. At every size, the PNG was roughly eight times the quality-90 JPG.",
      note:
        "PNG size depends on pixel count and content far more than on the source format, so a HEIC source lands in a similar range. Noisy low-light shots come out larger.",
    },
    sections: [],
    faq: [
      {
        q: "Is a PNG better quality than a JPG?",
        a: "The PNG stores the decoded pixels without changing any of them. A quality-90 JPG changes them very slightly; on the 960×1280 test photo its PSNR against the original was above 38 dB, which is hard to tell apart by eye. Detail lost when the HEIC was saved doesn't come back in either case.",
      },
      {
        q: "Will a photo with the subject cut out on an iPhone come out transparent?",
        a: "Only if the HEIC file itself contains transparent pixels. The converter copies the pixels that are in the file; it doesn't remove backgrounds.",
      },
      {
        q: "The PNG is too large to upload.",
        a: "Convert again with smaller width and height in the options. As the table shows, a 2048 px long side cuts the file to about a third. If that's still too big, ask whether the recipient accepts JPG instead.",
      },
    ],
    links: [
      { href: "/guides/what-is-heic/", label: "What is HEIC and why won't it open?", note: "HEIC, JPG and PNG sizes measured with test HEIC files" },
      { href: "/guides/png-vs-jpg/", label: "PNG vs JPG", note: "How the two formats differ for photos and screenshots" },
      { href: "/tools/compress-to-size/", label: "Compress to a target size", note: "When the file has to fit a fixed limit" },
    ],
  },

  "webp-to-jpg": {
    title: "WebP to JPG – Fix a .webp Image Saved from a Website",
    description:
      "Convert .webp images saved from websites to JPG for apps and upload forms that reject them. Measured: how much the JPG grows at each quality, and the quality cost.",
    h1: "Convert WebP to JPG",
    purpose: [
      "Right-clicking an image and choosing \"Save image as\" often produces a .webp file that older versions of Office, some image viewers and store listing forms refuse to open. This page turns it into a JPG.",
      "Nothing is wrong with the picture. The site sent WebP to save bandwidth, and the browser saved what it received. As a JPG, it opens in nearly all of those places.",
    ],
    watchOut: [
      "Expect the JPG to be larger than the WebP. On the test photo, JPG at quality 90 was about 1.9 times the WebP's size.",
      "Transparent WebP images (stickers, logos) get a solid background in JPG, white by default. To keep transparency, use [WebP → PNG](/webp-to-png/).",
      "Animated WebP files become a single JPG of the first frame.",
      "This compresses an already lossy image a second time. If the original JPG of the same image is available, use that instead.",
    ],
    measured: {
      input:
        "The operator's chicken photo (960×1280) saved by the browser as WebP quality 80 (171 KB), similar to what websites serve.",
      settings:
        "That WebP was converted to JPG at qualities 95 to 70 in Chrome, the same way the converter works. PSNR is measured against the photo before it became a WebP; higher means closer. The WebP itself scored 36.4 dB.",
      tables: [
        {
          caption: "WebP 80 (171 KB) → JPG",
          head: ["JPG quality", "Size", "vs. WebP", "PSNR vs. original"],
          rows: [
            ["95", "449 KB", "2.6×", "35.8 dB"],
            ["90", "319 KB", "1.9×", "35.2 dB"],
            ["85", "253 KB", "1.5×", "34.7 dB"],
            ["80", "215 KB", "1.3×", "34.3 dB"],
            ["70", "170 KB", "about the same", "33.5 dB"],
          ],
        },
      ],
      takeaway:
        "Matching the WebP's file size took JPG quality 70, which moved the image further from the original (36.4 dB → 33.5 dB). Without a size limit, quality 85–90 is a sensible choice.",
      note:
        "One photo, measured with Chrome's encoders. The ratios shift with the quality the website used for its WebP, and images with large flat areas tend to show a smaller gap.",
    },
    sections: [],
    faq: [
      {
        q: "Why do images saved from websites end up as WebP?",
        a: "Many sites serve WebP to browsers that support it because the same picture takes fewer bytes. The browser saves the file it received, so it ends in .webp. The image isn't damaged.",
      },
      {
        q: "Does converting to JPG reduce quality?",
        a: "Slightly. At quality 90 the PSNR against the original dropped from 36.4 dB to 35.2 dB, which is hard to see side by side. Below quality 70, edges start to smear.",
      },
      {
        q: "Will a transparent WebP turn black as a JPG?",
        a: "Here it's filled with the background color from the options, white by default. For an image going on a dark page, pick that color before converting.",
      },
    ],
    links: [
      { href: "/guides/webp-vs-jpg/", label: "WebP vs JPG", note: "How the formats differ, with sizes at equal quality" },
      { href: "/tools/compress-to-size/", label: "Compress to a target size", note: "When the JPG is over an upload limit" },
      { href: "/formats/#webp", label: "About WebP", note: "Where WebP opens and where it doesn't" },
    ],
  },

  "webp-to-png": {
    title: "WebP to PNG – Keep the Transparent Background",
    description:
      "Convert transparent WebP stickers and icons to PNG. Measured: whether soft semi-transparent shadows survive, and how much a photo WebP grows as PNG.",
    h1: "Convert WebP to PNG",
    purpose: [
      "Use this page when a WebP with a transparent background (a sticker, an icon, a cut-out product shot) has to go into another program with its transparency intact, or when your editor or game engine can't import WebP.",
      "Unlike JPG, PNG keeps transparency. For an ordinary photo that doesn't need it, [WebP → JPG](/webp-to-jpg/) is far smaller.",
    ],
    watchOut: [
      "A photo WebP grows more than tenfold as PNG: a 171 KB photo became 2.2 MB.",
      "If \"Fill transparent areas and margins with the background color\" is switched on in the options, transparent areas are painted with that color. Leave it off (the default) to keep them clear.",
      "Detail already smeared by lossy WebP compression stays smeared. PNG only stops it from getting worse.",
      "An animated WebP sticker becomes a still PNG of its first frame.",
    ],
    measured: {
      input:
        "A made-up logo drawn for this test (512×512, transparent background, soft drop shadow), with 29,388 semi-transparent pixels from the shadow. It was saved by the browser as WebP quality 90 and used as the source.",
      settings:
        "Converted to PNG and to JPG quality 90 in Chrome, the same way the converter works, then the alpha value of every pixel was compared with the original.",
      tables: [
        {
          caption: "Transparent logo WebP → PNG / JPG",
          head: ["File", "Size", "Semi-transparent pixels", "Alpha values"],
          rows: [
            ["WebP 90 (source)", "11.3 KB", "29,388", "-"],
            ["→ PNG", "52.3 KB", "29,388", "all identical to the original"],
            ["→ JPG 90", "16.0 KB", "0", "everything filled with white"],
          ],
        },
        {
          caption: "And a photo",
          head: ["File", "Size"],
          rows: [
            ["Photo WebP 80 (960×1280)", "171 KB"],
            ["→ PNG", "2.2 MB (about 13×)"],
          ],
        },
      ],
      takeaway:
        "Even the semi-transparent shadow came through the PNG without a single pixel changing. The price was size: the same logo was about 4.6 times larger as PNG than as WebP.",
      note:
        "This WebP was made by Chrome, which stored the alpha channel losslessly even in lossy mode. WebP files from other software may already have slightly altered transparent edges.",
      image: {
        src: "/images/pairs/webp-to-png-transparency.png",
        alt: "A transparent logo shown over a checkerboard three times. The WebP 90 source (11.3 KB) and the PNG conversion (52.3 KB) have the same transparent background and soft shadow; the JPG 90 conversion (16.0 KB) sits on a solid white square",
        width: 964,
        height: 366,
      },
    },
    sections: [],
    faq: [
      {
        q: "The converted PNG shows a white (or black) background.",
        a: "Some image viewers draw transparent areas as white or black. Open the file in an editor that shows transparency as a checkerboard to check. If the background-fill option was on, the area really was filled with that color.",
      },
      {
        q: "Will the PNG look sharper than the WebP?",
        a: "No, the visible image is identical. The difference is that later edits and saves won't degrade the PNG.",
      },
      {
        q: "Game sprites arrived as WebP. Should they be converted?",
        a: "Some game engines and design tools can't import WebP, so PNG is the safe choice, and transparency carries over. If the sprites need to be packed into one sheet or a sheet split into frames, continue with the sprite sheet tool.",
      },
    ],
    links: [
      { href: "/tools/sprite-sheet/", label: "Sprite sheet splitter & packer", note: "Pack converted sprites into a sheet, or split a sheet into frames" },
      { href: "/guides/unify-image-size-for-games/", label: "Unify image sizes for a game", note: "Turn mixed images into same-size PNGs in one batch" },
      { href: "/formats/#png", label: "About PNG", note: "How PNG handles transparency" },
    ],
  },

  "png-to-jpg": {
    title: "PNG to JPG – Shrink PNGs (and When It Barely Helps)",
    description:
      "Convert oversized PNGs to JPG to fit upload and email limits. Measured: a photo PNG shrank to an eighth; a text-heavy screenshot barely shrank.",
    h1: "Convert PNG to JPG",
    purpose: [
      "Use this page when a PNG is too large to attach or upload, or when a submission form only accepts JPG.",
      "How much you save depends on what the PNG contains. A photo stored as PNG shrinks dramatically; a screenshot made mostly of text and flat color may barely change.",
    ],
    watchOut: [
      "Transparent areas are filled with the background color, white by default. For a logo going on a dark background, change the color in the options first.",
      "Screenshots with lots of text and thin lines get blurry letter edges as quality drops. For those, keeping PNG or using WebP may work better (see the measurements).",
      "Converting the JPG back to PNG won't undo the blur. Keep the original PNG.",
      "If there's a fixed size limit, [Compress to a target size](/tools/compress-to-size/) finds the quality and dimensions for you.",
    ],
    measured: {
      input:
        "Two images. ① A screenshot of a made-up admin dashboard drawn for this test (1280×800, English text, flat menus, a gradient banner). ② The operator's chicken photo saved as a full-resolution (3000×4000) PNG.",
      settings:
        "Saved at several JPG qualities in Chrome, the same way the converter works. PSNR is measured against the original PNG; higher means closer.",
      tables: [
        {
          caption: "① Screenshot PNG 110.9 KB → JPG",
          head: ["Saved as", "Size", "PSNR vs. original"],
          rows: [
            ["JPG 95", "140.2 KB", "42.6 dB"],
            ["JPG 90", "114.2 KB", "41.3 dB"],
            ["JPG 80", "89.0 KB", "38.3 dB"],
            ["JPG 60", "66.5 KB", "34.7 dB"],
            ["For comparison: WebP 90", "65.8 KB", "-"],
          ],
        },
        {
          caption: "② Photo PNG 17.4 MB → JPG",
          head: ["Setting", "Size"],
          rows: [
            ["JPG 90", "2.1 MB"],
            ["JPG 80", "1.4 MB"],
            ["Long side 2048 px, JPG 85", "568 KB"],
          ],
        },
      ],
      takeaway:
        "The photo PNG dropped to about an eighth at JPG 90, but the screenshot's JPG 90 was slightly larger than its PNG, and 26% larger at quality 95. For screenshots, WebP cut the size where JPG couldn't.",
      note:
        "The screenshot PNG was saved with an optimizing tool, so it's on the small side (the browser's own PNG of the same image is 162.3 KB). The fewer colors and the larger the flat areas, the better PNG does.",
    },
    sections: [],
    faq: [
      {
        q: "I converted a PNG to JPG and the file is about the same size.",
        a: "That's expected for images made mostly of text, icons and flat color. PNG compresses runs of identical color very well, and in the test the screenshot's JPG 90 was about the same size as the PNG. For images like that, reducing the dimensions or saving as WebP helps more.",
      },
      {
        q: "What quality setting should I use?",
        a: "80–90 is plenty for photos. For screenshots with text, the gap from the original widened sharply between quality 80 (38.3 dB) and 60 (34.7 dB) in the test, so stay at 80 or above when the text needs to stay readable.",
      },
      {
        q: "What happens to a transparent PNG logo?",
        a: "JPG has no transparency, so transparent areas take the background color from the options. Keep the white default for white paper or white web pages, or pick the color of whatever the logo will sit on. If it has to stay transparent, use PNG or WebP rather than JPG.",
      },
    ],
    links: [
      { href: "/guides/png-vs-jpg/", label: "PNG vs JPG", note: "Zoomed comparison around text, plus photo measurements" },
      { href: "/guides/reduce-image-size-for-web/", label: "How to reduce image size for the web", note: "Dimensions first, then format, then quality" },
      { href: "/tools/compress-to-size/", label: "Compress to a target size", note: "When there's a limit such as 200 KB" },
    ],
  },

  "jpg-to-png": {
    title: "JPG to PNG – What Converting Does (and Doesn't) Fix",
    description:
      "Convert JPG to PNG for tools that require PNG or files you'll edit repeatedly. Measured: the PNG is about 7× larger, and how much a JPG degrades over 10 re-saves.",
    h1: "Convert JPG to PNG",
    purpose: [
      "Use this page when an editor or upload form only accepts PNG, or when you want a working file that won't pick up more compression damage as you edit and save it.",
      "Two things people often hope for won't happen: the image won't get sharper, and the background won't become transparent. The PNG holds exactly what the JPG shows now.",
    ],
    watchOut: [
      "The file gets about seven times larger (a 343 KB photo became 2.3 MB). Unless PNG is required, JPG is the better fit.",
      "A white background stays white pixels. Making it transparent needs a separate background-removal step.",
      "Blocky smudges and halos from the JPG save carry over into the PNG. Pixel art that was blurred by JPG won't come out clean just by switching formats.",
      "Game sprite sheets received as JPG won't gain transparent gaps between frames. To cut a sheet into frames, use the [sprite sheet tool](/tools/sprite-sheet/).",
    ],
    measured: {
      input: "The operator's chicken photo (960×1280) saved as JPG at quality 90 (343 KB) and quality 80.",
      settings:
        "Each JPG was re-saved nine more times at the same quality in Chrome (no edits in between), measuring PSNR against the original photo after each save. The PNG column is the quality-90 JPG converted to PNG and re-saved nine more times the same way.",
      tables: [
        {
          caption: "PSNR vs. the original after each save (dB, higher is closer)",
          head: ["Saves", "JPG 90", "JPG 80", "JPG 90 → PNG"],
          rows: [
            ["1", "38.44", "35.95", "38.44"],
            ["2", "38.35", "35.91", "38.44"],
            ["5", "38.16", "35.83", "38.44"],
            ["10", "37.99", "35.80", "38.44 (no pixel changed)"],
          ],
        },
        {
          caption: "File size",
          head: ["File", "Size"],
          rows: [
            ["JPG 90", "343 KB"],
            ["→ PNG", "2.3 MB (about 7×)"],
          ],
        },
      ],
      takeaway:
        "Re-saving with the same settings and no edits cost the JPG only 0.45 dB over ten saves, and the PNG didn't change at all. If plain re-saving is the only worry, there's little reason to switch to PNG.",
      note:
        "Cropping, resizing or color adjustments between saves can change the picture, and that wasn't part of this test. Programs that change quality settings from save to save can also degrade a JPG faster.",
    },
    sections: [],
    faq: [
      {
        q: "Will converting JPG to PNG improve the quality?",
        a: "No. Information discarded when the JPG was saved can't be recovered. The PNG keeps the current state and prevents further loss from later edits and saves.",
      },
      {
        q: "Can the white background become transparent?",
        a: "The converter doesn't remove backgrounds. JPG has no transparency, so the white background is just another color. Use an editor with background removal first, then save as PNG.",
      },
      {
        q: "What happens to the camera data (EXIF)?",
        a: "It isn't included in the PNG. The option to keep the original metadata only applies to JPG → JPG conversions.",
      },
    ],
    links: [
      { href: "/guides/png-vs-jpg/", label: "PNG vs JPG", note: "Which images belong in which format" },
      { href: "/guides/unify-image-size-for-games/", label: "Unify image sizes for a game", note: "Batch images from different sources into same-size PNGs" },
      { href: "/tools/sprite-sheet/", label: "Sprite sheet splitter & packer", note: "Split a sheet into frames, or pack images into one" },
    ],
  },

  "png-to-ico": {
    title: "PNG to ICO – Make a favicon.ico or Windows Icon File",
    description:
      "Turn one PNG into a favicon.ico or an .ico for a Windows shortcut. Includes measured ICO sizes at 16–256 px, and where to make a full multi-size favicon set.",
    h1: "Convert PNG to ICO",
    purpose: [
      "Use this page when you need a single .ico file: a favicon.ico for a website's root folder, or an icon for a Windows shortcut or folder. The converter turns one PNG into one ICO containing one size.",
    ],
    callout: {
      title: "Need a full set of website icons?",
      body:
        "Modern sites use more than a lone favicon.ico, such as a 180 px icon for phone home screens. [Favicon & app icon generator](/tools/favicon-generator/) turns one image into favicon.ico, 180/192/512 px PNGs, a web manifest and the HTML tags, all in one ZIP. Use the converter below when a single .ico file is all you need.",
    },
    watchOut: [
      "The ICO holds a single size. Sources larger than 256 px are scaled down to 256×256, and in small spots like a 16 px browser tab, the browser or Windows scales that image down again on the fly.",
      "Non-square images are centered with transparent padding. A wide logo ends up tiny inside the icon, so crop the symbol to a square first.",
      "Small PNGs aren't enlarged: a 32×32 PNG gives a 32×32 ICO. To use a small pixel-art icon at a larger size, scale it by a whole number first with the [Pixel art upscaler](/tools/pixel-art-upscale/) (for example 32 px × 8 = 256 px).",
      "Logos with lettering turn to mush at 16 and 32 px. The [favicon guide](/guides/make-favicon/) has a size-by-size comparison.",
    ],
    measured: {
      input: "A made-up logo drawn for this test (1024×1024 PNG, 24.9 KB, transparent background, four colors, no text).",
      settings:
        "Scaled down and saved as PNG in Chrome, the same way the converter works; the file sizes follow this site's ICO layout (one PNG plus a 22-byte header).",
      tables: [
        {
          caption: "The same logo as ICO at each size",
          head: ["ICO size", "File size"],
          rows: [
            ["256×256", "8.3 KB"],
            ["128×128", "3.8 KB"],
            ["64×64", "1.8 KB"],
            ["48×48", "1.6 KB"],
            ["32×32", "947 bytes"],
            ["16×16", "506 bytes"],
          ],
        },
      ],
      takeaway:
        "Even at 256×256 the icon was 8.3 KB, so favicon file size is nothing to worry about. It's smaller than the 24.9 KB source only because the dimensions shrank.",
      note:
        "Shadows and gradients make icons heavier: the same logo with a drop shadow was 11.5 KB at 256×256, and images with many colors, like photos, can be larger still.",
    },
    sections: [],
    faq: [
      {
        q: "Can one ICO contain 16, 32 and 48 px versions?",
        a: "Not from this converter; it stores one size. Use the favicon generator for multiple sizes. That said, current browsers and Windows scale a single 256×256 ICO down to whatever size they need.",
      },
      {
        q: "How do I use it as a Windows shortcut icon?",
        a: "Right-click the shortcut, choose Properties, open the Shortcut tab, click Change Icon and pick the .ico file. Making it 256×256 keeps it sharp in File Explorer's large icon views.",
      },
      {
        q: "Is favicon.ico on its own enough?",
        a: "It covers the browser tab in most cases. Icons used when someone adds the site to a phone's home screen (such as the 180 px apple-touch-icon) are separate PNGs, so when setting up a whole site, generating the full set is quicker.",
      },
    ],
    links: [
      { href: "/tools/favicon-generator/", label: "Favicon & app icon generator", note: "favicon.ico, 180/192/512 px PNGs, manifest and HTML tags in one go" },
      { href: "/guides/make-favicon/", label: "How to make a favicon", note: "ICO, PNG or SVG, with a 16/32/180 px comparison" },
      { href: "/tools/pixel-art-upscale/", label: "Pixel art upscaler", note: "Enlarge small pixel icons without blur" },
    ],
  },

  "png-to-svg": {
    title: "PNG to SVG – Turn a Logo into a Scalable Vector",
    description:
      "Trace a logo or icon PNG into an SVG that stays sharp at any size. Measured: how a 64 px to 1024 px source changes the shape and file size.",
    h1: "Convert PNG to SVG",
    purpose: [
      "Use this page when a logo or icon PNG needs to become an SVG: for large prints, for cutting or laser machines, or for a web icon that has to stay crisp at any size.",
      "The converter traces the outline of each area of color and redraws it as shapes. The result is a new drawing that closely resembles the original, not a copy of it.",
    ],
    watchOut: [
      "Larger source PNGs give smoother outlines. From a 64 px logo, a circle came out as a lumpy polygon (see the comparison image).",
      "Photos don't work. Images with many colors trigger a warning, and the SVG easily ends up larger than the PNG.",
      "For logos with lettering, the color and detail settings can change the file size dozens of times over. The [PNG to SVG caveats guide](/guides/png-to-svg-caveats/) compares them.",
      "Tracing pixel art can soften or shift its square pixel corners. To keep the pixel look at a larger size, a whole-number scale-up with the [Pixel art upscaler](/tools/pixel-art-upscale/) is the better route.",
    ],
    measured: {
      input:
        "A made-up logo drawn for this test (rounded square, sun and mountains, four colors, no text), prepared as 64, 128, 256, 512 and 1024 px PNGs.",
      settings:
        "Traced with this site's own tracing function at the default settings (8 colors, medium detail). It was run in Node rather than in a browser, so results in the page may differ by a few bytes.",
      tables: [
        {
          caption: "SVG results by source size",
          head: ["Source PNG", "PNG size", "SVG size", "Paths"],
          rows: [
            ["64×64", "1.1 KB", "1.8 KB", "10"],
            ["128×128", "2.2 KB", "3.0 KB", "19"],
            ["256×256", "4.6 KB", "6.2 KB", "40"],
            ["512×512", "10.7 KB", "14.0 KB", "100"],
            ["1024×1024", "24.9 KB", "27.5 KB", "204"],
          ],
        },
      ],
      takeaway:
        "Bigger sources made bigger SVGs, though all stayed under 30 KB, and from 256 px up the circle and mountain edges came out clean. If only a small PNG is available, zoom into the result and check the outlines.",
      note:
        "This is a simple four-color logo. Logos with text or gradients can produce far more paths and much larger files at the same settings.",
      image: {
        src: "/images/pairs/png-to-svg-source-size.png",
        alt: "The same logo traced to SVG from 64, 128, 256 and 512 px PNGs, enlarged to the same size and cropped around the sun and mountain peak. The 64 px result has an angular sun and stray patches on the mountain, the 128 px sun still has a bumpy edge, and the 256 and 512 px results have smooth circles and clean mountain edges",
        width: 1280,
        height: 388,
      },
    },
    sections: [],
    faq: [
      {
        q: "Can I edit the SVG in Illustrator or Figma?",
        a: "Yes. The output is ordinary SVG paths. Because each area of color is a separate shape, though, the structure isn't as tidy as a vector built by the original designer.",
      },
      {
        q: "How should I set colors and detail?",
        a: "Start with slightly more colors than the logo actually uses (4–8) and medium detail. Raise the detail if outlines look rough; lower the color count if the file is too large or small stray patches appear.",
      },
      {
        q: "The result looks a little different from the PNG. Is that normal?",
        a: "Yes. Tracing estimates outlines and redraws them, so small differences are expected. When exact shapes matter, as with a company logo, look for the original vector file (AI, PDF, Figma) first.",
      },
    ],
    links: [
      { href: "/guides/png-to-svg-caveats/", label: "PNG to SVG: what works and what doesn't", note: "Results for text logos, gradients and photos at each setting" },
      { href: "/tools/pixel-art-upscale/", label: "Pixel art upscaler", note: "For pixel art, scale by whole numbers instead of tracing" },
      { href: "/guides/svg-to-png-size/", label: "Choosing a resolution for SVG to PNG", note: "When exporting the SVG back to PNG" },
    ],
  },
};
