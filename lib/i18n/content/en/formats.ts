import type { FormatId } from "../../../formats";
import type { FormatText } from "../../../formatText";

/** Per-format descriptive text (English). Names, MIME types and numeric traits live in lib/formats.ts. */
export const FORMAT_TEXT: Record<FormatId, FormatText> = {
  png: {
    summary: "a versatile lossless format with transparency support",
    strengths: [
      "Lossless compression: no quality loss no matter how often you save",
      "Alpha channel (semi-transparency) support",
      "Crisp edges for text, line art and screenshots",
      "Opens in almost every browser and program",
    ],
    weaknesses: [
      "Photos are much larger than JPG or WebP",
      "Standard PNG has no animation (APNG is a separate extension)",
    ],
    useCases: ["Logos and icons", "Screenshots", "Images that need a transparent background", "Intermediate files for editing"],
    compatibility:
      "Supported by every modern browser, operating system and image editor. It is the safest choice when you want to avoid compatibility problems.",
  },
  jpg: {
    summary: "the most widely used lossy format for photos",
    strengths: [
      "Stores photos in very small files",
      "Opens on virtually every device and service",
      "Quality setting lets you trade file size against quality",
    ],
    weaknesses: [
      "No transparent background",
      "Quality degrades each time it is re-saved",
      "Blocky artifacts appear around sharp text and line art",
    ],
    useCases: ["Sharing photos", "Blog and online-shop product photos", "Email attachments", "Images for official or school submissions"],
    compatibility:
      "The most compatible photo format. Old software, print shops and upload forms mostly ask for JPG.",
  },
  webp: {
    summary: "a web format that is smaller than JPG and supports transparency and animation",
    strengths: [
      "Smaller files than JPG at the same quality",
      "Supports transparency and animation",
      "Supported by all major browsers today",
    ],
    weaknesses: [
      "Older programs and some upload forms may reject it",
      "Print shops and official submissions often still require JPG or PNG",
    ],
    useCases: ["Optimizing website images", "Transparent web graphics", "Short animations"],
    compatibility:
      "All current browsers, including Chrome, Edge, Firefox and Safari, support it. Support in editing software and document tools varies by version.",
  },
  avif: {
    summary: "a next-generation format with the highest compression efficiency available",
    strengths: [
      "Top-tier compression efficiency",
      "Supports transparency, HDR and wide color gamut",
      "Animation is possible",
    ],
    weaknesses: [
      "Slow to encode",
      "Doesn't open in some browsers and programs yet",
      "Creating AVIF directly in the browser is supported in few environments",
    ],
    useCases: ["Optimizing images on high-traffic websites", "Storing high-quality photos in small files"],
    compatibility:
      "Recent versions of Chrome, Firefox and Safari can display it, but support in editors, messengers and upload forms is still uneven.",
  },
  gif: {
    summary: "limited to 256 colors, and synonymous with short moving images",
    strengths: [
      "The animation standard that plays everywhere",
      "Small files for simple graphics and icons",
    ],
    weaknesses: [
      "256-color limit makes photos look poor",
      "No semi-transparency (only transparent or opaque)",
      "The same content as WebP or AVIF is much smaller",
    ],
    useCases: ["Simple logos and pixel art", "Uploading still images to legacy systems that only accept GIF"],
    compatibility: "Opens in all browsers, messengers and online communities.",
  },
  bmp: {
    summary: "Windows' basic bitmap that stores pixels as they are, without compression",
    strengths: ["Simple structure with broad compatibility", "No decompression step needed"],
    weaknesses: ["Very large files", "Transparency support is inconsistent (saved as opaque here)"],
    useCases: ["Input for legacy equipment and software", "Simple image-processing exercises"],
    compatibility: "Opens on Windows and in most image viewers, and web browsers can display it too.",
  },
  ico: {
    summary: "a container format for favicons and Windows icons",
    strengths: ["The standard favicon format", "Supports transparency", "Can hold multiple sizes in one file"],
    weaknesses: ["Limited to 256×256", "Unsuitable for ordinary photos"],
    useCases: ["Website favicons", "Windows program icons"],
    compatibility: "Every browser recognizes it as a favicon, and Windows Explorer can use it as an icon directly.",
  },
  tiff: {
    summary: "a high-quality format used for scans, print and photo archives",
    strengths: ["High-quality originals", "Many color modes and bit depths", "Common for scanned documents"],
    weaknesses: ["Large files", "Browsers can't display it", "Many variants, so compatibility differs between programs"],
    useCases: ["Scanned documents", "Print-ready originals", "Photo archives"],
    compatibility: "Most browsers other than Safari can't display TIFF. Professional editors and OS default viewers can open it.",
  },
  heic: {
    summary: "the high-efficiency format iPhone photos use by default",
    strengths: ["About half the size of JPG", "Supports 10-bit color depth and extras such as Live Photos"],
    weaknesses: ["Poor compatibility on Windows and web services", "Patent and licensing issues limit browser support"],
    useCases: ["Storing iPhone photos", "Keeping high-quality photos small"],
    compatibility: "Opens without trouble on Apple devices, but Windows needs an extension and most browsers can't display it.",
  },
  svg: {
    summary: "an XML-based vector format that stays sharp at any size",
    strengths: ["Independent of resolution", "Editable and stylable as code", "Very small files for simple graphics"],
    weaknesses: [
      "Unsuitable for photos",
      "Complex SVGs can be slow to render",
      "Some services reject SVG uploads",
      "Tracing a raster image into SVG isn't identical to the original and doesn't suit photos",
    ],
    useCases: ["Logos and icons", "Illustrations", "Responsive web graphics"],
    compatibility: "Every current browser supports it, but social networks, messengers and some upload forms don't accept SVG.",
  },
};

